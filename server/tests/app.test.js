require('dotenv').config({quiet:true});

const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Incident = require('../src/models/Incident');

const testUri = process.env.MONGO_URI_TEST;

function databaseName(uri) {
    return new URL(uri).pathname.replace(/^\/+/, '');
}

function assertSafeTestDatabase() {
    if (!testUri) {
        throw new Error('MONGO_URI_TEST must be set to run integration tests');
    }

    const testDatabase = databaseName(testUri);
    if (!testDatabase) {
        throw new Error('MONGO_URI_TEST must include a named test database');
    }

    const appUri = process.env.MONGO_URI;
    if (appUri && testDatabase === (databaseName(appUri) || 'test')) {
        throw new Error('MONGO_URI_TEST must use a separate database from MONGO_URI');
    }
}

describe('incident tracker API', () => {
    let reporterAgent;

    beforeAll(async () => {
        assertSafeTestDatabase();
        await mongoose.connect(testUri);
        await mongoose.connection.dropDatabase();
    });

    afterAll(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.connection.dropDatabase();
            await mongoose.connection.close();
        }
    });

    beforeEach(() => {
        reporterAgent = request.agent(app);
    });

    async function register(agent, suffix = Date.now()) {
        const credentials = {
            name: 'Test Reporter',
            email: `reporter-${suffix}@example.test`,
            password: 'password123'
        };
        const response = await agent.post('/api/auth/register').send(credentials);
        return { credentials, response };
    }

    async function createIncident(agent, fields = {}) {
        return agent.post('/api/incidents').send({
            title: 'API latency',
            service: 'payments',
            description: 'Latency increased',
            severity: 'P2',
            ...fields
        });
    }

    test('registers a user and returns an httpOnly auth cookie without a token body', async () => {
        const { credentials, response } = await register(reporterAgent, 'register');

        expect(response.status).toBe(201);
        expect(response.body).not.toHaveProperty('token');
        expect(response.headers['set-cookie'][0]).toMatch(/token=.*HttpOnly/i);
        expect(await User.findOne({ email: credentials.email })).not.toBeNull();
        await expect(reporterAgent.get('/api/auth/me')).resolves.toMatchObject({
            status: 200,
            body: { id: expect.any(String), name: credentials.name, role: 'reporter' }
        });
    });

    test('rejects a wrong password and does not authenticate', async () => {
        const { credentials } = await register(reporterAgent, 'wrong-password');
        const anonymous = request.agent(app);
        const response = await anonymous.post('/api/auth/login').send({
            email: credentials.email,
            password: 'incorrect'
        });

        expect(response.status).toBe(401);
        expect((await anonymous.get('/api/incidents')).status).toBe(401);
    });

    test('requires login to access incidents', async () => {
        const anonymous = request.agent(app);
        expect((await anonymous.get('/api/incidents')).status).toBe(401);
    });

    test('creates an incident for an authenticated reporter', async () => {
        const { credentials } = await register(reporterAgent, 'create');
        const response = await createIncident(reporterAgent, { createdBy: 'attacker-controlled' });

        expect(response.status).toBe(201);
        expect(response.body).toMatchObject({
            title: 'API latency',
            service: 'payments',
            severity: 'P2',
            status: 'open'
        });
        expect(response.body.createdBy).toBeTruthy();
        expect(response.body.createdBy).not.toBe('attacker-controlled');

        const details = await reporterAgent.get(`/api/incidents/${response.body._id}`);
        expect(details.body.incident.timeline[0]).toMatchObject({
            message: 'Reported incident',
            author: { name: credentials.name }
        });
    });

    test('rejects an invalid incident severity', async () => {
        await register(reporterAgent, 'invalid-severity');
        expect((await createIncident(reporterAgent, { severity: 'urgent' })).status).toBe(400);
    });

    test('forbids a reporter from changing incident status', async () => {
        await register(reporterAgent, 'reporter-status');
        const incident = await createIncident(reporterAgent);
        const response = await reporterAgent.patch(`/api/incidents/${incident.body._id}/status`)
            .send({ status: 'investigating' });

        expect(response.status).toBe(403);
    });

    test('rejects an engineer transition directly from open to resolved', async () => {
        const { credentials } = await register(reporterAgent, 'engineer-transition');
        await User.updateOne({ email: credentials.email }, { role: 'engineer' });
        await reporterAgent.post('/api/auth/login').send(credentials);
        const incident = await createIncident(reporterAgent);

        const response = await reporterAgent.patch(`/api/incidents/${incident.body._id}/status`)
            .send({ status: 'resolved', resolution: 'Restarted the worker pool' });

        expect(response.status).toBe(400);
        expect((await Incident.findById(incident.body._id)).status).toBe('open');
    });

    test('assigns the engineer and records ownership when they start investigating directly', async () => {
        const { credentials } = await register(reporterAgent, 'engineer-acknowledges');
        await User.updateOne({ email: credentials.email }, { role: 'engineer' });
        await reporterAgent.post('/api/auth/login').send(credentials);
        const incident = await createIncident(reporterAgent);
        const forgedAcknowledgement = new Date('2000-01-01T00:00:00.000Z');

        const response = await reporterAgent.patch(`/api/incidents/${incident.body._id}/status`)
            .send({ status: 'investigating', acknowledgedAt: forgedAcknowledgement });

        expect(response.status).toBe(200);
        expect(response.body.acknowledgedAt).toBeTruthy();
        expect(new Date(response.body.acknowledgedAt).getTime()).not.toBe(forgedAcknowledgement.getTime());
        expect(response.body.assignee).toBeTruthy();
        expect(response.body.timeline.map(entry => entry.message)).toContain('Took ownership');

        const saved = await Incident.findById(incident.body._id);
        expect(saved.acknowledgedAt).toBeTruthy();
        expect(saved.assignee.toString()).toBe(response.body.assignee);
        expect(saved.timeline.map(entry => entry.message)).toContain('Took ownership');
    });

    test('returns resolved past fixes for the same service, excluding the incident itself', async () => {
        await register(reporterAgent, 'past-fixes');
        const resolved = await Incident.create({
            title: 'Previous payment incident',
            service: 'payments',
            description: 'Connection pool exhausted',
            severity: 'P1',
            status: 'resolved',
            resolution: 'Increased pool size',
            resolvedAt: new Date(),
            createdBy: new mongoose.Types.ObjectId()
        });
        const unrelated = await Incident.create({
            title: 'Resolved shipping incident',
            service: 'shipping',
            description: 'Queue stalled',
            severity: 'P2',
            status: 'resolved',
            resolution: 'Restarted queue',
            resolvedAt: new Date(),
            createdBy: new mongoose.Types.ObjectId()
        });
        const current = await createIncident(reporterAgent);
        const response = await reporterAgent.get(`/api/incidents/${current.body._id}`);

        expect(response.status).toBe(200);
        expect(response.body.relatedIncidents.map(item => item._id)).toContain(resolved._id.toString());
        expect(response.body.relatedIncidents.map(item => item._id)).not.toContain(current.body._id);
        expect(response.body.relatedIncidents.map(item => item._id)).not.toContain(unrelated._id.toString());
    });

    test('enforces assignee-only actions', async () => {
        async function engineer(agent, suffix) {
            const { credentials } = await register(agent, suffix);
            await User.updateOne({ email: credentials.email }, { role: 'engineer' });
            await agent.post('/api/auth/login').send(credentials);
        }
        const other = request.agent(app);
        await engineer(reporterAgent, 'owner');
        await engineer(other, 'other');
        const { body } = await createIncident(reporterAgent);
        const url = `/api/incidents/${body._id}`;
        const notes = { impact: 'a', cause: 'b', actions: 'c' };
        const resolve = { status: 'resolved', resolution: 'Fixed' };

        expect((await reporterAgent.patch(`${url}/assign`)).status).toBe(200);
        expect((await other.patch(`${url}/assign`)).status).toBe(409);
        expect((await other.patch(`${url}/status`).send({ status: 'investigating' })).status).toBe(403);
        expect((await reporterAgent.patch(`${url}/status`).send({ status: 'investigating' })).status).toBe(200);
        expect((await reporterAgent.patch(`${url}/release`)).status).toBe(200);
        expect((await reporterAgent.patch(`${url}/status`).send(resolve)).status).toBe(400);
        expect((await other.patch(`${url}/assign`)).status).toBe(200);
        expect((await other.patch(`${url}/status`).send({ status: 'investigating' })).status).toBe(200);
        expect((await other.patch(`${url}/status`).send(resolve)).status).toBe(200);
        expect((await reporterAgent.patch(`${url}/postmortem`).send(notes)).status).toBe(403);
        expect((await other.patch(`${url}/postmortem`).send(notes)).status).toBe(200);
    }, 20000);
});

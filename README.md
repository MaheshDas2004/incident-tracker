# Incident Tracker (MERN)

A terminal-themed MERN app with real-time updates through Socket.io, where teams log technical incidents, track them until they are resolved, and reuse past fixes. Reporters raise incidents; engineers take ownership, investigate, resolve them and write postmortem notes.

**Live demo:** <https://incident-tracker-w5r4.onrender.com/>  
**Run it locally:** [Quick start](#quick-start)  
**Built with Code0:** [AI development experience](#ai-development-experience-code0)

## What is this?

When something breaks in a software system (for example, checkout starts failing), a team needs to know who is working on it, what has been done, and how a similar problem was fixed before. This app keeps all of that in one place:

**report → an engineer takes ownership → investigate → resolve → postmortem**

## Try the live demo

It is hosted on Render, so the first load may be slow after inactivity.

1. **As a reporter:** select **Register**, create an account and report an incident. New accounts are always reporters.
2. **As an engineer:** sign in with the demo engineer account shared with the submission. Open the incident, start investigating, then resolve it.
3. **Postmortem:** on the resolved incident, select **Open postmortem**, save notes and generate the report.
4. **Live updates:** open the same incident in a normal and a private window with two different users, add a note in one and watch the other.

## Quick start

You need Node.js `^20.19.0` or `>=22.12.0`, Git and a MongoDB database.

```bash
git clone https://github.com/MaheshDas2004/incident-tracker.git
cd incident-tracker
npm install --prefix server
npm install --prefix client
```

Create `server/.env`:

```env
PORT=5000
MONGO_URI=<mongodb-connection-string-with-database-name>
JWT_SECRET=<long-random-secret>
```

Start the two parts in separate terminals, from the project folder:

```bash
# Terminal 1
cd server && npm run dev

# Terminal 2
cd client && npm run dev
```

Open <http://localhost:5173> and register. **Every account created through the sign-up form is a reporter.** The form does not allow users to choose the engineer role; this prevents anyone from granting themselves engineer permissions. To create or promote an engineer, use the `make-engineer.js` script from the `server` directory:

```bash
node scripts/make-engineer.js <email> <password> <name>
```

For a new engineer account, provide a password of at least 6 characters and a name. For an existing account, the script promotes it and leaves its password unchanged. Sign in again after promotion so the new engineer role takes effect.

The project has four server-side scripts/entry points:

| File | What it does |
|---|---|
| `server.js` | Starts the application server, connects to MongoDB, and initializes Socket.io. Run it through `npm run dev` during development or `npm start` for a normal start. |
| `scripts/make-engineer.js` | Creates an engineer account or promotes an existing account to engineer. |
| `scripts/reporter-seed.js` | Inserts 8 sample incidents in the `open` state, created by the specified existing reporter. |
| `scripts/engineer-seed.js` | Inserts 12 sample incidents with mixed `open`, `investigating`, and `resolved` states, created and, where applicable, assigned to the specified existing engineer. |

Seed scripts only add sample incidents; they do not create user accounts. Register a reporter in the app first, or create/promote an engineer with `make-engineer.js`. See [Engineer accounts and seed data](#engineer-accounts-and-seed-data) for seed commands and the disposable-database warning.

## AI development experience (Code0)

I used **Code0** in VS Code. My usual loop was: describe the task, read the plan Code0 proposed, approve or reject it, then review and test the generated code. Plan records are in [`.code0/tasks`](.code0/tasks) and my notes are in [`AI_NOTES.md`](AI_NOTES.md).

Code0 was not the only AI tool. I also used GitHub Copilot (credited as co-author on some commits), and Claude and ChatGPT for guidance and some code.

### Code0-assisted tasks

| Task | How Code0 helped | What I verified | Outcome |
|---|---|---|---|
| **1. Incident APIs** ([plan](.code0/tasks/6b2e76be18b0984e7716749d.md)) (create, list, filter, details, comments, status) | Proposed a plan, then generated the controller and routes | Tested endpoints in Postman, including role checks and status transitions | Merged |
| **2. Cookie authentication** ([plan](.code0/tasks/6b2ead3618b0984e7716823b.md)) (`httpOnly` JWT, `/me`, logout) | Planned and made the changes. I rejected a plan that repeated earlier work | Tested login, `/me`, incidents and logout in Postman | Merged |
| **3. React UI and sign-in page** ([plan](.code0/tasks/6b2eb8dd1b66acaa64d19597.md)) | Planned and generated the structure, theme and animations | Ran login, create, comment, status change and logout | Merged |
| **4. Integration tests** ([plan](.code0/tasks/6b2fcd071b66acaa64d1bfa8.md)) | Planned and wrote Jest and Supertest tests with a separate test database | Reviewed the database safety check and ran the tests (8/8 passed at that stage) | Test suite added, extended later |
| **5. MTTA** ([plan](.code0/tasks/6b2ff2d21e966c2ba1d84925.md)) (`acknowledgedAt` and dashboard average) | Planned and implemented the field, metric and test | Reviewed the changes and ran the tests | Merged |

## Key design decisions

- **Rules live on the server:** roles, status order and ownership are checked by the API, not only hidden in the UI.
- **No double assignment:** assigning uses one conditional database update, so two engineers cannot both take the same incident.
- **Release reopens:** an unresolved incident with no owner goes back to `open`, so it never looks as if someone is investigating it.
- **Token out of JavaScript:** the login token is in an `httpOnly` cookie, which page scripts cannot read.
- **Small socket events:** Socket.io only says that an incident changed; data is fetched through the authenticated API.

## Contents

- [Features](#features)
- [Roles and workflow](#roles-and-workflow)
- [Real-time updates](#real-time-updates-socketio)
- [Screenshots](#screenshots)
- [Technologies](#technologies)
- [Architecture](#architecture)
- [Environment variables](#environment-variables)
- [Running the app](#running-the-app)
- [Deployment](#deployment)
- [Engineer accounts and seed data](#engineer-accounts-and-seed-data)
- [Tests and checks](#tests-and-checks)
- [API overview](#api-overview)
- [Known limitations](#known-limitations)
- [Future scope](#future-scope)

## Features

- **Authentication:** register, sign in and sign out, using a JWT stored in an `httpOnly` cookie.
- **Incidents:** title, service, description and severity (P1–P4).
- **Assignment:** engineers can assign an open or investigating incident to themselves, or release it.
- **Timeline:** records the report, ownership changes, comments and the resolution, with author names.
- **Past fixes:** an incident page lists up to five resolved incidents for the same service.
- **Dashboard:** totals, MTTA, MTTR, seven-day reported/resolved charts, service health and severity breakdown.
- **Search and filters:** search by title or service; filter by status, severity, "my incidents" (assigned to me) and "my reported incidents". The list and service health panel are paginated.
- **SLA indicator:** time left, breached, met or missed, measured from creation.

  | Severity | P1 | P2 | P3 | P4 |
  |---|---|---|---|---|
  | Resolution target | 1 h | 4 h | 24 h | 72 h |

- **Postmortem:** for resolved incidents, the assigned engineer can save impact, root cause and action notes. Signed-in users can view them and generate or download a Markdown report.
- **Live updates (Socket.io):** an open incident page refreshes when its comments, status, assignee or postmortem notes change.
- **New incident form:** live preview of the incident while you type.

## Roles and workflow

| Action | Reporter | Engineer |
|---|---|---|
| Create, view and comment on incidents | Yes | Yes |
| Assign to self / release | No | Yes |
| Change status | No | Yes (only the assignee, once assigned) |
| Edit postmortem notes | No | Only the assignee, after resolution |

Statuses move in one direction: `open` → `investigating` → `resolved`.

1. A reporter creates an incident. It starts as `open`.
2. An engineer assigns it, or starts investigating (which assigns it automatically).
3. The assignee resolves it and must describe the fix.
4. The assignee can then add postmortem notes.

Releasing an unresolved incident removes the assignee and sets it back to `open`.

New registrations are always reporters. See [Engineer accounts](#engineer-accounts-and-seed-data).

## Real-time updates (Socket.io)

If two people have the same incident open, a change made by one appears for the other without a page reload.

1. The server checks the login cookie before accepting a socket connection.
2. An incident page sends `join` with the incident ID, entering that incident's room.
3. After a comment, status change, assignment, release or postmortem save, the server emits `changed` to the room.
4. Each open page then fetches the latest incident through the REST API.

The event carries no incident data. The code is in `server/src/socket.js` and `client/src/pages/IncidentPage.jsx`.

To try it, open one incident in a normal window and a private window, sign in as a different user in each, and add a note.

## Screenshots

**Sign in**

![Sign-in page](image-5.png)

**Operations dashboard**

![Operations dashboard](image-6.png)

**My incidents (engineer)**

![Engineer's assigned incidents](image-7.png)

**Incident details with timeline and past fixes**
![incident details](image-8.png)

**Postmortem notes and report generation**
![postmortem](image-10.png)
![postmortem-report](image-9.png)

## Technologies

| Area | Used |
|---|---|
| Client | React 19, Vite 8, React Router 7, Motion, Socket.io client |
| Server | Node.js (CommonJS), Express 5, Socket.io |
| Database | MongoDB with Mongoose 9 |
| Auth | jsonwebtoken, bcryptjs, cookie-parser |
| Testing and linting | Jest, Supertest, Oxlint |

## Architecture

```
React client (localhost:5173)
   |  REST over fetch, with cookies
   |  Socket.io "changed" events
Express + Socket.io server (localhost:5000)
   |  Mongoose
MongoDB (users, incidents)
```

- **Client:** single-page app in `client/src`. Dashboard statistics, filtering and pagination are computed in the browser from the incident list.
- **API:** routes in `server/src/routes`, logic in `server/src/controllers`. Role and ownership rules are enforced on the server.
- **Database:** `User` and `Incident` models. Timeline entries are embedded in each incident.
- **Authentication:** passwords are hashed with bcrypt. A one-day JWT is sent as an `httpOnly`, `SameSite=Lax` cookie (also `Secure` when `NODE_ENV=production`).
- **Real time:** the Socket.io connection is authenticated with the same cookie. Each incident page joins a room for that incident and reloads data on a `changed` event.

```
incident-tracker/
├── client/          React app
├── server/
│   ├── scripts/     account and seed scripts
│   ├── src/         API, models, middleware, socket
│   └── tests/       integration tests
├── AI_NOTES.md      Code0 development notes
└── PROJECT.md       project rules
```

## Environment variables

Create `server/.env`. It is ignored by Git; never commit it.

```env
PORT=5000
MONGO_URI=<mongodb-connection-string-with-database-name>
JWT_SECRET=<long-random-secret>
MONGO_URI_TEST=<connection-string-with-a-separate-test-database-name>
```

| Variable | Purpose |
|---|---|
| `PORT` | API port. Use `5000`; the client expects it. |
| `MONGO_URI` | Application database. |
| `JWT_SECRET` | Signs login tokens. |
| `MONGO_URI_TEST` | Needed only for tests. |
| `NODE_ENV` | Optional. `production` makes the cookie HTTPS-only. |

The client has no environment file. In development it calls `http://localhost:5000`, and the server allows the origin `http://localhost:5173`. In a production build the client uses the same origin as the server.

## Running the app

Terminal 1, the server:

```bash
cd server
npm run dev      # or: npm start
```

Terminal 2, the client:

```bash
cd client
npm run dev
```

Open <http://localhost:5173>. The API health check is at <http://localhost:5000/api/health>.

## Deployment

The app runs as a single Render web service from the `master` branch. In production, Express serves the built React app, the API and Socket.io from one address.

| Setting | Value |
|---|---|
| Build command | `npm ci --include=dev --prefix client && npm run build --prefix client && npm ci --prefix server` |
| Start command | `npm start --prefix server` |
| Environment variables | `MONGO_URI`, `JWT_SECRET`, `NODE_ENV=production`, `NODE_VERSION=22` |

MongoDB Atlas network access must allow connections from the host.

## Engineer accounts and seed data

> **Warning:** these scripts write to the database in `MONGO_URI`. Before running them, point `MONGO_URI` at a disposable or test database. Each seed run inserts new records, so running it twice creates duplicates.

Run the commands from the `server` folder.

Create an engineer, or promote an existing account:

```bash
node scripts/make-engineer.js <email> [password] [name]
```

A password of at least 6 characters is required for a new account. An existing account keeps its password and must sign in again. A password typed on the command line may be saved in your shell history, so use a throwaway one for demos.

Add 12 mixed-status incidents for an existing engineer:

```bash
node scripts/engineer-seed.js <engineer-email>
```

Add 8 open incidents for an existing reporter (register in the app first):

```bash
node scripts/reporter-seed.js <reporter-email>
```

## Tests and checks

```bash
cd server
npm test
```

The integration tests in `server/tests/app.test.js` cover authentication, access control, validation, status transitions, ownership rules and past fixes.

> **Warning:** the tests **drop the database** named in `MONGO_URI_TEST`, before and after the run. Use an empty, disposable database whose name differs from the one in `MONGO_URI`. `JWT_SECRET` must also be set.

Client:

```bash
cd client
npm run lint
npm run build
```

## API overview

All incident routes require a signed-in user.

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register`, `/login`, `/logout` | Account and session |
| GET | `/api/auth/me` | Current user |
| POST, GET | `/api/incidents` | Create; list (filters: `status`, `severity`, `service`) |
| GET | `/api/incidents/:id` | Details and past fixes |
| POST | `/api/incidents/:id/comments` | Add a comment |
| PATCH | `/api/incidents/:id/status` | Change status |
| PATCH | `/api/incidents/:id/assign`, `/release` | Ownership |
| PATCH | `/api/incidents/:id/postmortem` | Save postmortem notes |

## Known limitations

- Development addresses (`localhost:5000` and `localhost:5173`) are hard-coded.
- The dashboard does not update live; reload to see changes.
- Filtering and pagination happen in the browser, so the full incident list is loaded each time.
- All signed-in users can view and comment on all incidents.

## Future scope

These are ideas for later and are **not implemented** yet.

- **Live dashboard:** push new and changed incidents to the dashboard through Socket.io.
- **Notifications:** alert engineers by email or Slack for new P1 incidents and approaching SLA deadlines.
- **Server-side pagination and search:** load only the incidents needed for the current page.
- **Access control:** team or service-based permissions, and an admin screen to manage roles.
- **Security:** login rate limiting and stronger input length limits.
- **CI and configuration:** configurable URLs and a pipeline that runs the tests before deploying.
- **Past fix suggestions:** match similar incidents by description, not only by service.
const mongoose = require('mongoose');
const Incident = require('../models/Incident');

const { notify } = require('../socket');

const statuses = ['open', 'investigating', 'resolved'];
const severities = ['P1', 'P2', 'P3', 'P4'];

// Return trimmed text only when a value is a non-empty string.
const requiredText = (value) => (
    typeof value === 'string' && value.trim() ? value.trim() : null
);

// Check URL IDs before passing them to Mongoose queries.
const validId = (id) => mongoose.isObjectIdOrHexString(id);

// Create an incident using only validated fields and the logged-in user.
exports.create = async (req, res) => {
    const body = req.body || {};
    const title = requiredText(body.title);
    const service = requiredText(body.service);
    const description = requiredText(body.description);

    if (!title || !service || !description || !severities.includes(body.severity)) {
        return res.status(400).json({ message: 'Title, service, description and valid severity required' });
    }

    const incident = await Incident.create({
        title,
        service,
        description,
        severity: body.severity,
        createdBy: req.user.id,
        timeline: [{ message: 'Reported incident', author: req.user.id }]
    });
    res.status(201).json(incident);
};

// List incidents, applying only valid status, severity and service filters.
exports.list = async (req, res) => {
    const { status, severity, service } = req.query;
    if ((status !== undefined && !statuses.includes(status)) ||
        (severity !== undefined && !severities.includes(severity)) ||
        (service !== undefined && !requiredText(service))) {
        return res.status(400).json({ message: 'Invalid incident filter' });
    }

    const filter = {};
    if (status !== undefined) filter.status = status;
    if (severity !== undefined) filter.severity = severity;
    if (service !== undefined) filter.service = service.trim().toLowerCase();

    const incidents = await Incident.find(filter).sort({ createdAt: -1 });
    res.json(incidents);
};

// Return incident details and up to five other resolved incidents for its service.
exports.getById = async (req, res) => {
    if (!validId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid incident ID' });
    }

    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    await incident.populate('assignee', 'name');
        await incident.populate('timeline.author', 'name');
    const relatedIncidents = await Incident.find({
        service: incident.service,
        status: 'resolved',
        _id: { $ne: incident._id }
    }).sort({ resolvedAt: -1 }).limit(5);

    res.json({ incident, relatedIncidents });
};

// Add a timeline comment attributed to the logged-in user.
exports.addComment = async (req, res) => {
    if (!validId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid incident ID' });
    }
    const message = requiredText(req.body && req.body.message);
    if (!message) return res.status(400).json({ message: 'Comment message required' });

    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incident not found' });

    incident.timeline.push({ message, author: req.user.id });
    await incident.save();
    notify(req.params.id);
    res.status(201).json(incident);
};

// Enforce engineer-only status progression and record resolution details.
exports.updateStatus = async (req, res) => {
    if (req.user.role !== 'engineer') {
        return res.status(403).json({ message: 'Engineers only' });
    }
    if (!validId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid incident ID' });
    }

    const { status } = req.body || {};
    const resolution = requiredText(req.body && req.body.resolution);
    if (!statuses.includes(status) || (status === 'resolved' && !resolution)) {
        return res.status(400).json({ message: 'Invalid status or resolution required' });
    }

    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incident not found' });

    if (incident.assignee && incident.assignee.toString() !== req.user.id) {
        return res.status(403).json({ message: 'Only the assignee can change status' });
    }

    const nextStatus = incident.status === 'open' ? 'investigating'
        : incident.status === 'investigating' ? 'resolved' : null;
    if (status !== nextStatus) {
        return res.status(400).json({ message: 'Invalid status transition' });
    }
        if (status === 'resolved' && !incident.assignee) {
        return res.status(403).json({ message: 'Assign the incident to yourself first' });
    }

    incident.status = status;
    if (!incident.assignee) {
        incident.assignee = req.user.id;
        incident.timeline.push({ message: 'Took ownership', author: req.user.id });
    }
    if (status === 'investigating' && !incident.acknowledgedAt) incident.acknowledgedAt = new Date();
    if (status === 'resolved') {
        incident.resolution = resolution;
        incident.resolvedAt = new Date();
        incident.timeline.push({ message: resolution, author: req.user.id });
    }
    await incident.save();
    notify(req.params.id);
    res.json(incident);
};

async function changeOwner(req, res, condition, update, conflict) {
  if (req.user.role !== 'engineer') return res.status(403).json({ message: 'Engineers only' });
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid incident ID' });

  const incident = await Incident.findOneAndUpdate(
    { _id: req.params.id, status: { $ne: 'resolved' }, ...condition },
    update,
    { returnDocument: 'after' }
  );
  if (!incident) return res.status(409).json({ message: conflict });
  notify(req.params.id);
  res.json(incident);
}

exports.assign = (req, res) => changeOwner(req, res, { assignee: null },
  { assignee: req.user.id, $push: { timeline: { message: 'Took ownership', author: req.user.id } } },
  'Already assigned or resolved');
exports.release = (req, res) => changeOwner(req, res, { assignee: req.user.id },
  { status: 'open', $unset: { assignee: 1 }, $push: { timeline: { message: 'Released ownership', author: req.user.id } } },
  'Only the assignee can release');

exports.savePostmortem = async (req, res) => {
  if (req.user.role !== 'engineer') return res.status(403).json({ message: 'Engineers only' });
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid incident ID' });

  const incident = await Incident.findById(req.params.id);
  if (!incident) return res.status(404).json({ message: 'Incident not found' });
  if (incident.assignee?.toString() !== req.user.id) {
    return res.status(403).json({ message: 'Only the assignee can edit the postmortem' });
  }
  if (incident.status !== 'resolved') return res.status(400).json({ message: 'Resolve the incident first' });

  const { impact, cause, actions } = req.body || {};
  if (![impact, cause, actions].every(v => typeof v === 'string')) {
    return res.status(400).json({ message: 'Invalid postmortem' });
  }
  incident.postmortem = { impact, cause, actions };
  await incident.save();
  notify(req.params.id);
  res.json(incident);
};
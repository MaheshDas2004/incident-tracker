const { Schema, model } = require('mongoose');

const userRef = { type: Schema.Types.ObjectId, ref: 'User', required: true };

const entry = new Schema(
  { message: { type: String, required: true }, author: userRef },
  { timestamps: true }
);

module.exports = model('Incident', new Schema({
    title: { type: String, required: true, trim: true },
    service: { type: String, required: true, trim: true, lowercase: true },
    description: { type: String, required: true },
    severity: { type: String, enum: ['P1', 'P2', 'P3', 'P4'], required: true },
    status: { type: String, enum: ['open', 'investigating', 'resolved'], default: 'open' },
    acknowledgedAt: Date,
    resolution: String,
    resolvedAt: Date,
    postmortem: { impact: String, cause: String, actions: String },
    createdBy: userRef,
    assignee: { type: Schema.Types.ObjectId, ref: 'User' },
    timeline: [entry]
}, { timestamps: true }));
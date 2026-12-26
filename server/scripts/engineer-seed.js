require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Incident = require('../src/models/Incident');

// title, service, severity, status, hours ago, resolution
const rows = [
  ['Checkout returning 500 errors', 'payment', 'P1', 'resolved', 150, 'Rolled back the release that leaked DB connections'],
  ['Login page very slow', 'auth', 'P2', 'resolved', 128, 'Added a missing database index'],
  ['Order emails not sending', 'notification', 'P3', 'resolved', 104, 'Renewed expired SMTP credentials'],
  ['Search results empty', 'search', 'P2', 'resolved', 80, 'Rebuilt the search index'],
  ['Disk almost full on log server', 'logging', 'P3', 'resolved', 56, 'Enabled log rotation'],
  ['SSL certificate warning', 'gateway', 'P1', 'resolved', 30, 'Renewed the certificate and added an expiry alert'],
  ['Payment requests timing out', 'payment', 'P2', 'investigating', 5],
  ['High memory use in API', 'gateway', 'P3', 'investigating', 20],
  ['Image uploads failing', 'storage', 'P2', 'investigating', 2],
  ['Password reset link broken', 'auth', 'P3', 'open', 8],
  ['Typo on invoice PDF', 'billing', 'P4', 'open', 40],
  ['Intermittent 502 errors', 'gateway', 'P1', 'open', 0.5]
];

const parseEmail = (args) => {
  if (args.length !== 1) throw new Error('Usage: node scripts/engineer-seed.js <engineer-email>');
  const email = args[0].trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('A valid engineer email address is required');
  }
  return email;
};

(async () => {
  const email = parseEmail(process.argv.slice(2));
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');

  await mongoose.connect(process.env.MONGO_URI);
  const engineer = await User.findOne({ email, role: 'engineer' });
  if (!engineer) throw new Error(`No engineer account found for ${email}`);

  const docs = rows.map(([title, service, severity, status, hoursAgo, resolution]) => {
    const created = new Date(Date.now() - hoursAgo * 3600000);
    const after = mins => new Date(created.getTime() + mins * 60000);
    const doc = {
      title,
      service,
      severity,
      status,
      description: `${title}. Reported by monitoring, users are affected.`,
      createdBy: engineer._id,
      createdAt: created,
      updatedAt: created,
      timeline: []
    };

    if (status !== 'open') {
      doc.assignee = engineer._id;
      doc.acknowledgedAt = after(8);
      doc.timeline.push({ message: 'Started looking into it', author: engineer._id, createdAt: after(8) });
    }
    if (status === 'resolved') {
      doc.resolution = resolution;
      doc.resolvedAt = after(50);
      doc.timeline.push({ message: resolution, author: engineer._id, createdAt: after(50) });
    }
    return doc;
  });

  await Incident.insertMany(docs, { timestamps: false });
  console.log(`Added ${docs.length} mixed-status incidents created by engineer ${email}`);
})().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
});

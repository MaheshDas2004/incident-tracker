require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Incident = require('../src/models/Incident');

const rows = [
  ['Password reset link broken', 'auth', 'P3', 8],
  ['Typo on invoice PDF', 'billing', 'P4', 40],
  ['Intermittent 502 errors', 'gateway', 'P1', 0.5],
  ['Customer dashboard not loading', 'frontend', 'P2', 3],
  ['Webhook delivery delayed', 'integration', 'P2', 12],
  ['Exported reports are incomplete', 'reporting', 'P3', 18],
  ['Mobile app shows stale data', 'mobile', 'P2', 6],
  ['Notification preferences not saved', 'notification', 'P3', 24]
];

const parseEmail = (args) => {
  if (args.length !== 1) throw new Error('Usage: node scripts/reporter-seed.js <reporter-email>');
  const email = args[0].trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('A valid reporter email address is required');
  }
  return email;
};

(async () => {
  const email = parseEmail(process.argv.slice(2));
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');

  await mongoose.connect(process.env.MONGO_URI);
  const reporter = await User.findOne({ email, role: 'reporter' });
  if (!reporter) throw new Error(`No reporter account found for ${email}`);

  const docs = rows.map(([title, service, severity, hoursAgo]) => {
    const created = new Date(Date.now() - hoursAgo * 3600000);
    return {
      title,
      service,
      severity,
      status: 'open',
      description: `${title}. Reported by monitoring, users are affected.`,
      createdBy: reporter._id,
      createdAt: created,
      updatedAt: created,
      timeline: []
    };
  });

  await Incident.insertMany(docs, { timestamps: false });
  console.log(`Added ${docs.length} open incidents created by reporter ${email}`);
})().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
});

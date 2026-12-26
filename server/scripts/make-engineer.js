require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');

const usage = 'Usage: node scripts/make-engineer.js <email> [password] [name]';

const parseArguments = (args) => {
  if (args.length < 1 || args.length > 3) throw new Error(usage);

  const [rawEmail, password, rawName] = args;
  const email = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('A valid email address is required');
  }

  if (password !== undefined && (password.trim().length === 0 || password.length < 6)) {
    throw new Error('Password must contain at least 6 non-blank characters');
  }

  const name = rawName === undefined ? 'Engineer' : rawName.trim();
  if (!name) throw new Error('Name cannot be blank');

  return { email, password, name };
};

(async () => {
  const { email, password, name } = parseArguments(process.argv.slice(2));
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');

  await mongoose.connect(process.env.MONGO_URI);
  const user = await User.findOne({ email });
  if (user) {
    user.role = 'engineer';
    await user.save();
    console.log('Existing user is now an engineer. Log in again; their password was not changed.');
    return;
  }

  if (!password) throw new Error('New user needs a 6+ character password');
  await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10), role: 'engineer' });
  console.log('Engineer created');
})().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
});
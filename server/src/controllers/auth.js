const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000
};

const sign = (user) => jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
);

// Set the session cookie and return no token to the browser's JavaScript.
const sendAuthCookie = (res, user, status = 200) => {
    res.cookie('token', sign(user), cookieOptions);
    return res.status(status).json({ message: 'Authenticated' });
};

exports.register = async (req, res) => {
    const { name, email, password } = req.body || {};
    
    const filled = [name, email, password].every(v => typeof v === 'string' && v.trim());

    if (!filled || password.length < 6) {
        return res.status(400).json({ message: 'Name, email and 6+ character password required' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });
    sendAuthCookie(res, user, 201);
};

exports.login = async (req, res) => {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ message: 'Email and password required' });
    }
    const user = await User.findOne({ email: email.toLowerCase() });
  
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return res.status(401).json({ message: 'Invalid email or password' });
    }
    sendAuthCookie(res, user);
};

// Expire the session cookie using the same scope and security attributes.
exports.logout = (req, res) => {
    res.clearCookie('token', cookieOptions);
    res.json({ message: 'Logged out' });
};

// Return the signed-in user's identity for the client after page refreshes.
exports.me = async (req, res) => {
    const user = await User.findById(req.user.id).select('name');
    if (!user) return res.status(401).json({ message: 'Please log in' });

    res.json({ id: req.user.id, name: user.name, role: req.user.role });
};
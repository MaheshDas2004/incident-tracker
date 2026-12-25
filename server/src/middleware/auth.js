const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
    const token = req.cookies && req.cookies.token;
    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch {
        res.status(401).json({ message: 'Please log in' });
    }
};
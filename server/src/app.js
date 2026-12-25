const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const app = express();
app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
}));
app.use(express.json());
app.use(cookieParser());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/incidents', require('./routes/incidents'));

app.use((err, req, res, next) => {
    if (err.code === 11000){
        return res.status(409).json({ message: 'Email already registered' });
    }
    console.error(err);
    res.status(err.status || 500).json({ message: 'Something went wrong' });
});


app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

module.exports = app;
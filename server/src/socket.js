const { Server } = require('socket.io');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');

let io;

exports.init = (server) => {
  io = new Server(server, { cors: { origin: 'http://localhost:5173', credentials: true } });
  io.engine.use(cookieParser());
  io.use((socket, next) => {
    try {
      jwt.verify(socket.request.cookies?.token, process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });
  io.on('connection', (socket) => {
    socket.on('join', (id) => typeof id === 'string' && socket.join(id));
  });
};

exports.notify = (id) => io?.to(id).emit('changed');
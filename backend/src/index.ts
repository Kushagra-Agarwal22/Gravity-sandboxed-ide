import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import authRouter from './routes/auth';
import execRouter from './routes/execution';
import githubRouter from './routes/github';
import { initDocker } from './services/dockerService';
import passport from 'passport';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4002;

// CORS setup
const corsOptions = {
  origin: process.env.CORS_ORIGIN || ['http://localhost:5173', 'http://localhost:5174'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-socket-id'],
};

app.use(cors(corsOptions));
app.use(express.json());

// Initialize Passport
app.use(passport.initialize());

// Setup API routers
app.use('/api/auth', authRouter);
app.use('/api/exec', execRouter);
app.use('/api/github', githubRouter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', uptime: process.uptime() });
});

const server = http.createServer(app);

// Setup Socket.io for terminal streaming
const io = new SocketIOServer(server, {
  cors: corsOptions,
});

io.on('connection', (socket) => {
  console.log(`🔌 Client connected to Socket.io: ${socket.id}`);
  
  socket.on('join-exec-room', (roomId) => {
    socket.join(roomId);
    console.log(`🔌 Socket ${socket.id} joined room: ${roomId}`);
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

// Set socketio on express app so we can retrieve it in execution routes
app.set('socketio', io);

// Start server and initialize Docker container daemon
server.listen(PORT, async () => {
  console.log(`🚀 Express Server running on http://localhost:${PORT}`);
  try {
    await initDocker();
    console.log('🐳 Isolated Docker Sandboxes Ready.');
  } catch (err) {
    console.error('🐳 Error initializing Docker:', err);
  }
});

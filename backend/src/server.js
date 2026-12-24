import 'dotenv/config';
import { createServer } from 'node:http';
import { Server as SocketServer } from 'socket.io';
import { loadEnv } from './config/env.js';
import { prisma } from './db/prisma.js';
import { createApp } from './app.js';
import { attachSocketHandlers } from './realtime/socket.js';
import { startAutoDrawScheduler } from './realtime/auto-draw.js';
import { getFrontendOrigins } from './config/frontend-origins.js';

const config = loadEnv();
let io;
const realtime = {
  publish(gameId, event, payload) {
    io?.to(`game:${gameId}`).emit(event, payload);
  },
  disconnectPlayer(_gameId, playerId) {
    io?.in(`player:${playerId}`).disconnectSockets(true);
  },
};
const app = createApp({ prisma, config, realtime });
const server = createServer(app);
let stopAutoDrawScheduler = () => {};
io = new SocketServer(server, {
  cors: { origin: getFrontendOrigins(config), credentials: true },
  connectionStateRecovery: {
    maxDisconnectionDuration: 120_000,
    skipMiddlewares: false,
  },
  maxHttpBufferSize: 1_000_000,
});
attachSocketHandlers(io, { prisma, config });

function listen(port) {
  return new Promise((resolve, reject) => {
    server.once('listening', () => {
      server.removeListener('error', reject);
      resolve(server);
    });
    server.once('error', reject);
    server.listen(port);
  });
}

async function startServer() {
  await prisma.$connect();
  await listen(config.PORT);
  stopAutoDrawScheduler = startAutoDrawScheduler({ prisma, realtime });
  console.info(JSON.stringify({
    level: 'info',
    message: 'BINGODEE API listening.',
    port: config.PORT,
    environment: config.NODE_ENV,
  }));
}

async function shutdown(signal) {
  console.info(JSON.stringify({ level: 'info', message: 'Shutting down.', signal }));
  stopAutoDrawScheduler();
  await new Promise((resolve) => io.close(resolve));
  await prisma.$disconnect();
}

startServer().catch(async (error) => {
  const message = error instanceof Error ? error.message : 'Unknown startup error.';
  console.error(JSON.stringify({
    level: 'fatal',
    message: 'Backend startup failed.',
    error: config.DATABASE_URL
      ? message.replaceAll(config.DATABASE_URL, '[REDACTED_DATABASE_URL]')
      : message,
  }));
  await prisma.$disconnect();
  process.exitCode = 1;
});

process.on('SIGINT', () => shutdown('SIGINT').catch((error) => {
  console.error(JSON.stringify({ level: 'error', message: 'Shutdown failed.', error: error.message }));
  process.exitCode = 1;
}));
process.on('SIGTERM', () => shutdown('SIGTERM').catch((error) => {
  console.error(JSON.stringify({ level: 'error', message: 'Shutdown failed.', error: error.message }));
  process.exitCode = 1;
}));

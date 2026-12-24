import 'dotenv/config';
import { loadEnv } from './config/env.js';
import { prisma } from './db/prisma.js';
import { createApp } from './app.js';

const config = loadEnv();
const app = createApp({ prisma, config });
let server;

function listen(port) {
  return new Promise((resolve, reject) => {
    const listener = app.listen(port, () => {
      listener.removeListener('error', reject);
      resolve(listener);
    });
    listener.once('error', reject);
  });
}

async function startServer() {
  await prisma.$connect();
  server = await listen(config.PORT);
  console.info(JSON.stringify({
    level: 'info',
    message: 'BINGO LIVE API listening.',
    port: config.PORT,
    environment: config.NODE_ENV,
  }));
}

async function shutdown(signal) {
  console.info(JSON.stringify({ level: 'info', message: 'Shutting down.', signal }));
  if (!server) {
    await prisma.$disconnect();
    return;
  }

  server.close(async (error) => {
    if (error) {
      console.error(JSON.stringify({ level: 'error', message: 'HTTP server shutdown failed.', error: error.message }));
      process.exitCode = 1;
    }
    await prisma.$disconnect();
  });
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

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

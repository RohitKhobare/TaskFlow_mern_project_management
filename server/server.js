import 'dotenv/config';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;
let server;
let shuttingDown = false;

async function start() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined. Copy server/.env.example to server/.env and set it.');
  }

  await connectDB();

  server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`TaskFlow API running on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`);
  });
}

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${signal} received. Closing the server...`);

  const forceExit = setTimeout(() => {
    console.error('Shutdown took too long. Forcing exit.');
    process.exit(1);
  }, 10000);
  forceExit.unref();

  server?.close(async (error) => {
    if (error) {
      console.error('Error while closing HTTP server:', error);
      process.exit(1);
    }
    try {
      await disconnectDB();
      console.log('MongoDB connection closed. Goodbye.');
      process.exit(0);
    } catch (disconnectError) {
      console.error('Error while closing MongoDB connection:', disconnectError);
      process.exit(1);
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start().catch((error) => {
  console.error('Failed to start TaskFlow API:', error.message);
  process.exit(1);
});

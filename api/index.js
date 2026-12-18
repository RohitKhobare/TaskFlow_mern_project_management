import mongoose from 'mongoose';
import app from '../server/app.js';
import { connectDB } from '../server/config/db.js';

let connectionPromise = null;

async function ensureDatabase() {
  if (mongoose.connection.readyState === 1) return;

  if (!connectionPromise) {
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
    connectionPromise = connectDB(uri).catch((error) => {
      connectionPromise = null;
      throw error;
    });
  }

  await connectionPromise;
}

export default async function handler(req, res) {
  try {
    await ensureDatabase();
    return app(req, res);
  } catch (error) {
    console.error('[vercel] database connection failed:', error.message);
    if (!res.headersSent) {
      res.statusCode = 503;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          success: false,
          message: 'The database is not available right now. Please try again shortly.',
          status: 'degraded',
          database: 'disconnected',
        })
      );
    }
  }
}

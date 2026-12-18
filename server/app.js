import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import authRoutes from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { csrfProtection } from './middleware/csrfMiddleware.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';
import ApiError from './utils/ApiError.js';

const app = express();

if (process.env.NODE_ENV === 'production') {
  // Render and similar hosts put the app behind one reverse proxy.
  app.set('trust proxy', 1);
}

app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

const allowedOrigins = new Set(
  String(process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
);

// Vercel serves the API and frontend from one project, so the browser sends
// same-origin requests from the deployment's own hostname.
if (process.env.VERCEL_URL) allowedOrigins.add(`https://${process.env.VERCEL_URL}`);
if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  allowedOrigins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
}

const localhostPattern = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

app.use(
  cors({
    origin(origin, callback) {
      // No Origin header means a server-to-server call, curl or Postman.
      if (!origin || allowedOrigins.has(origin)) return callback(null, true);

      // Make local development on any port convenient. This exception is never
      // enabled when NODE_ENV is production.
      if (process.env.NODE_ENV !== 'production' && localhostPattern.test(origin)) {
        return callback(null, true);
      }

      return callback(new ApiError(403, 'This origin is not allowed to access the API.'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    optionsSuccessStatus: 204,
  })
);

// Every state-changing /api request must present the CSRF cookie value in the
// X-CSRF-Token header. GET requests (including /api/auth/csrf) are exempt.
app.use('/api', csrfProtection);

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    name: 'TaskFlow API',
    version: '1.0.0',
    documentation: '/api/health',
  });
});

app.get('/api/health', (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    success: connected,
    status: connected ? 'ok' : 'degraded',
    database: connected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;

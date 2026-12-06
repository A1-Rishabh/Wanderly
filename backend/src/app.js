import express from 'express';
import cors from 'cors';
import env from './config/env.js';
import errorHandler, { notFound } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';
import { sendSuccess } from './utils/helpers.js';

const app = express();

const allowedOrigins = env.clientUrl
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('CORS origin not allowed'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (_req, res) => {
  sendSuccess(res, 200, 'Wanderly API is running', { status: 'ok' });
});

app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;

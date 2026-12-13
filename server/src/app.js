import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import { requireAuth } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import Bill from './models/Bill.js';
import Budget, { budgetToJSON } from './models/Budget.js';
import Goal from './models/Goal.js';
import Transaction from './models/Transaction.js';
import authRoutes from './routes/auth.js';
import billRoutes from './routes/bills.js';
import budgetRoutes from './routes/budget.js';
import goalRoutes from './routes/goals.js';
import transactionRoutes from './routes/transactions.js';
import { asyncHandler } from './utils/errors.js';
import forecastRoutes from './routes/forecast.js';

export function createApp() {
  const app = express();
  app.get('/api/test', (req, res) => {
  res.json({ message: "Success! React is talking to Express!" });
});
  app.use(helmet());
  app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/budget', budgetRoutes);
  app.use('/api/goals', goalRoutes);
  app.use('/api/bills', billRoutes);
  app.use('/api/forecast', forecastRoutes);

  // Everything the app needs after sign-in, in one request.
  app.get(
    '/api/data',
    requireAuth,
    asyncHandler(async (req, res) => {
      const user = req.userId;
      const [tx, budget, goals, bills] = await Promise.all([
        Transaction.find({ user }).sort({ date: -1, _id: -1 }),
        Budget.findOne({ user }),
        Goal.find({ user }).sort({ createdAt: 1 }),
        Bill.find({ user }).sort({ due: 1 }),
      ]);
      res.json({ tx, budget: budgetToJSON(budget), goals, bills });
    }),
  );

  app.use('/api', notFoundHandler);

  // In production the same server also serves the built React app (run `npm run build` first).
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist');
  if (fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist));
    app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.use(errorHandler);
  app.get('/api/test', (req, res) => {
  res.json({ message: "Success! React is talking to Express!" });
});
  return app;
}

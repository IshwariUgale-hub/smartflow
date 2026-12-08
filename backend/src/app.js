import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import {
  isFirebaseAdminConfigured,
  firebaseInitMessage,
} from './config/firebaseAdmin.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import { organizationRouter, departmentRouter } from './routes/organizationRoutes.js';
import employeeRoutes from './routes/employeeRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import { workflowRouter, approvalRouter } from './routes/workflowRoutes.js';
import { equipmentRouter, maintenanceRouter } from './routes/maintenanceRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

// Health endpoint (public)
app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'SmartFlow API is running',
    data: {
      service: 'smartflow-backend',
      environment: env.nodeEnv,
      firebaseAdminReady: isFirebaseAdminConfigured,
      firebaseStatus: firebaseInitMessage,
      timestamp: new Date().toISOString(),
    },
  });
});

// Mount /api/v1 domain routers
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/organizations', organizationRouter);
app.use('/api/v1/departments', departmentRouter);
app.use('/api/v1/employees', employeeRoutes);
app.use('/api/v1/tasks', taskRoutes);
app.use('/api/v1/workflows', workflowRouter);
app.use('/api/v1/approvals', approvalRouter);
app.use('/api/v1/equipment', equipmentRouter);
app.use('/api/v1/maintenance', maintenanceRouter);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;

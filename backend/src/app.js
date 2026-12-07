import express from 'express';
import cors from 'cors';
import { getPool } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import publicRoutes from './routes/public.routes.js';
import appointmentRoutes from './routes/appointments.routes.js';
import aiRoutes from './routes/ai.routes.js';
import adminRoutes from './routes/admin.routes.js';

const app = express();

app.use(
  cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// G4.2: Middleware đo thời gian xử lý thực tế từng API (X-Response-Time)
app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  const origEnd = res.end;
  res.end = function (...args) {
    if (!res.headersSent) {
      const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
      res.setHeader('X-Response-Time', `${elapsedMs.toFixed(1)}ms`);
    }
    return origEnd.apply(this, args);
  };
  next();
});

// Health check kết nối SQL Server
app.get('/api/health', async (_req, res) => {
  try {
    const pool = await getPool();
    const rs = await pool.request().query('SELECT @@SERVERNAME AS serverName, DB_NAME() AS databaseName');
    return res.json({
      success: true,
      status: 'OK',
      database: rs.recordset[0],
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(503).json({
      success: false,
      status: 'DB_UNAVAILABLE',
      message: err.message,
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api', publicRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/admin', adminRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Không tìm thấy endpoint API.' });
});

// Centralized error handler
app.use((err, _req, res, _next) => {
  console.error('[API Error]', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Lỗi máy chủ nội bộ.',
  });
});

export default app;

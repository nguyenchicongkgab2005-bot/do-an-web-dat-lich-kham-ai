import app from './app.js';
import { getPool } from './config/db.js';

const PORT = Number(process.env.BACKEND_PORT || 5000);

async function bootstrap() {
  try {
    await getPool();
  } catch (err) {
    console.warn('[Startup] Không thể kết nối SQL Server ngay lúc khởi động:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`[Backend] MedAI Clinic API đang chạy tại http://localhost:${PORT}`);
  });
}

bootstrap();

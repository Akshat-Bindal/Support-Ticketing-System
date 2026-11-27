import app from './app';
import { env } from './config/env';
import { connectDB } from './config/db';
import { registerListeners } from './events/listeners';

const start = async () => {
  await connectDB();
  registerListeners();
  app.listen(env.port, () => console.log(`API running on port ${env.port}`));
};

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

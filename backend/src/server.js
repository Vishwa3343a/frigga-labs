const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const createApp = require('./app');

async function start() {
  try {
    await connectDB(env.mongodbUri);
    console.log(`[CloudPulse] Connected to MongoDB`);

    const app = createApp();
    const server = app.listen(env.port, () => {
      console.log(
        `[CloudPulse] API listening on http://localhost:${env.port} (${env.nodeEnv})`
      );
    });

    const shutdown = async (signal) => {
      console.log(`\n[CloudPulse] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[CloudPulse] Failed to start server:', err.message);
    process.exit(1);
  }
}

start();


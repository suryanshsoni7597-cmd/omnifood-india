const env = require('./config/env');
const app = require('./app');
const connectDB = require('./config/db');
const { disconnectDB } = require('./config/db');
const logger = require('./utils/logger');

let server;

const start = async () => {
  try {
    await connectDB();
    if (env.SEED_IF_EMPTY || env.embeddedDB) {
      const { User } = require('./models');
      if ((await User.estimatedDocumentCount()) === 0) {
        logger.info('Database is empty, loading demo data');
        await require('./utils/seed').seedData();
      }
    }
    server = app.listen(env.PORT, () => logger.info(
      `Listening on port ${env.PORT} (${env.NODE_ENV})${app.serveClient ? ', serving the website too' : ''}`,
    ));
  } catch (err) {
    logger.error(`Startup failed: ${err.message}`);
    process.exit(1);
  }
};

// Stop taking new requests, let in-flight ones finish, then close the database.
const shutdown = (signal) => {
  logger.info(`${signal} received, shutting down`);
  const done = () => disconnectDB().finally(() => process.exit(0));
  if (server) server.close(done); else done();
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => logger.error(`Unhandled rejection: ${reason?.stack || reason}`));

start();

// Built-in database for demos: when no MONGODB_URI is set, the server runs its own
// MongoDB process next to the API. No account or setup is needed, but the data lives
// only as long as the server runs: after a restart it starts again from the demo data.
const path = require('path');

// Keep the MongoDB program inside the project, so the copy downloaded during the
// build is the one found at run time (hosts such as Render keep only the project folder).
process.env.MONGOMS_DOWNLOAD_DIR = process.env.MONGOMS_DOWNLOAD_DIR || path.resolve(__dirname, '../../.mongo-bin');

let server;

const start = async () => {
  const { MongoMemoryServer } = require('mongodb-memory-server');
  server = await MongoMemoryServer.create({
    // A small cache keeps memory use low enough for free hosting plans (512 MB).
    instance: { dbName: 'omnifood_india', args: ['--wiredTigerCacheSizeGB', '0.25'] },
  });
  return server.getUri('omnifood_india');
};

const stop = async () => {
  if (server) await server.stop();
  server = undefined;
};

// Downloads the MongoDB program ahead of time (run during the build).
const download = async () => {
  const { MongoBinary } = require('mongodb-memory-server');
  return MongoBinary.getPath();
};

module.exports = { start, stop, download };

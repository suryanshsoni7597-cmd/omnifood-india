// Build step: downloads the MongoDB program used by the built-in database, so the
// server can start it straight away. Skipped when a real MONGODB_URI is configured.
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

if ((process.env.MONGODB_URI || '').trim()) {
  console.log('MONGODB_URI is set, so the built-in database is not needed. Skipping download.');
  process.exit(0);
}

require('../src/config/embeddedMongo').download()
  .then((bin) => { console.log(`Built-in database ready: ${bin}`); process.exit(0); })
  .catch((err) => { console.error(`Could not download MongoDB for the built-in database: ${err.message}`); process.exit(1); });

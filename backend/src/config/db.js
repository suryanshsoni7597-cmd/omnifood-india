const mongoose = require('mongoose');
const env = require('./env');
const logger = require('../utils/logger');
const embedded = require('./embeddedMongo');

mongoose.set('strictQuery', true);

mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));

// The connection string with its password hidden, safe to print in logs.
const masked = (uri) => {
  const start = uri.indexOf('//') + 2;
  const at = uri.lastIndexOf('@');
  const colon = uri.indexOf(':', start);
  if (start < 2 || at < start || colon < start || colon > at) return uri;
  return `${uri.slice(0, colon + 1)}****${uri.slice(at)}`;
};

// Catches the usual copy-paste mistakes before even trying to connect.
const checkUri = (uri) => {
  const problems = [];
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) problems.push('It must start with mongodb+srv:// (Atlas) or mongodb://.');
  if (/<[^>]*>/.test(uri) || /db_password|YOURPASSWORD/i.test(uri)) {
    problems.push('It still contains a placeholder such as <db_password>. Replace it with the real database user password, without the < > brackets.');
  }
  if (env.isProd && /(localhost|127\.0\.0\.1)/.test(uri)) {
    problems.push('It points at localhost, which does not exist on a hosting server. Use the MongoDB Atlas connection string.');
  }
  // Everything between // and the cluster address: user:password@host
  const authority = (/^mongodb(?:\+srv)?:\/\/([^/?]*)/.exec(uri) || [])[1] || '';
  const atCount = (authority.match(/@/g) || []).length;
  const password = atCount ? authority.slice(authority.indexOf(':') + 1, authority.lastIndexOf('@')) : '';
  if (atCount > 1 || /[#:?\s]/.test(password) || /%(?![0-9A-F]{2})/i.test(password)) {
    problems.push('The password contains a character such as @ # / : ? or a space. Change the database user password in Atlas to letters and numbers only, or URL-encode it (@ becomes %40, # becomes %23).');
  }
  return problems;
};

// Turns a driver error into a plain-language cause and fix.
const explain = (err) => {
  const msg = `${err.name || ''} ${err.message || ''} ${err.reason?.type || ''}`;
  if (/bad auth|authentication failed|auth failed/i.test(msg)) {
    return 'Atlas rejected the username or password. In Atlas > Database Access check the user name, set a new password (letters and numbers only), and paste it into MONGODB_URI.';
  }
  if (/ENOTFOUND|querySrv|EAI_AGAIN|getaddrinfo/i.test(msg)) {
    return 'The cluster address in MONGODB_URI could not be found. Copy the connection string again from Atlas > Connect > Drivers; the part after @ must match your cluster exactly.';
  }
  if (/whitelist|not authorized.*IP|IP.*not.*allowed/i.test(msg) || /Server selection timed out|ReplicaSetNoPrimary|timed out|ETIMEDOUT|ECONNREFUSED/i.test(msg)) {
    return 'The server could not reach the cluster. In Atlas > Network Access add 0.0.0.0/0 (Allow access from anywhere) and wait for it to show Active. Also check the cluster is not paused.';
  }
  return 'Check MONGODB_URI against the connection string shown in Atlas > Connect > Drivers.';
};

const ATTEMPTS = 3;

const connectDB = async () => {
  if (env.embeddedDB) {
    logger.warn('No MONGODB_URI set: starting the built-in database. Demo data is loaded on start and changes are lost when the server restarts. Set MONGODB_URI (for example MongoDB Atlas) to keep data.');
    const conn = await mongoose.connect(await embedded.start());
    logger.info(`Built-in MongoDB ready: ${conn.connection.name}`);
    return conn;
  }

  const uri = env.MONGODB_URI.trim();
  const problems = checkUri(uri);
  if (problems.length) {
    problems.forEach((p) => logger.error(`MONGODB_URI problem: ${p}`));
    throw new Error(`MONGODB_URI looks wrong (${masked(uri)}). See the messages above.`);
  }

  for (let attempt = 1; ; attempt += 1) {
    try {
      const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
      logger.info(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      if (conn.connection.name === 'test') {
        logger.warn('No database name in MONGODB_URI, so data goes to a database called "test". Add /omnifood_india before the ? to name it.');
      }
      return conn;
    } catch (err) {
      logger.error(`MongoDB connection failed (attempt ${attempt} of ${ATTEMPTS}) to ${masked(uri)}: ${err.message}`);
      logger.error(`Likely fix: ${explain(err)}`);
      if (attempt >= ATTEMPTS) throw err;
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
};

const disconnectDB = async () => {
  await mongoose.connection.close();
  if (env.embeddedDB) await embedded.stop();
};

module.exports = connectDB;
module.exports.disconnectDB = disconnectDB;
module.exports.checkUri = checkUri;
module.exports.explain = explain;

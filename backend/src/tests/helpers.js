// Shared test setup: every test file gets its own throwaway in-memory MongoDB,
// filled with the demo data, so tests never touch a real database.
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const request = require('supertest');

let mongod;
let app;

const start = async () => {
  mongod = await MongoMemoryServer.create();
  process.env.NODE_ENV = 'test';
  process.env.MONGODB_URI = mongod.getUri('omnifood_test');
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_only_secret_that_is_long_enough_1234';
  // Required only after the variables above are set, because config is read on load.
  app = require('../app');
  await mongoose.connect(process.env.MONGODB_URI);
  await require('../utils/seed').seedData();
  return app;
};

const stop = async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
};

// api('get', '/meals', { token, body, cookie }) against /api/v1
const api = (method, path, { token, body, cookie } = {}) => {
  let req = request(app)[method](`/api/v1${path}`);
  if (token) req = req.set('Authorization', `Bearer ${token}`);
  if (cookie) req = req.set('Cookie', cookie);
  return body ? req.send(body) : req;
};

const login = async (email, password) => {
  const res = await api('post', '/auth/login', { body: { email, password } });
  return res.body.data.accessToken;
};

const DEMO = {
  admin: ['admin@omnifoodindia.in', 'Admin@123'],
  staff: ['staff@omnifoodindia.in', 'Staff@123'],
  customer: ['amit.sharma@gmail.com', 'User@123'],
};

module.exports = { start, stop, api, login, DEMO, getApp: () => app };

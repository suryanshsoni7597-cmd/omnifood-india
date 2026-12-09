const winston = require('winston');
const env = require('../config/env');

const devFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} ${level}: ${message}${extra}`;
  })
);

const logger = winston.createLogger({
  level: env.isTest ? 'error' : env.isProd ? 'info' : 'debug',
  format: env.isProd ? winston.format.combine(winston.format.timestamp(), winston.format.json()) : devFormat,
  transports: [new winston.transports.Console()],
});

module.exports = logger;

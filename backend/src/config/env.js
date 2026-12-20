const dotenv = require('dotenv');

dotenv.config();

const isTest = process.env.NODE_ENV === 'test';

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isTest,
  port: Number(process.env.PORT) || 5000,
  mongodbUri:
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cloudpulse',
  jwtSecret:
    process.env.JWT_SECRET || (isTest ? 'test-jwt-secret-key-do-not-use-in-prod' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};

if (!env.jwtSecret && !isTest) {
  throw new Error(
    'Missing required environment variable: JWT_SECRET. Copy backend/.env.example to backend/.env and set JWT_SECRET.'
  );
}

module.exports = env;


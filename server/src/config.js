require('dotenv').config();

function need(key) {
  const value = process.env[key];
  if (!value) throw new Error(`Environment variable ${key} is required`);
  return value;
}

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 4000,
  mongoUri: need('MONGO_URI'),
  jwtSecret: need('JWT_SECRET'),
  jwtTtl: process.env.JWT_TTL || '2h',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()),
};

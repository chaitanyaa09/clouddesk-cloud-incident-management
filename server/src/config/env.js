const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  mongodbUri: process.env.MONGODB_URI || '',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  jwtSecret:
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV === 'production' ? '' : 'clouddesk-dev-secret-change-in-production'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: process.env.COOKIE_NAME || 'clouddesk_token',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  adminBootstrapSecret:
    process.env.ADMIN_BOOTSTRAP_SECRET ||
    (process.env.NODE_ENV === 'test' ? 'test-bootstrap-secret-123456' : ''),
};

if (env.nodeEnv === 'production') {
  if (env.useInMemoryDb) {
    throw new Error('USE_IN_MEMORY_DB cannot be enabled in production');
  }
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI must be defined in production');
  }
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be defined and at least 32 characters in production');
  }
}

module.exports = env;

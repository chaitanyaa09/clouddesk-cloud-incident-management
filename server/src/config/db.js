const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;

async function connectDB() {
  if (env.nodeEnv === 'production' && env.useInMemoryDb) {
    throw new Error('USE_IN_MEMORY_DB cannot be enabled in production.');
  }

  let uri = '';

  if (env.nodeEnv === 'test') {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  } else if (env.useInMemoryDb) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.warn(
      'Warning: Running in local DEMO mode (USE_IN_MEMORY_DB=true). All data will be lost when the backend stops.'
    );
  } else {
    uri = env.mongodbUri;
  }

  if (!uri) {
    throw new Error(
      'MONGODB_URI is not configured. Set MONGODB_URI in server/.env or set USE_IN_MEMORY_DB=true for local demo mode.'
    );
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };

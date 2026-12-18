const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;

async function connectDB() {
  let uri = env.mongodbUri;

  if (!uri && (env.useInMemoryDb || env.nodeEnv === 'test')) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    if (env.nodeEnv !== 'test') {
      console.warn('Warning: Using in-memory MongoDB instance for local development.');
    }
  }

  if (!uri) {
    throw new Error(
      'MONGODB_URI is not configured. Set MONGODB_URI in server/.env or set USE_IN_MEMORY_DB=true for local development.'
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

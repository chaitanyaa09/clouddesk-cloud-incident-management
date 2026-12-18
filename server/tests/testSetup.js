const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../src/config/db');

async function setupTestDB() {
  await connectDB();
}

async function clearTestDB() {
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((col) => col.deleteMany({})));
}

async function teardownTestDB() {
  await disconnectDB();
}

module.exports = { setupTestDB, clearTestDB, teardownTestDB };

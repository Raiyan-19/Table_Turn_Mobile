const mongoose = require('mongoose');

let connectionPromise;

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri =
    process.env.MONGO_URI ||
    (process.env.NODE_ENV === 'production' ? null : 'mongodb://127.0.0.1:27017/tableturn');

  if (!uri) {
    throw new Error('MONGO_URI must be configured in production.');
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  }).then(() => {
    console.log(`[MongoDB] Connected successfully to database: ${mongoose.connection.name}`);
    return mongoose.connection;
  }).catch((err) => {
    console.error(`[MongoDB] Connection error: ${err.message}`);
    throw err;
  });

  try {
    return await connectionPromise;
  } finally {
    connectionPromise = null;
  }
}

module.exports = connectDB;

import mongoose from 'mongoose';

/**
 * Connect Mongoose to MongoDB. The URI is passed explicitly in tests and read
 * from the environment when the server starts normally.
 */
export async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) {
    throw new Error('MONGO_URI is not defined. Copy server/.env.example to server/.env and set it.');
  }

  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  const { host, name } = connection.connection;
  console.log(`MongoDB connected: ${host}/${name}`);
  return connection;
}

export async function disconnectDB() {
  await mongoose.connection.close();
}

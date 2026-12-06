import mongoose from 'mongoose';
import env from './env.js';

const connectDB = async () => {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI environment variable is required');
  }

  const conn = await mongoose.connect(env.mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
};

export default connectDB;

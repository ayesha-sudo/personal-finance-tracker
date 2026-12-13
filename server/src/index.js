import dns from 'node:dns';
dns.setServers(['8.8.8.8', '8.8.4.4']);
import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { config } from './config.js';

async function main() {
  try {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
  } catch (err) {
    console.error(`\nCould not connect to MongoDB at ${config.mongoUri.replace(/\/\/[^@]*@/, '//***@')}`);
    console.error(`Reason: ${err.message}`);
    console.error('Is MongoDB running? See the README for local MongoDB or MongoDB Atlas setup.\n');
    process.exit(1);
  }
  console.log('MongoDB connected');

  const app = createApp();
  app.get('/api/test', (req, res) => {
  res.json({ message: "Hello from the backend and MongoDB!" });
});
  app.listen(config.port, () => console.log(`API running on http://localhost:${config.port}`));
}

main();

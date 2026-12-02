import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { runSeed } from './seed.js';

async function startDemo() {
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await connectDB(uri);
  const summary = await runSeed();
  console.log('In-memory MongoDB started & seeded:', summary);

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`Vasati demo API listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    server.close();
    await mongod.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startDemo().catch((err) => {
  console.error('Failed to start demo server:', err);
  process.exit(1);
});

const path = require('node:path');
const http = require('node:http');
const express = require('express');
const { Server } = require('socket.io');
const { kafka, topic } = require('./kafka');
const posts = require('./posts');
const { connectProducer, publishPostView, disconnectProducer } = require('./producer');
const { startConsumer, stopConsumer, snapshot } = require('./consumer');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const port = Number(process.env.PORT || 3000);

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api/posts', (_request, response) => {
  response.json(posts);
});

app.post('/api/posts/:postId/view', async (request, response) => {
  const { postId } = request.params;
  if (!posts.some((post) => post.id === postId)) {
    return response.status(404).json({ error: 'Unknown post' });
  }

  try {
    const event = await publishPostView(postId);
    // Publishing only acknowledges Kafka. The consumer alone changes counts and broadcasts them.
    return response.status(202).json({ eventId: event.eventId, status: 'published' });
  } catch (error) {
    console.error('Could not publish post view:', error);
    return response.status(503).json({ error: 'Kafka is unavailable; view was not recorded' });
  }
});

io.on('connection', (socket) => {
  socket.emit('trends:update', snapshot());
});

async function start() {
  const admin = kafka.admin();
  try {
    await admin.connect();
    await admin.createTopics({ topics: [{ topic, numPartitions: 1, replicationFactor: 1 }] });
  } finally {
    await admin.disconnect();
  }

  await connectProducer();
  await startConsumer((state) => io.emit('trends:update', state));
  server.listen(port, () => console.log(`Kafka Trends Demo: http://localhost:${port}`));
}

async function shutdown() {
  io.close();
  server.close();
  await Promise.allSettled([stopConsumer(), disconnectProducer()]);
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start().catch((error) => {
  console.error('Could not start Kafka Trends Demo. Check KAFKA_BROKERS and your broker:', error);
  process.exitCode = 1;
});

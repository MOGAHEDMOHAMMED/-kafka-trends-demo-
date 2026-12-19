const { kafka, topic } = require('./kafka');
const posts = require('./posts');

const consumer = kafka.consumer({
  groupId: process.env.KAFKA_GROUP_ID || 'kafka-trends-demo-consumer'
});
const validPostIds = new Set(posts.map((post) => post.id));
const counts = new Map(posts.map((post) => [post.id, 0]));
const recentEvents = [];

function snapshot() {
  const trending = posts
    .map((post) => ({ postId: post.id, author: post.author, content: post.content, views: counts.get(post.id) }))
    .sort((a, b) => b.views - a.views || a.postId.localeCompare(b.postId));

  return {
    counts: Object.fromEntries(counts),
    trending,
    recentEvents: [...recentEvents]
  };
}

function applyMessage(message, onUpdate) {
  let event;
  try {
    event = JSON.parse(message.value?.toString() || '');
  } catch {
    console.warn('Ignoring malformed post-view event');
    return;
  }

  if (event.eventType !== 'POST_VIEW' || !validPostIds.has(event.postId) ||
      message.key?.toString() !== event.postId ||
      typeof event.eventId !== 'string' || typeof event.timestamp !== 'string') {
    console.warn('Ignoring invalid post-view event');
    return;
  }

  counts.set(event.postId, counts.get(event.postId) + 1);
  recentEvents.unshift(event);
  if (recentEvents.length > 8) recentEvents.pop();
  onUpdate(snapshot());
}

async function startConsumer(onUpdate) {
  await consumer.connect();
  await consumer.subscribe({ topic, fromBeginning: false });
  await consumer.run({
    eachMessage: async ({ message }) => applyMessage(message, onUpdate)
  });
}

async function stopConsumer() {
  await consumer.disconnect();
}

module.exports = { startConsumer, stopConsumer, snapshot };

const { randomUUID } = require('node:crypto');
const { kafka, topic } = require('./kafka');

const producer = kafka.producer();

async function connectProducer() {
  await producer.connect();
}

async function publishPostView(postId) {
  const event = {
    eventId: randomUUID(),
    postId,
    eventType: 'POST_VIEW',
    timestamp: new Date().toISOString()
  };

  await producer.send({
    topic,
    messages: [{ key: postId, value: JSON.stringify(event) }]
  });

  return event;
}

async function disconnectProducer() {
  await producer.disconnect();
}

module.exports = { connectProducer, publishPostView, disconnectProducer };

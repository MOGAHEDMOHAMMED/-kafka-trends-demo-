const { Kafka, logLevel } = require('kafkajs');

const brokers = (process.env.KAFKA_BROKERS || 'localhost:9092')
  .split(',')
  .map((broker) => broker.trim())
  .filter(Boolean);

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || 'kafka-trends-demo',
  brokers,
  logLevel: logLevel.WARN
});

const topic = 'post-views';

module.exports = { kafka, topic };

import { Kafka } from 'kafkajs';
import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || 'kafka-consumer',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
});

const redisClient = createClient({
  url: `redis://${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || '6379'}`
});

redisClient.on('error', (err) => console.error('Redis Client Error', err));

const consumer = kafka.consumer({ groupId: process.env.KAFKA_GROUP_ID || 'data-sync-group' });

const start = async () => {
  await redisClient.connect();
  console.log('Connected to Redis');

  await consumer.connect();
  console.log('Connected to Kafka Consumer');

  await consumer.subscribe({ 
    topic: process.env.KAFKA_TOPIC || 'csv_data_uploaded', 
    fromBeginning: true 
  });

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      const prefix = `${topic}[${partition} | ${message.offset}] / ${message.timestamp}`;
      console.log(`- ${prefix} ${message.key}#${message.value}`);

      try {
        const payload = JSON.parse(message.value?.toString() || '{}');
        if (payload.type === 'USER_UPDATED' && payload.payload) {
          const user = payload.payload;
          
          // Update Redis Cache
          // We can store all users in a hash or a list, but the fetch API needs to retrieve "all records".
          // Let's store individual users in a hash 'users' and also maintain a list of IDs if needed, 
          // or just store the whole list as a single JSON blob for simplicity if it's not too large.
          // For this assessment, let's store them in a hash 'users_cache' where key is email and value is user JSON.
          await redisClient.hSet('users_cache', user.email, JSON.stringify(user));
          
          console.log(`Updated cache for user: ${user.email}`);
        }
      } catch (error) {
        console.error('Error processing Kafka message:', error);
        // KafkaJS handles retries based on the consumer configuration.
        // For genuine production use, we might want to push to a DLQ here.
      }
    },
  });
};

start().catch(err => {
  console.error('Failed to start Kafka Consumer:', err);
  process.exit(1);
});

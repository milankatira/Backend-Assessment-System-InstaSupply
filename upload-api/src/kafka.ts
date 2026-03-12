import { Kafka } from 'kafkajs';
import dotenv from 'dotenv';

dotenv.config();

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || 'upload-api',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
});

const producer = kafka.producer();

export const connectProducer = async () => {
  await producer.connect();
};

export const sendDataEvent = async (data: any) => {
  await producer.send({
    topic: process.env.KAFKA_TOPIC || 'csv_data_uploaded',
    messages: [
      { value: JSON.stringify(data) },
    ],
  });
};

export default producer;

import express from 'express';
import { createClient } from 'redis';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const app = express();
const port = process.env.PORT || 3001;

const redisClient = createClient({
  url: `redis://${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || '6379'}`
});

redisClient.on('error', (err) => console.error('Redis Client Error', err));

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'user',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_NAME || 'assessment_db',
});

app.use(express.json());

app.get('/users', async (req, res) => {
  try {
    // 1. Try Cache
    const cachedUsers = await redisClient.hGetAll('users_cache');
    const usersList = Object.values(cachedUsers).map(u => JSON.parse(u));

    if (usersList.length > 0) {
      console.log('Serving from Redis cache');
      return res.json({ source: 'cache', data: usersList });
    }

    // 2. Fallback to DB
    console.log('Cache miss, fetching from DB');
    const result = await pool.query('SELECT * FROM users ORDER BY created_at DESC');
    const dbUsers = result.rows;

    // 3. Re-populate cache (optional, but good for next call)
    if (dbUsers.length > 0) {
      for (const user of dbUsers) {
        await redisClient.hSet('users_cache', user.email, JSON.stringify(user));
      }
    }

    res.json({ source: 'database', data: dbUsers });

  } catch (error: any) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

const start = async () => {
  try {
    await redisClient.connect();
    console.log('Connected to Redis');
    
    app.listen(port, () => {
      console.log(`Fetch API listening at http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Failed to start Fetch API:', error);
    process.exit(1);
  }
};

start();

import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'user',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_NAME || 'assessment_db',
});

export const query = (text: string, params?: any[]) => pool.query(text, params);

export const upsertUser = async (name: string, email: string, age: number) => {
  const text = `
    INSERT INTO users (name, email, age)
    VALUES ($1, $2, $3)
    ON CONFLICT (email)
    DO UPDATE SET name = EXCLUDED.name, age = EXCLUDED.age, updated_at = NOW()
    RETURNING *;
  `;
  const res = await pool.query(text, [name, email, age]);
  return res.rows[0];
};

export default pool;

import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

// Hosted databases need SSL; a local Postgres usually has it off.
// Set PGSSL=false to connect without it.
const useSsl = process.env.PGSSL !== 'false';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
});

export default pool;

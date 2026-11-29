const { Pool } = require('pg');

if (typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile();
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}

let poolInstance = null;
let schemaPromise = null;

function getPool() {
  if (poolInstance) return poolInstance;
  if (!process.env.DATABASE_URL) {
    const err = new Error('DATABASE_URL belum dikonfigurasi di environment variables.');
    err.statusCode = 500;
    throw err;
  }
  poolInstance = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });
  return poolInstance;
}

const pool = {
  query: (...args) => getPool().query(...args),
  connect: (...args) => getPool().connect(...args),
  end: () => (poolInstance ? poolInstance.end() : Promise.resolve())
};

// Prefix all tables with planify_ to stay isolated from existing tables in the shared database.
async function initSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS planify_users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS planify_sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES planify_users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_planify_sessions_user
      ON planify_sessions (user_id);

    CREATE TABLE IF NOT EXISTS planify_profiles (
      client_id TEXT PRIMARY KEY,
      user_name TEXT NOT NULL DEFAULT '',
      theme TEXT NOT NULL DEFAULT 'light',
      focus_duration INTEGER NOT NULL DEFAULT 25,
      short_break_duration INTEGER NOT NULL DEFAULT 5,
      long_break_duration INTEGER NOT NULL DEFAULT 15,
      notif_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS planify_tasks (
      id TEXT PRIMARY KEY,
      client_id TEXT NOT NULL REFERENCES planify_profiles(client_id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      course TEXT NOT NULL,
      deadline TIMESTAMPTZ NOT NULL,
      priority TEXT NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')),
      status TEXT NOT NULL CHECK (status IN ('To Do', 'In Progress', 'Completed')),
      subtasks JSONB NOT NULL DEFAULT '[]'::jsonb,
      notes TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_planify_tasks_client_deadline
      ON planify_tasks (client_id, deadline);

    CREATE TABLE IF NOT EXISTS planify_exams (
      id TEXT PRIMARY KEY,
      client_id TEXT NOT NULL REFERENCES planify_profiles(client_id) ON DELETE CASCADE,
      course TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('UTS', 'UAS', 'Kuis', 'Praktikum')),
      exam_date DATE NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_planify_exams_client_date
      ON planify_exams (client_id, exam_date);

    CREATE TABLE IF NOT EXISTS planify_pomo_stats (
      client_id TEXT NOT NULL REFERENCES planify_profiles(client_id) ON DELETE CASCADE,
      stat_date DATE NOT NULL,
      completed_sessions INTEGER NOT NULL DEFAULT 0,
      total_focus_minutes INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (client_id, stat_date)
    );
  `);
}

function ensureSchema() {
  if (!schemaPromise) {
    schemaPromise = initSchema().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

module.exports = { pool, initSchema, ensureSchema };

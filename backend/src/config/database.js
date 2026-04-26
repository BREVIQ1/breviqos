const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: 'breviqos',
  password: 'breviqos_secret',
  database: 'breviqos',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
  process.stderr.write(`Unexpected DB pool error: ${err.message}\n`);
});

module.exports = pool;

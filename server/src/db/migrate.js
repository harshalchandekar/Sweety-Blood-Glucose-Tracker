'use strict';

// Idempotent migration runner.
// Usage: node src/db/migrate.js
// Applies ./schema.sql once, tracking applied versions in schema_migrations.

const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

const SCHEMA_FILE = path.join(__dirname, 'schema.sql');

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version   VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    const version = '001_initial_schema';
    const { rowCount } = await client.query(
      'SELECT 1 FROM schema_migrations WHERE version = $1',
      [version]
    );

    if (rowCount > 0) {
      console.log(`Migration ${version} already applied. Nothing to do.`);
      await client.query('COMMIT');
      return;
    }

    const sql = fs.readFileSync(SCHEMA_FILE, 'utf8');
    await client.query(sql);

    await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [version]);
    await client.query('COMMIT');
    console.log(`Migration ${version} applied successfully.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

migrate()
  .catch((err) => {
    console.error('Migration failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());

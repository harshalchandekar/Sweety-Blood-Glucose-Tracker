'use strict';

/**
 * Root-level seed script.
 * Delegates to server/src/db/seed.js for actual seeding logic.
 * Usage: node seed.js
 *
 * For local development, ensure .env has a local DATABASE_URL like:
 * DATABASE_URL=postgresql://postgres:password@localhost:5432/sweety
 *
 * For Docker, use docker-compose: docker exec -it sweety-server node src/db/seed.js
 */

const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// Check if we're in the right directory
const seedPath = path.join(__dirname, 'server', 'src', 'db', 'seed.js');
if (!fs.existsSync(seedPath)) {
  console.error('Could not find server/src/db/seed.js');
  process.exit(1);
}

// For local development, override DATABASE_URL to use localhost if it's set to Docker hostname
const env = { ...process.env };
if (env.DATABASE_URL && env.DATABASE_URL.includes('@db:')) {
  console.log('Detected Docker DATABASE_URL. For local seeding, set DATABASE_URL to use localhost in .env');
  console.log('Example: DATABASE_URL=postgresql://postgres:password@localhost:5432/sweety');
  console.log('Or run inside Docker: docker exec -it sweety-server node src/db/seed.js');
  process.exit(1);
}

// Run the actual seed script
const result = spawnSync('node', [seedPath], {
  stdio: 'inherit',
  env: { ...env, NODE_ENV: env.NODE_ENV || 'development' }
});

process.exit(result.status);
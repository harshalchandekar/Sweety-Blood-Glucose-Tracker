'use strict';

require('dotenv').config();

// Demo data only. Running this against a production DB would create the
// publicly-known demo@example.com / password123 account.
if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to run seed in production. Use SEED_FORCE=1 only if you really mean it.');
  if (process.env.SEED_FORCE !== '1') process.exit(1);
}

const pool = require('../config/db');
const bcrypt = require('bcryptjs');

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Insert demo user
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 10;
    const passwordHash = await bcrypt.hash('password123', saltRounds);
    const userResult = await client.query(
      `INSERT INTO users (name, email, password_hash, created_at)
       VALUES ($1, $2, $3, now())
       RETURNING id`,
      ['Demo User', 'demo@example.com', passwordHash]
    );
    const userId = userResult.rows[0].id;

    // Get current month and previous month
    const now = new Date();
    const currentYear = now.getUTCFullYear();
    const currentMonth = now.getUTCMonth() + 1; // 1-12
    const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;

    // Pick 3 days from current month, 3 days from previous month = 6 days × 4 slots = 12 readings
    const slots = ['Morning', 'After breakfast', 'After lunch', 'After dinner'];
    const currentMonthDays = [5, 15, 25];
    const prevMonthDays = [10, 20, 28];

    const formatDate = (year, month, day) => new Date(Date.UTC(year, month - 1, day)).toISOString().split('T')[0];

    for (const day of currentMonthDays) {
      const date = formatDate(currentYear, currentMonth, day);
      for (const slot of slots) {
        const value = 100 + Math.floor(Math.random() * 201); // 100-300 range
        await client.query(
          `INSERT INTO readings (user_id, reading_date, time_slot, value)
           VALUES ($1, $2, $3, $4)`,
          [userId, date, slot, value]
        );
      }
    }

    for (const day of prevMonthDays) {
      const date = formatDate(prevYear, prevMonth, day);
      for (const slot of slots) {
        const value = 100 + Math.floor(Math.random() * 201); // 100-300 range
        await client.query(
          `INSERT INTO readings (user_id, reading_date, time_slot, value)
           VALUES ($1, $2, $3, $4)`,
          [userId, date, slot, value]
        );
      }
    }

    await client.query('COMMIT');
    console.log('Seed data created successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
  }
}

seed().catch(console.error);

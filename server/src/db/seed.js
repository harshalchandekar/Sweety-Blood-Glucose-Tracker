'use strict';

const { pool } = require('../config/db');
const bcrypt = require('bcrypt');

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Insert demo user
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 10;
    const passwordHash = await bcrypt.hash('password123', saltRounds);
    const userResult = await client.query(
      'INSERT INTO users (name, email, password_hash, created_at)
       VALUES ($1, $2, $3, now())
       RETURNING id',
      ['Demo User', 'demo@example.com', passwordHash]
    );
    const userId = userResult.rows[0].id;

    // Get current month and previous month
    const now = new Date();
    const currentYear = now.getUTCFullYear();
    const currentMonth = now.getUTCMonth() + 1; // 1-12
    const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;

    // Helper to generate dates
    const generateDates = (year, month) => {
      const dates = [];
      const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
      for (let day = 1; day <= lastDay; day++) {
        dates.push(new Date(Date.UTC(year, month - 1, day)).toISOString().split('T')[0]);
      }
      return dates;
    };
    const currentMonthDates = generateDates(currentYear, currentMonth);
    const prevMonthDates = generateDates(prevYear, prevMonth);

    // Insert readings for both months
    const slots = ['Morning', 'After breakfast', 'After lunch', 'After dinner'];
    const allDates = [...currentMonthDates, ...prevMonthDates];

    for (const date of allDates) {
      // For each date, insert readings for all 4 slots
      for (const slot of slots) {
        const value = 100 + Math.floor(Math.random() * 201); // 100-300 range
        await client.query(
          'INSERT INTO readings (user_id, reading_date, time_slot, value)
           VALUES ($1, $2, $3, $4)',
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

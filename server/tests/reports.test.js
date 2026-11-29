'use strict';

const request = require('supertest');
const app = require('../index');
const { pool } = require('../config/db');

describe('Reports API', () => {
  let token;
  let userId;

  beforeAll(async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'demo@example.com',
      password: 'password123',
    });
    token = res.body.token;
    userId = res.body.user?.id || (await pool.query('SELECT id FROM users WHERE email = $1', ['demo@example.com'])).rows[0].id;
  });

  afterAll(async () => {
    await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);
    await pool.end();
  });

  describe('GET /api/reports/daily', () => {
    test('returns daily report with aggregates', async () => {
      const today = new Date().toISOString().split('T')[0];
      // Seed multiple readings for today
      const values = [50, 100, 200, 300];
      for (const val of values) {
        await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({ reading_date: today, time_slot: 'Morning', value: val });
      }
      const res = await request(app)
        .get('/api/reports/daily')
        .set('Authorization', `Bearer ${token}`)
        .query({ date: today });
      expect(res.status).toBe(200);
      expect(res.body.average).toBe(162.5); // (50+100+200+300)/4
      expect(res.body.highest).toBe(300);
      expect(res.body.lowest).toBe(50);
      expect(res.body.count).toBe(4);
      expect(res.body.values).toEqual([50, 100, 200, 300]);
    });

    test('handles empty day', async () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const dateStr = yesterday.toISOString().split('T')[0];
      const res = await request(app)
        .get('/api/reports/daily')
        .set('Authorization', `Bearer ${token}`)
        .query({ date: dateStr });
      expect(res.status).toBe(200);
      expect(res.body.average).toBe(0);
      expect(res.body.count).toBe(0);
      expect(res.body.values).toEqual([]);
    });
  });

  describe('GET /api/reports/mtd', () => {
    test('returns month-to-date report', async () => {
      const today = new Date().toISOString().split('T')[0];
      // Create readings across the month
      const dates = [];
      for (let i = 0; i < 5; i++) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        if (d < new Date(today.slice(0, 10) + 'T00:00:00.000Z')) {
          dates.push(d.toISOString().split('T')[0]);
        }
      }
      // Ensure we have readings from 1st to today
      for (const date of dates) {
        await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({ reading_date: date, time_slot: 'Morning', value: 150 });
      }
      const res = await request(app)
        .get('/api/reports/mtd')
        .set('Authorization', `Bearer ${token}`)
        .query({ date: today });
      expect(res.status).toBe(200);
      expect(res.body.count).toBe(dates.length);
      expect(res.body.average).toBeGreaterThan(0);
    });
  });

  describe('GET /api/reports/monthly', () => {
    test('returns previous month report', async () => {
      const now = new Date();
      const year = now.getUTCFullYear();
      const month = now.getUTCMonth() + 1; // 1-12
      const prevMonth = month === 1 ? 12 : month - 1;
      const prevYear = month === 1 ? year - 1 : year;
      // Create readings in previous month
      const start = new Date(Date.UTC(prevYear, prevMonth - 1, 1));
      const end = new Date(Date.UTC(prevYear, prevMonth, 0));
      const dates = [];
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        dates.push(d.toISOString().split('T')[0]);
      }
      // Insert 3 readings per date across slots
      const slots = ['Morning', 'After breakfast', 'After lunch'];
      for (const date of dates) {
        for (const slot of slots) {
          await request(app)
            .post('/api/readings')
            .set('Authorization', `Bearer ${token}`)
            .send({ reading_date: date, time_slot: slot, value: 150 });
        }
      }
      const res = await request(app)
        .get('/api/reports/monthly')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.count).toBe(dates.length * slots.length);
      expect(res.body.average).toBe(150);
    });
  });
});
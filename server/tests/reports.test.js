'use strict';

const request = require('supertest');
const app = require('../index');
const pool = require('../src/config/db');

const TEST_EMAIL = `testrep+${Date.now()}@example.com`;
const TEST_PASSWORD = 'password123';

describe('Reports API', () => {
  let token;
  let userId;

  beforeAll(async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
    });
    const res = await request(app).post('/api/auth/login').send({
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
    });
    token = res.body.token;
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    userId = meRes.body.id;
  });

  afterAll(async () => {
    await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);
    await pool.query('DELETE FROM users WHERE id = $1', [userId]);
    await pool.end();
  });
  describe('GET /api/reports/daily', () => {
    test('returns daily report with aggregates', async () => {
      const today = '2026-11-17';
      const values = [50, 100, 200, 300];
      const slots = ['Morning', 'After breakfast', 'After lunch', 'After dinner'];
      for (let i = 0; i < values.length; i++) {
        const res = await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({ reading_date: today, time_slot: slots[i], value: values[i] });
        expect(res.status).toBe(201);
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
      const yesterday = '2026-11-16';
      const res = await request(app)
        .get('/api/reports/daily')
        .set('Authorization', `Bearer ${token}`)
        .query({ date: yesterday });
      expect(res.status).toBe(200);
      expect(res.body.average).toBe(0);
      expect(res.body.count).toBe(0);
      expect(res.body.values).toEqual([]);
    });
  });

  describe('GET /api/reports/mtd', () => {
    test('returns month-to-date report', async () => {
      const today = '2026-10-28';
      const dates = ['2026-10-20', '2026-10-22', '2026-10-24', '2026-10-26', '2026-10-28'];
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
      const start = new Date(Date.UTC(prevYear, prevMonth - 1, 1));
      const end = new Date(Date.UTC(prevYear, prevMonth, 0));
      const dates = [];
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        dates.push(d.toISOString().split('T')[0]);
      }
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

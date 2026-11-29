'use strict';

const request = require('supertest');
const app = require('../index');
const pool = require('../src/config/db');
const { validateReading } = require('../src/services/validation');

const TEST_EMAIL = `test+${Date.now()}@example.com`;
const TEST_PASSWORD = 'password123';

// Fixed past dates (all <= today, none collide with seed days 5/15/25).
const dates = {
  paginated: ['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14', '2026-11-16'],
  create: '2026-11-17',
  invalidValue: '2026-11-18',
  duplicateSlot: '2026-11-19',
  maxPerDay: '2026-11-20',
  update: '2026-11-18',
  updateDuplicate: '2026-11-21',
  delete: '2026-11-22',
};

describe('Readings API', () => {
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

  describe('GET /api/readings', () => {
    test('returns paginated readings', async () => {
      for (const date of dates.paginated) {
        await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({ reading_date: date, time_slot: 'Morning', value: 120 });
      }
      const res = await request(app)
        .get('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .query({ page: 1, limit: 5 });
      expect(res.status).toBe(200);
      expect(res.body.readings).toHaveLength(5);
      expect(res.body.pagination.page).toBe(1);
      expect(res.body.pagination.totalPages).toBeGreaterThan(1);
    });

    test('validates pagination parameters', async () => {
      const res = await request(app)
        .get('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .query({ page: 0, limit: 10 });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Page number must be at least 1.');
    });
  });

  describe('POST /api/readings', () => {
    test('creates a valid reading', async () => {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: dates.create, time_slot: 'Morning', value: 150 });
      expect(res.status).toBe(201);
      expect(res.body.reading_date).toBe(dates.create);
      expect(res.body.time_slot).toBe('Morning');
      expect(res.body.value).toBe(150);
    });

    test('rejects invalid value', async () => {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: dates.invalidValue, time_slot: 'Morning', value: 10 });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
      const count = (await pool.query(
        'SELECT COUNT(*) FROM readings WHERE user_id = $1 AND reading_date = $2',
        [userId, dates.invalidValue]
      )).rows[0].count;
      expect(count).toBe('0');
    });

    test('rejects duplicate slot', async () => {
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: dates.duplicateSlot, time_slot: 'Morning', value: 150 });
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: dates.duplicateSlot, time_slot: 'Morning', value: 150 });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe(`You already have an Morning reading for this date.`);
    });

    test('rejects 5th reading (max 4 per day)', async () => {
      const slots = ['Morning', 'After breakfast', 'After lunch', 'After dinner'];
      for (const slot of slots) {
        await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({ reading_date: dates.maxPerDay, time_slot: slot, value: 150 });
      }
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: dates.maxPerDay, time_slot: 'After lunch', value: 150 });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('You can add only 4 readings per day.');
    });
  });

  describe('PUT /api/readings/:id', () => {
    test('updates a reading', async () => {
      const create = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: dates.update, time_slot: 'Morning', value: 150 });
      const readingId = create.body.id;
      const res = await request(app)
        .put(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: dates.update, time_slot: 'Morning', value: 200 });
      expect(res.status).toBe(200);
      expect(res.body.value).toBe(200);
    });

    test('rejects update with duplicate slot', async () => {
      const first = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: dates.updateDuplicate, time_slot: 'Morning', value: 150 });
      const second = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: dates.updateDuplicate, time_slot: 'After breakfast', value: 150 });
      const res = await request(app)
        .put(`/api/readings/${second.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: dates.updateDuplicate, time_slot: 'Morning', value: 150 });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe(`You already have an Morning reading for this date.`);
    });
  });

  describe('DELETE /api/readings/:id', () => {
    test('deletes a reading', async () => {
      const create = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: dates.delete, time_slot: 'Morning', value: 150 });
      const readingId = create.body.id;
      const res = await request(app)
        .delete(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Reading deleted successfully');
      const count = (await pool.query(
        'SELECT COUNT(*) FROM readings WHERE id = $1',
        [readingId]
      )).rows[0].count;
      expect(count).toBe('0');
    });
  });

  describe('validation service', () => {
    test('validateReading returns exact error strings', () => {
      expect(validateReading({ value: '', reading_date: '2026-11-10', time_slot: 'Morning' })).toBe('Please enter a glucose value.');
      expect(validateReading({ value: 10, reading_date: '2026-11-10', time_slot: 'Morning' })).toBe('Value must be between 40 and 600 mg/dl.');
      expect(validateReading({ value: 700, reading_date: '2026-11-10', time_slot: 'Morning' })).toBe('Value must be between 40 and 600 mg/dl.');
      expect(validateReading({ value: 150, reading_date: '2027-01-01', time_slot: 'Morning' })).toBe('Date cannot be in the future.');
      expect(validateReading({ value: 150, reading_date: '2026-11-10', time_slot: 'Morning' })).toBeNull();
    });
  });
});

'use strict';

const request = require('supertest');
const app = require('../index');
const { pool } = require('../config/db');
const { validateReading } = require('../src/services/validation');

describe('Readings API', () => {
  let token;
  let userId;

  beforeAll(async () => {
    // Get JWT for demo user
    const res = await request(app).post('/api/auth/login').send({
      email: 'demo@example.com',
      password: 'password123',
    });
    token = res.body.token;
    userId = res.body.user?.id || (await pool.query('SELECT id FROM users WHERE email = $1', ['demo@example.com'])).rows[0].id;
  });

  afterAll(async () => {
    // Clean up test DB (this test DB is separate from dev)
    await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);
    await pool.end();
  });

  describe('GET /api/readings', () => {
    test('returns paginated readings', async () => {
      // Seed multiple readings
      const readings = [];
      for (let i = 0; i < 12; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const isoDate = date.toISOString().split('T')[0];
        const res = await request(app)
          .get('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .query({ page: 1, limit: 5 });
        expect(res.status).toBe(200);
        expect(res.body.readings).toHaveLength(5);
        expect(res.body.pagination.page).toBe(1);
        expect(res.body.pagination.totalPages).toBeGreaterThan(1);
      }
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
      const today = new Date().toISOString().split('T')[0];
      const payload = {
        reading_date: today,
        time_slot: 'Morning',
        value: 150,
      };
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send(payload);
      expect(res.status).toBe(201);
      expect(res.body.reading_date).toBe(today);
      expect(res.body.time_slot).toBe('Morning');
      expect(res.body.value).toBe(150);
    });

    test('rejects invalid value', async () => {
      const today = new Date().toISOString().split('T')[0];
      const payload = { reading_date: today, time_slot: 'Morning', value: 10 };
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send(payload);
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
      // Verify no reading was created
      const count = (await pool.query('SELECT COUNT(*) FROM readings WHERE user_id = $1', [userId])).rows[0].count;
      expect(count).toBe(0);
    });

    test('rejects duplicate slot', async () => {
      const today = new Date().toISOString().split('T')[0];
      // Create first reading
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: today, time_slot: 'Morning', value: 150 });
      // Try second reading same slot
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: today, time_slot: 'Morning', value: 150 });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('You already have an Morning reading for this date.');
    });

    test('rejects 5th reading (max 4 per day)', async () => {
      const today = new Date().toISOString().split('T')[0];
      // Create 4 readings with different slots
      const slots = ['Morning', 'After breakfast', 'After lunch', 'After dinner'];
      for (const slot of slots) {
        await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({ reading_date: today, time_slot: slot, value: 150 });
      }
      // Try 5th reading
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: today, time_slot: 'Morning', value: 150 });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('You can add only 4 readings per day.');
    });
  });

  describe('PUT /api/readings/:id', () => {
    let readingId;
    beforeEach(async () => {
      const today = new Date().toISOString().split('T')[0];
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: today, time_slot: 'Morning', value: 150 });
      readingId = res.body.id;
    });

    test('updates a reading', async () => {
      const today = new Date().toISOString().split('T')[0];
      const res = await request(app)
        .put(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: today, time_slot: 'Morning', value: 200 });
      expect(res.status).toBe(200);
      expect(res.body.value).toBe(200);
    });

    test('rejects update with duplicate slot', async () => {
      const today = new Date().toISOString().split('T')[0];
      // Create second reading with different slot
      const res2 = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: today, time_slot: 'After breakfast', value: 150 });
      const readingId2 = res2.body.id;
      // Try to update first reading to same slot as second
      const res = await request(app)
        .put(`/api/readings/${readingId2}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: today, time_slot: 'Morning', value: 150 });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('You already have an Morning reading for this date.');
    });
  });

  describe('DELETE /api/readings/:id', () => {
    let readingId;
    beforeEach(async () => {
      const today = new Date().toISOString().split('T')[0];
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ reading_date: today, time_slot: 'Morning', value: 150 });
      readingId = res.body.id;
    });

    test('deletes a reading', async () => {
      const res = await request(app)
        .delete(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Reading deleted successfully');
      // Verify deletion
      const count = (await pool.query('SELECT COUNT(*) FROM readings WHERE id = $1', [readingId])).rows[0].count;
      expect(count).toBe(0);
    });
  });
}
)
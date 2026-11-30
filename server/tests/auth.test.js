'use strict';

const request = require('supertest');
const app = require('../index');
const pool = require('../src/config/db');
const bcrypt = require('bcryptjs');

const TEST_EMAIL = `authtest+${Date.now()}@example.com`;
const TEST_PASSWORD = 'password123';

describe('Auth API', () => {
  afterAll(async () => {
    await pool.query('DELETE FROM users WHERE email = $1', [TEST_EMAIL]);
    await pool.end();
  });

  describe('POST /api/auth/register', () => {
    test('registers a new user', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Test User',
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
      });
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.name).toBe('Test User');
      expect(res.body.email).toBe(TEST_EMAIL);
      // password hash not returned
      expect(res.body).not.toHaveProperty('password_hash');
    });

    test('rejects missing name', async () => {
      const res = await request(app).post('/api/auth/register').send({
        email: 'new@example.com',
        password: 'password123',
      });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Please enter a name.');
    });

    test('rejects missing email', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Test',
        password: 'password123',
      });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Please enter an email.');
    });

    test('rejects missing password', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Test',
        email: 'new@example.com',
      });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Please enter a password.');
    });

    test('rejects short password', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Test',
        email: 'new2@example.com',
        password: '123',
      });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Password must be at least 6 characters.');
    });

    test('rejects duplicate email', async () => {
      // First registration
      await request(app).post('/api/auth/register').send({
        name: 'Test User',
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
      });
      // Second with same email
      const res = await request(app).post('/api/auth/register').send({
        name: 'Another',
        email: TEST_EMAIL,
        password: 'different123',
      });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Email already in use.');
    });
  });

  describe('POST /api/auth/login', () => {
    test('logs in with correct credentials', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
      });
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(typeof res.body.token).toBe('string');
      // token should be a valid JWT (3 parts)
      expect(res.body.token.split('.')).toHaveLength(3);
    });

    test('rejects wrong password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: TEST_EMAIL,
        password: 'wrongpassword',
      });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Invalid email or password.');
    });

    test('rejects non-existent user', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nonexistent@example.com',
        password: 'password123',
      });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Invalid email or password.');
    });

    test('rejects missing email', async () => {
      const res = await request(app).post('/api/auth/login').send({
        password: 'password123',
      });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Invalid email or password.');
    });

    test('rejects missing password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: TEST_EMAIL,
      });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Invalid email or password.');
    });
  });

  describe('GET /api/auth/me', () => {
    test('returns user profile with valid token', async () => {
      const login = await request(app).post('/api/auth/login').send({
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
      });
      const token = login.body.token;
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.id).toBeDefined();
      expect(res.body.name).toBe('Test User');
      expect(res.body.email).toBe(TEST_EMAIL);
    });

    test('rejects missing token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.message).toBe('No token, authorization denied');
    });

    test('rejects invalid token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.token.here');
      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Token is not valid');
    });
  });
});
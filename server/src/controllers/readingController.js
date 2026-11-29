'use strict';

const pool = require('../config/db');
const { validateReading, validateReadingContext } = require('../services/validation');

/**
 * GET /api/readings
 * Returns paginated readings for the user.
 */
const getReadings = async (req, res) => {
  try {
    let { page = 1, limit = 10 } = req.query;
    page = parseInt(page, 10);
    limit = parseInt(limit, 10);

    if (isNaN(page) || page < 1) {
      return res.status(400).json({ message: 'Page number must be at least 1.' });
    }
    if (isNaN(limit) || limit < 1) {
      return res.status(400).json({ message: 'Limit number must be at least 1.' });
    }

    const offset = (page - 1) * limit;

    const countResult = await pool.query(
      'SELECT COUNT(*) FROM readings WHERE user_id = $1',
      [req.user.id]
    );
    const totalItems = parseInt(countResult.rows[0].count, 10);

    const readingsResult = await pool.query(
      `SELECT * FROM readings
       WHERE user_id = $1
       ORDER BY reading_date DESC, created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limit, offset]
    );

    res.json({
      readings: readingsResult.rows,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages: Math.ceil(totalItems / limit),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * POST /api/readings
 * Creates a new reading.
 */
const createReading = async (req, res) => {
  try {
    const { reading_date, time_slot, value } = req.body;

    // 1. Basic field validation
    const error = validateReading({ value, reading_date, time_slot });
    if (error) {
      return res.status(400).json({ message: error });
    }

    // 2. Fetch existing readings for this date to check contextual rules
    const existing = await pool.query(
      'SELECT id, time_slot FROM readings WHERE user_id = $1 AND reading_date = $2',
      [req.user.id, reading_date]
    );

    const contextError = validateReadingContext(time_slot, existing.rows);
    if (contextError) {
      return res.status(400).json({ message: contextError });
    }

    // 3. Insert
    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.user.id, reading_date, time_slot, value]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * PUT /api/readings/:id
 * Updates an existing reading.
 */
const updateReading = async (req, res) => {
  try {
    const { id } = req.params;
    const { reading_date, time_slot, value } = req.body;

    // Check ownership
    const currentResult = await pool.query(
      'SELECT * FROM readings WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );
    if (currentResult.rowCount === 0) {
      return res.status(404).json({ message: 'Reading not found' });
    }

    // Basic validation
    const error = validateReading({ value, reading_date, time_slot });
    if (error) {
      return res.status(400).json({ message: error });
    }

    // Context validation (duplicate slot / max 4)
    const existing = await pool.query(
      'SELECT id, time_slot FROM readings WHERE user_id = $1 AND reading_date = $2',
      [req.user.id, reading_date]
    );

    const contextError = validateReadingContext(time_slot, existing.rows, id);
    if (contextError) {
      return res.status(400).json({ message: contextError });
    }

    // Update
    const result = await pool.query(
      `UPDATE readings
       SET reading_date = $1, time_slot = $2, value = $3
       WHERE id = $4 AND user_id = $5
       RETURNING *`,
      [reading_date, time_slot, value, id, req.user.id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * DELETE /api/readings/:id
 * Deletes a reading.
 */
const deleteReading = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Reading not found' });
    }

    res.json({ message: 'Reading deleted successfully', id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  getReadings,
  createReading,
  updateReading,
  deleteReading
};

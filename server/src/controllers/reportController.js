'use strict';

const pool = require('../config/db');
const env = require('../config/env');

/**
 * GET /api/reports/daily
 * Daily report for a specific date.
 */
const getDailyReport = async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({ message: 'Please provide a date in YYYY-MM-DD format.' });
    }
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) {
      return res.status(400).json({ message: 'Invalid date format.' });
    }
    // Reset time to compare dates only
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const result = await pool.query(
      `SELECT
        COALESCE(CAST(AVG(value) AS DECIMAL(10,1)), 0) AS average,
        COALESCE(CAST(MAX(value) AS DECIMAL(10,1)), 0) AS highest,
        COALESCE(CAST(MIN(value) AS DECIMAL(10,1)), 0) AS lowest,
        COUNT(*) AS count,
        ARRAY_AGG(value ORDER BY value ASC) AS values
      FROM readings
      WHERE user_id = $1
        AND reading_date BETWEEN $2 AND $3
      GROUP BY user_id`,
      [req.user.id, startOfDay, endOfDay]
    );

    if (result.rowCount === 0) {
      return res.json({
        average: 0,
        highest: 0,
        lowest: 0,
        count: 0,
        values: [],
        message: 'No readings for this date.',
      });
    }

    const { average, highest, lowest, count, values } = result.rows[0];
    res.json({
      average: parseFloat(average),
      highest: parseFloat(highest),
      lowest: parseFloat(lowest),
      count: parseInt(count, 10),
      values: (values || []).map(Number),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * GET /api/reports/mtd
 * Month-to-date report from 1st of month to selected date.
 */
const getMTDReport = async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({ message: 'Please provide a date in YYYY-MM-DD format.' });
    }
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) {
      return res.status(400).json({ message: 'Invalid date format.' });
    }
    // Get first day of the same month
    const firstOfMonth = new Date(dateObj);
    firstOfMonth.setDate(1);
    firstOfMonth.setHours(0, 0, 0, 0);
    // End of selected date
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const result = await pool.query(
      `SELECT
        COALESCE(CAST(AVG(value) AS DECIMAL(10,1)), 0) AS average,
        COALESCE(CAST(MAX(value) AS DECIMAL(10,1)), 0) AS highest,
        COALESCE(CAST(MIN(value) AS DECIMAL(10,1)), 0) AS lowest,
        COUNT(*) AS count,
        ARRAY_AGG(value ORDER BY value ASC) AS values
      FROM readings
      WHERE user_id = $1
        AND reading_date BETWEEN $2 AND $3
      GROUP BY user_id`,
      [req.user.id, firstOfMonth, endOfDay]
    );

    if (result.rowCount === 0) {
      return res.json({
        average: 0,
        highest: 0,
        lowest: 0,
        count: 0,
        values: [],
        message: 'No readings for this month.',
      });
    }

    const { average, highest, lowest, count, values } = result.rows[0];
    res.json({
      average: parseFloat(average),
      highest: parseFloat(highest),
      lowest: parseFloat(lowest),
      count: parseInt(count, 10),
      values: (values || []).map(Number),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * GET /api/reports/monthly
 * Monthly report for the entire previous calendar month.
 */
const getMonthlyReport = async (req, res) => {
  try {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth() + 1; // 1-12
    // Previous month
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    // First day of previous month
    const firstOfPrevMonth = new Date(Date.UTC(prevYear, prevMonth - 1, 1));
    firstOfPrevMonth.setHours(0, 0, 0, 0);
    // Last day of previous month
    const lastOfPrevMonth = new Date(Date.UTC(prevYear, prevMonth, 0));
    lastOfPrevMonth.setHours(23, 59, 59, 999);

    const result = await pool.query(
      `SELECT
        COALESCE(CAST(AVG(value) AS DECIMAL(10,1)), 0) AS average,
        COALESCE(CAST(MAX(value) AS DECIMAL(10,1)), 0) AS highest,
        COALESCE(CAST(MIN(value) AS DECIMAL(10,1)), 0) AS lowest,
        COUNT(*) AS count,
        ARRAY_AGG(value ORDER BY value ASC) AS values
      FROM readings
      WHERE user_id = $1
        AND reading_date BETWEEN $2 AND $3
      GROUP BY user_id`,
      [req.user.id, firstOfPrevMonth, lastOfPrevMonth]
    );

    if (result.rowCount === 0) {
      return res.json({
        average: 0,
        highest: 0,
        lowest: 0,
        count: 0,
        values: [],
        message: 'No readings for previous month.',
      });
    }

    const { average, highest, lowest, count, values } = result.rows[0];
    res.json({
      average: parseFloat(average),
      highest: parseFloat(highest),
      lowest: parseFloat(lowest),
      count: parseInt(count, 10),
      values: (values || []).map(Number),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  getDailyReport,
  getMTDReport,
  getMonthlyReport,
};
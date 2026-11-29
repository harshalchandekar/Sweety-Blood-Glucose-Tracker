'use strict';

const { Router } = require('express');
const {
  getReadings,
  createReading,
  updateReading,
  deleteReading
} = require('../controllers/readingController');
const auth = require('../middleware/auth');

const router = Router();

// All reading routes require authentication
router.use(auth);

router.get('/', getReadings);
router.post('/', createReading);
router.put('/:id', updateReading);
router.delete('/:id', deleteReading);

module.exports = router;

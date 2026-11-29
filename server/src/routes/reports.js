'use strict';

const { Router } = require('express');
const {
  getDailyReport,
  getMTDReport,
  getMonthlyReport
} = require('../controllers/reportController');
const auth = require('../middleware/auth');

const router = Router();

router.use(auth);

router.get('/daily', getDailyReport);
router.get('/mtd', getMTDReport);
router.get('/monthly', getMonthlyReport);

module.exports = router;
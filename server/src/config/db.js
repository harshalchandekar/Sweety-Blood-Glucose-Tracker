'use strict';

const { Pool, types } = require('pg');
const env = require('./env');

// Return DATE columns (OID 1082) as plain 'YYYY-MM-DD' strings.
// Otherwise pg parses them to a JS Date at local midnight, which JSON-serializes
// as the previous day in UTC for non-UTC timezones (e.g. IST +05:30).
types.setTypeParser(1082, (val) => val);

const pool = new Pool({
  connectionString: env.databaseUrl,
});

module.exports = pool;

const NodeCache = require('node-cache');

/**
 * Shared in-memory cache instance with a 60-second default TTL.
 * Used by GET /api/v1/doctors and invalidated on PATCH /api/v1/doctors/:id.
 */
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

const DOCTORS_CACHE_KEY = 'doctors:all';

module.exports = { cache, DOCTORS_CACHE_KEY };

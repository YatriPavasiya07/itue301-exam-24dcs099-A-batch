const express = require('express');
const Doctor = require('../models/Doctor');
const cache = require('../cache');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();
const CACHE_KEY = 'doctors:all';

// GET /api/v1/doctors  (public, cached 60s)
router.get('/', async (req, res, next) => {
  try {
    const cached = cache.get(CACHE_KEY);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json(cached);
    }
    const doctors = await Doctor.find();
    const body = { success: true, doctors };
    cache.set(CACHE_KEY, body);
    res.set('X-Cache', 'MISS');
    res.status(200).json(body);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/doctors/:id  (doctor only, toggles isAvailable)
router.patch('/:id', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }
    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();
    cache.del(CACHE_KEY);
    res.status(200).json({ success: true, doctor });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
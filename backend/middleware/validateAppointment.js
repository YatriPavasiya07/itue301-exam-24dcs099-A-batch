const mongoose = require('mongoose');
const { SLOTS } = require('../models/Appointment');

module.exports = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'Invalid doctorId' });
  }

  const d = new Date(date);
  if (!date || isNaN(d.getTime())) {
    return res.status(400).json({ success: false, message: 'Invalid date' });
  }
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (d < today) {
    return res.status(400).json({ success: false, message: 'Date cannot be in the past' });
  }

  if (!SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${SLOTS.join(', ')}`,
    });
  }

  if (visitType && !['in-person', 'video'].includes(visitType)) {
    return res.status(400).json({ success: false, message: 'visitType must be in-person or video' });
  }

  next();
};
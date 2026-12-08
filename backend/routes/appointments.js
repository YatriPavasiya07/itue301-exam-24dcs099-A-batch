const express = require('express');
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

const FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

// POST /api/v1/appointments  (patient)
router.post('/', authGuard, authorize('patient'), validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, timeSlot } = req.body;
    const visitType = req.body.visitType || 'in-person';

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({ success: false, message: 'Doctor not found or not available' });
    }

    const date = new Date(req.body.date);
    date.setUTCHours(0, 0, 0, 0);

    const clash = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });
    if (clash) {
      return res.status(409).json({ success: false, message: 'This slot is already booked for the doctor' });
    }

    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointmentNo = 'MS' + Date.now() + Math.floor(100 + Math.random() * 900);

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee,
    });

    res.status(201).json({ success: true, appointment });

    appointmentEvents.emit('appointment-booked', {
      appointmentNo,
      doctorName: doctor.name,
      date: date.toISOString().slice(0, 10),
      timeSlot,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/appointments/my  (patient)
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1 })
      .populate('doctorId', 'name specialization');
    res.status(200).json({ success: true, appointments });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/cancel  (owner only)
router.patch('/:id/cancel', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid appointment id' });
    }
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }
    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can cancel only your own appointment' });
    }
    if (appointment.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled' });
    }
    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    res.status(200).json({ success: true, appointment });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/status  (doctor, forward only)
router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid appointment id' });
    }
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }
    const current = FLOW.indexOf(appointment.status);
    const next_ = FLOW.indexOf(req.body.status);
    if (current === -1) {
      return res.status(400).json({ success: false, message: `Cannot change a ${appointment.status} appointment` });
    }
    if (next_ !== current + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid move. Next allowed status is: ${FLOW[current + 1] || 'none (already completed)'}`,
      });
    }
    appointment.status = req.body.status;
    await appointment.save();
    res.status(200).json({ success: true, appointment });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
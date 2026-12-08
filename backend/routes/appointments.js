const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

const STATUS_ORDER = ['booked', 'checked-in', 'in-consultation', 'completed'];

function normalizeUTCDate(dateInput) {
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function generateAppointmentNo() {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
}

// POST /api/v1/appointments (Patient)
router.post('/', authGuard, authorize('patient'), validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Doctor does not exist or is currently unavailable.',
      });
    }

    const bookingDate = normalizeUTCDate(date);

    const existingClash = await Appointment.findOne({
      doctorId,
      date: bookingDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingClash) {
      return res.status(409).json({
        success: false,
        message: 'This doctor already has an appointment booked for the selected date and time slot.',
      });
    }

    // Server-side fee calculation: 80% for video (rounded to nearest rupee), 100% for in-person
    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patientId: req.user.id,
      doctorId,
      date: bookingDate,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: bookingDate.toISOString().split('T')[0],
      timeSlot,
    });

    res.status(201).json({ success: true, appointment });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/appointments/my (Patient)
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1 })
      .populate('doctorId', 'name specialization')
      .lean();

    res.status(200).json({ success: true, appointments });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/appointments/doctor (Doctor - get logged-in doctor's profile & appointments)
router.get('/doctor', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id }).lean();
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found for this account.',
      });
    }

    const appointments = await Appointment.find({ doctorId: doctor._id })
      .sort({ date: 1, timeSlot: 1 })
      .populate('patientId', 'name email phone')
      .lean();

    res.status(200).json({ success: true, doctor, appointments });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/cancel (Owner only)
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id).populate(
      'doctorId',
      'name specialization'
    );
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only appointments with status "booked" can be cancelled.',
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    res.status(200).json({ success: true, appointment });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/status (Doctor only - forward-only)
router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }

    const currentIdx = STATUS_ORDER.indexOf(appointment.status);
    const nextIdx = STATUS_ORDER.indexOf(status);

    if (currentIdx === -1 || nextIdx === -1 || nextIdx !== currentIdx + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${appointment.status}" to "${status}".`,
      });
    }

    appointment.status = status;
    await appointment.save();

    res.status(200).json({ success: true, appointment });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

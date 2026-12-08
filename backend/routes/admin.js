const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const cache = require('../utils/cache');

const router = express.Router();
const DOCTORS_CACHE_KEY = 'doctors:all';

router.use(authGuard, authorize('admin'));

// GET /api/v1/admin/overview
router.get('/overview', async (req, res, next) => {
  try {
    const [doctors, appointments, totalPatients] = await Promise.all([
      Doctor.find().sort({ name: 1 }).lean(),
      Appointment.find()
        .sort({ date: -1, timeSlot: 1 })
        .populate('patientId', 'name email phone')
        .populate('doctorId', 'name specialization')
        .lean(),
      User.countDocuments({ role: 'patient' }),
    ]);

    const totalRevenue = appointments
      .filter((a) => a.status !== 'cancelled')
      .reduce((sum, a) => sum + (a.fee || 0), 0);

    res.status(200).json({
      success: true,
      stats: {
        totalPatients,
        totalDoctors: doctors.length,
        totalAppointments: appointments.length,
        totalRevenue,
      },
      doctors,
      appointments,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/admin/doctors
router.post('/doctors', async (req, res, next) => {
  try {
    const { name, email, phone, password, specialization, consultationFee } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password is required and must be at least 6 characters.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const docUser = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: 'doctor',
    });

    const doctor = await Doctor.create({
      name,
      specialization,
      consultationFee: Number(consultationFee),
      isAvailable: true,
      userId: docUser._id,
    });

    cache.del(DOCTORS_CACHE_KEY);

    res.status(201).json({ success: true, doctor });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/admin/doctors/:id/toggle
router.patch('/doctors/:id/toggle', async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found.' });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();
    cache.del(DOCTORS_CACHE_KEY);

    res.status(200).json({ success: true, doctor });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

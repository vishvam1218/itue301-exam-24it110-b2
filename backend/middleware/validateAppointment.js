const mongoose = require('mongoose');
const { ALLOWED_TIME_SLOTS } = require('../models/Appointment');

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'Invalid or missing doctorId.' });
  }

  if (!date) {
    return res.status(400).json({ success: false, message: 'Date is required.' });
  }

  const parsedDate = new Date(date);
  if (isNaN(parsedDate.getTime())) {
    return res.status(400).json({ success: false, message: 'Invalid date format.' });
  }

  // Compare at UTC midnight so today is allowed, past days are rejected
  const bookingDay = new Date(Date.UTC(parsedDate.getUTCFullYear(), parsedDate.getUTCMonth(), parsedDate.getUTCDate()));
  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  if (bookingDay < todayUTC) {
    return res.status(400).json({ success: false, message: 'Appointment date cannot be in the past.' });
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `Invalid timeSlot. Allowed slots: ${ALLOWED_TIME_SLOTS.join(', ')}`,
    });
  }

  if (visitType !== undefined && !['in-person', 'video'].includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: "Invalid visitType. Allowed values: 'in-person', 'video'.",
    });
  }

  next();
};

module.exports = validateAppointment;

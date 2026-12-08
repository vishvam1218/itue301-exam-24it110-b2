require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Doctor = require('./models/Doctor');
const User = require('./models/User');
const Appointment = require('./models/Appointment');

const SEED_DOCTORS = [
  {
    name: 'Dr. Aarti Patel',
    email: 'aarti@medislot.com',
    phone: '9876543210',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Mehta',
    email: 'rohan@medislot.com',
    phone: '9876543211',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Neha Desai',
    email: 'neha@medislot.com',
    phone: '9876543212',
    specialization: 'Orthopedics',
    consultationFee: 700,
    isAvailable: false,
  },
  {
    name: 'Dr. Vikram Shah',
    email: 'vikram@medislot.com',
    phone: '9876543213',
    specialization: 'General Medicine',
    consultationFee: 400,
    isAvailable: true,
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding');

  const hashedPassword = await bcrypt.hash('Doctor@123', 10);

  // Ensure a default patient exists for sample appointments
  let patient = await User.findOne({ email: 'patient1@test.com' });
  if (!patient) {
    const patientHash = await bcrypt.hash('Password123', 10);
    patient = await User.create({
      name: 'Test Patient',
      email: 'patient1@test.com',
      password: patientHash,
      phone: '9876500001',
      role: 'patient',
    });
  }

  // Ensure a default admin exists
  let admin = await User.findOne({ email: 'admin@medislot.com' });
  if (!admin) {
    const adminHash = await bcrypt.hash('Admin@123', 10);
    admin = await User.create({
      name: 'Clinic Admin',
      email: 'admin@medislot.com',
      password: adminHash,
      phone: '9876500000',
      role: 'admin',
    });
  }

  await Doctor.deleteMany({});
  await User.deleteMany({ role: 'doctor' });

  const createdDoctors = [];
  for (const doc of SEED_DOCTORS) {
    const docUser = await User.create({
      name: doc.name,
      email: doc.email,
      password: hashedPassword,
      phone: doc.phone,
      role: 'doctor',
    });

    const createdDoc = await Doctor.create({
      name: doc.name,
      specialization: doc.specialization,
      consultationFee: doc.consultationFee,
      isAvailable: doc.isAvailable,
      userId: docUser._id,
    });
    createdDoctors.push(createdDoc);
  }

  // Ensure every doctor has sample appointments in their records
  await Appointment.deleteMany({});
  const sampleDate = new Date(Date.UTC(2026, 11, 20)); // 2026-12-20
  const sampleAppointments = [
    {
      appointmentNo: 'MS1796700001',
      patientId: patient._id,
      doctorId: createdDoctors[0]._id,
      date: sampleDate,
      timeSlot: '09:30',
      visitType: 'video',
      fee: Math.round(createdDoctors[0].consultationFee * 0.8),
      status: 'booked',
    },
    {
      appointmentNo: 'MS1796700002',
      patientId: patient._id,
      doctorId: createdDoctors[0]._id,
      date: sampleDate,
      timeSlot: '10:30',
      visitType: 'in-person',
      fee: createdDoctors[0].consultationFee,
      status: 'checked-in',
    },
    {
      appointmentNo: 'MS1796700003',
      patientId: patient._id,
      doctorId: createdDoctors[1]._id,
      date: sampleDate,
      timeSlot: '11:00',
      visitType: 'video',
      fee: Math.round(createdDoctors[1].consultationFee * 0.8),
      status: 'booked',
    },
    {
      appointmentNo: 'MS1796700004',
      patientId: patient._id,
      doctorId: createdDoctors[2]._id,
      date: sampleDate,
      timeSlot: '11:30',
      visitType: 'in-person',
      fee: createdDoctors[2].consultationFee,
      status: 'in-consultation',
    },
    {
      appointmentNo: 'MS1796700005',
      patientId: patient._id,
      doctorId: createdDoctors[3]._id,
      date: sampleDate,
      timeSlot: '12:00',
      visitType: 'in-person',
      fee: createdDoctors[3].consultationFee,
      status: 'booked',
    },
  ];
  await Appointment.insertMany(sampleAppointments);

  console.log('Seeded 4 doctors with individual logins (password: Doctor@123):');
  SEED_DOCTORS.forEach((d) => console.log(`  - ${d.email} (${d.name})`));
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

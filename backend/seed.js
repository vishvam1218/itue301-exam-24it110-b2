require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding');

  await Doctor.deleteMany({});
  const doctors = await Doctor.insertMany([
    {
      name: 'Dr. Aarti Patel',
      specialization: 'Cardiology',
      consultationFee: 800,
      isAvailable: true,
    },
    {
      name: 'Dr. Rohan Mehta',
      specialization: 'Dermatology',
      consultationFee: 500,
      isAvailable: true,
    },
    {
      name: 'Dr. Neha Desai',
      specialization: 'Orthopedics',
      consultationFee: 700,
      isAvailable: false,
    },
    {
      name: 'Dr. Vikram Shah',
      specialization: 'General Medicine',
      consultationFee: 400,
      isAvailable: true,
    },
  ]);

  // Seed a doctor login account (role: 'doctor' set directly in MongoDB)
  const existingDocUser = await User.findOne({ email: 'doctor@medislot.com' });
  if (!existingDocUser) {
    const hashedPassword = await bcrypt.hash('Doctor@123', 10);
    await User.create({
      name: 'Dr. Aarti Patel',
      email: 'doctor@medislot.com',
      password: hashedPassword,
      phone: '9876543210',
      role: 'doctor',
    });
  }

  console.log(`Seeded ${doctors.length} doctors and doctor account (doctor@medislot.com / Doctor@123).`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

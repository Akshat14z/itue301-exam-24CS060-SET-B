require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Ananya Mehta',
    specialization: 'General Medicine',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Patel',
    specialization: 'Cardiology',
    consultationFee: 1200,
    isAvailable: true,
  },
  {
    name: 'Dr. Kavita Nair',
    specialization: 'Dermatology',
    consultationFee: 750,
    isAvailable: false,
  },
  {
    name: 'Dr. Vikram Joshi',
    specialization: 'Orthopedics',
    consultationFee: 900,
    isAvailable: true,
  },
];

async function seedDatabase() {
  try {
    await connectDB();

    for (const docData of SEED_DOCTORS) {
      await Doctor.findOneAndUpdate(
        { name: docData.name },
        { $set: docData },
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log(`[SEED] Upserted ${SEED_DOCTORS.length} doctors (including unavailable doctor).`);

    // Create or update doctor login account directly in DB (register endpoint forces patient role)
    const doctorEmail = 'doctor@medislot.com';
    const doctorPasswordHash = await bcrypt.hash('12345678', 10);
    await User.findOneAndUpdate(
      { email: doctorEmail },
      {
        $set: {
          name: 'Dr. Ananya Mehta',
          email: doctorEmail,
          password: doctorPasswordHash,
          phone: '9876543210',
          role: 'doctor',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );
    console.log('[SEED] Upserted doctor account: doctor@medislot.com / 12345678');

    // Create or update sample patient account for quick testing
    const patientEmail = 'patient@medislot.com';
    const patientPasswordHash = await bcrypt.hash('12345678', 10);
    await User.findOneAndUpdate(
      { email: patientEmail },
      {
        $set: {
          name: 'Aarav Shah',
          email: patientEmail,
          password: patientPasswordHash,
          phone: '9123456789',
          role: 'patient',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );
    console.log('[SEED] Upserted patient account: patient@medislot.com / 12345678');

    await mongoose.connection.close();
    console.log('[SEED] Done.');
    process.exit(0);
  } catch (err) {
    console.error('[SEED] Error:', err.message);
    process.exit(1);
  }
}

seedDatabase();

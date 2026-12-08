require('dotenv').config();
const mongoose = require('mongoose');
const Doctor = require('./models/Doctor');

const doctors = [
  { name: 'Dr. Anil Mehta', specialization: 'Cardiology', consultationFee: 500, isAvailable: true },
  { name: 'Dr. Riya Shah', specialization: 'Dermatology', consultationFee: 400, isAvailable: true },
  { name: 'Dr. Kunal Patel', specialization: 'Orthopedics', consultationFee: 700, isAvailable: false },
];

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await Doctor.deleteMany({});
    await Doctor.insertMany(doctors);
    console.log('Seeded doctors');
  } catch (err) {
    console.error(err.message);
  } finally {
    await mongoose.disconnect();
  }
})();
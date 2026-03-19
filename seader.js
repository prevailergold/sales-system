import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/userModel';

dotenv.config();
mongoose.connect(process.env.MONGO_URI);

async function createSuperAdmin() {
  const existing = await User.findOne({ role: 'superadmin' });
  if (existing) {
    console.log('Superadmin already exists.');
    process.exit();
  }

  const superadmin = await User.create({
    name: 'System Superadmin',
    email: 'prevailergold2003@gmail.com',
    password: 'Emmanuel1$',
    role: 'superadmin',
  });

  console.log('✅ Superadmin created:', superadmin.email);
  process.exit();
}

createSuperAdmin();

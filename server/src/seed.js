// Local demo data only. Replaces today's queue.
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Counter, Token } from './models.js';
import { clinicDate } from './logic.js';

if (process.env.NODE_ENV === 'production') throw new Error('Do not seed production.');
await mongoose.connect(process.env.MONGO_URI);
await Token.init();
const date = clinicDate();
await Token.deleteMany({ date });
await User.updateOne(
  { email: 'reception@example.com' },
  { passwordHash: await bcrypt.hash('demo1234', 10) },
  { upsert: true }
);
const names = ['Asha', 'Ravi', 'Meera', 'John', 'Fatima', 'Kiran', 'Divya', 'Sanjay'];
const statuses = ['done', 'done', 'done', 'in_consultation', 'waiting', 'waiting', 'skipped', 'waiting'];
const ago = minutes => new Date(Date.now() - minutes * 60000);
await Token.create(names.map((patientName, i) => ({
  date, patientName, number: i + 1, phone: '0000000000', status: statuses[i], queuedAt: ago(60 - i),
  calledAt: ['done', 'in_consultation'].includes(statuses[i]) ? ago(40 - i * 10) : undefined,
  completedAt: statuses[i] === 'done' ? ago(32 - i * 10) : undefined
})));
await Counter.updateOne({ _id: date }, { lastNumber: names.length }, { upsert: true });
console.log('Seeded. Login: reception@example.com / demo1234');
await mongoose.disconnect();

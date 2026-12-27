import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const User = model('User', new Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true }
}));

export const Counter = model('Counter', new Schema({
  _id: String, // clinic date, e.g. 2026-12-25
  lastNumber: { type: Number, default: 0 }
}));

const tokenSchema = new Schema({
  date: { type: String, required: true },
  number: { type: Number, required: true },
  patientName: { type: String, required: true, trim: true, maxlength: 60 },
  phone: { type: String, required: true },
  status: { type: String, enum: ['waiting', 'in_consultation', 'done', 'skipped'], default: 'waiting' },
  source: { type: String, enum: ['reception', 'online'], default: 'reception' },
  queuedAt: { type: Date, default: Date.now },
  calledAt: Date,
  completedAt: Date
});
tokenSchema.index({ date: 1, number: 1 }, { unique: true });
// The database itself allows only one consultation per day at a time.
tokenSchema.index({ date: 1, status: 1 }, { unique: true, partialFilterExpression: { status: 'in_consultation' } });

// One online token per phone number per day.
tokenSchema.index({ date: 1, phone: 1 }, { unique: true, partialFilterExpression: { source: 'online' } });

export const Token = model('Token', tokenSchema);

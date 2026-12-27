import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Counter, Token } from './models.js';
import { clinicDate, averageMinutes, validatePatient } from './logic.js';
import { rateLimit } from 'express-rate-limit';

export const app = express();
app.use(express.json({ limit: '10kb' }));

const fail = (res, status, message) => res.status(status).json({ message });

function auth(req, res, next) {
  try {
    jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch {
    fail(res, 401, 'Please log in again.');
  }
}

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') return fail(res, 400, 'Email and password are required.');
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return fail(res, 401, 'Wrong email or password.');
  res.json({ token: jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '8h' }) });
});

// Public: token numbers only, never names or phone numbers.
app.get('/api/queue/public', async (req, res) => {
  const date = clinicDate();
  const [current, waiting, recent] = await Promise.all([
    Token.findOne({ date, status: 'in_consultation' }),
    Token.find({ date, status: 'waiting' }).sort({ queuedAt: 1 }),
    Token.find({ date, status: 'done' }).sort({ completedAt: -1 }).limit(10)
  ]);
  const average = averageMinutes(recent);
  const offset = current ? 1 : 0;
  res.json({
    date,
    current: current?.number ?? null,
    waiting: waiting.map((t, i) => ({ number: t.number, waitMinutes: Math.round((i + offset) * average) }))
  });
});

app.get('/api/tokens', auth, async (req, res) => {
  res.json(await Token.find({ date: clinicDate() }).sort({ queuedAt: 1 }));
});

async function issueToken({ patientName, phone }, source) {
  const date = clinicDate();
  const counter = await Counter.findByIdAndUpdate(date, { $inc: { lastNumber: 1 } }, { new: true, upsert: true });
  return Token.create({ date, number: counter.lastNumber, patientName, phone, source });
}

app.post('/api/tokens', auth, async (req, res) => {
  const error = validatePatient(req.body);
  if (error) return fail(res, 400, error);
  res.status(201).json(await issueToken(req.body, 'reception'));
});
const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: { message: 'Too many booking requests. Please try again later.' }
});
// Public booking: returns only the new token number.
app.post('/api/queue/book', bookingLimiter, async (req, res) => {
  const error = validatePatient(req.body);
  if (error) return fail(res, 400, error);
  const { phone } = req.body;
  if (await Token.exists({ date: clinicDate(), phone, source: 'online' }))
    return fail(res, 409, 'This phone number already booked a token today. Please ask at reception.');
  const token = await issueToken(req.body, 'online');
  res.status(201).json({ number: token.number, date: token.date });
});

app.post('/api/queue/next', auth, async (req, res) => {
  const date = clinicDate();
  if (await Token.exists({ date, status: 'in_consultation' }))
    return fail(res, 409, 'Finish or skip the current patient first.');
  const next = await Token.findOneAndUpdate(
    { date, status: 'waiting' },
    { status: 'in_consultation', calledAt: new Date() },
    { sort: { queuedAt: 1 }, new: true }
  );
  if (!next) return fail(res, 404, 'No one is waiting.');
  res.json(next);
});

// target status: which statuses it can come from
const allowedFrom = { done: ['in_consultation'], skipped: ['in_consultation', 'waiting'], waiting: ['skipped'] };

app.patch('/api/tokens/:id/status', auth, async (req, res) => {
  const status = req.body?.status;
  if (!Object.hasOwn(allowedFrom, status)) return fail(res, 400, 'Invalid status.');
  const change = { status };
  if (status === 'done') change.completedAt = new Date();
  if (status === 'waiting') change.queuedAt = new Date(); // rejoin at the back
  const token = await Token.findOneAndUpdate(
    { _id: req.params.id, date: clinicDate(), status: { $in: allowedFrom[status] } },
    change,
    { new: true }
  );
  if (!token) return fail(res, 409, 'That change is no longer possible. Refresh the queue.');
  res.json(token);
});

app.use((req, res) => fail(res, 404, 'Not found.'));
app.use((err, req, res, next) => {
  if (err.code === 11000) return fail(res, 409, 'The queue just changed. Try again.');
  if (err.name === 'CastError') return fail(res, 400, 'Invalid ID.');
  if (err.status && err.status < 500) return fail(res, err.status, 'Invalid request.');
  console.error(err);
  fail(res, 500, 'Something went wrong on the server.');
});

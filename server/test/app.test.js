import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { Token } from '../src/models.js';
import { averageMinutes, validatePatient, clinicDate } from '../src/logic.js';

let mongo, header;
before(async () => {
  process.env.JWT_SECRET = 'test-secret';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Token.init();
  header = { Authorization: `Bearer ${jwt.sign({ sub: 'x' }, 'test-secret')}` };
});
after(async () => { await mongoose.disconnect(); await mongo.stop(); });

test('helpers', () => {
  assert.equal(averageMinutes([]), 10);
  assert.equal(averageMinutes([{ calledAt: 0, completedAt: 6 * 60000 }]), 6);
  assert.ok(validatePatient({ patientName: 'A', phone: '123' }));
  assert.equal(clinicDate(new Date('2026-12-31T20:00:00Z'), 'Asia/Kolkata'), '2027-01-01');
});

test('staff routes need a login', async () => {
  await request(app).get('/api/tokens').expect(401);
});

test('queue workflow', async () => {
  const add = name => request(app).post('/api/tokens').set(header).send({ patientName: name, phone: '0000000000' }).expect(201);
  const added = await Promise.all([add('Asha'), add('Ravi')]);
  assert.deepEqual(added.map(r => r.body.number).sort(), [1, 2]);

  const calls = await Promise.all([1, 2].map(() => request(app).post('/api/queue/next').set(header)));
  assert.deepEqual(calls.map(r => r.status).sort(), [200, 409]);

  const id = calls.find(r => r.status === 200).body._id;
  const set = status => request(app).patch(`/api/tokens/${id}/status`).set(header).send({ status });
  await set('skipped').expect(200);
  await set('done').expect(409);
  await set('waiting').expect(200);

  const { body } = await request(app).get('/api/queue/public').expect(200);
  assert.equal(body.waiting.at(-1).number, calls.find(r => r.status === 200).body.number);
  assert.ok(!JSON.stringify(body).includes('Asha'));
});

test('online booking', async () => {
  const book = () => request(app).post('/api/queue/book').send({ patientName: 'Meera', phone: '1111111111' });
  const first = await book().expect(201);
  assert.deepEqual(Object.keys(first.body).sort(), ['date', 'number']);
  await book().expect(409);
});

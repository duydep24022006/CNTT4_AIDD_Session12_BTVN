import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => {
  app = await startTestServer({APP_NOW: '2026-12-20T09:00'});
});
after(async () => {
  await app.stop();
});

test('từ chối hủy lịch đã bắt đầu trong quá khứ (409 ALREADY_STARTED) và giữ trạng thái booked', async () => {
  const create = await app.book({date: '2026-12-19', startTime: '09:00', endTime: '10:00', title: 'Lịch quá khứ'});
  assert.equal(create.status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Lịch quá khứ');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);
  assert.equal(response.body.code, 'ALREADY_STARTED');
  assert.ok(typeof response.body.error === 'string' && response.body.error.length > 0);

  const reloaded = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(reloaded.status, 'booked');
});

test('từ chối hủy lịch ngay tại phút bắt đầu (409 ALREADY_STARTED)', async () => {
  const create = await app.book({date: '2026-12-20', startTime: '09:00', endTime: '10:00', title: 'Lịch đúng giờ'});
  assert.equal(create.status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Lịch đúng giờ');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);
  assert.equal(response.body.code, 'ALREADY_STARTED');

  const reloaded = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(reloaded.status, 'booked');
});

test('từ chối hủy lịch đã hủy trước đó (409 ALREADY_CANCELLED)', async () => {
  const create = await app.book({date: '2026-12-25', startTime: '09:00', endTime: '10:00', title: 'Lịch hủy hai lần'});
  assert.equal(create.status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Lịch hủy hai lần');

  const first = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(first.status, 200);

  const second = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(second.status, 409);
  assert.equal(second.body.code, 'ALREADY_CANCELLED');
  assert.ok(typeof second.body.error === 'string' && second.body.error.length > 0);

  const reloaded = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(reloaded.status, 'cancelled');
});

test('cho phép hủy lịch chưa bắt đầu (trước 1 phút) và mở lại khung giờ', async () => {
  const create = await app.book({roomId: 2, date: '2026-12-20', startTime: '09:01', endTime: '10:00', title: 'Lịch sắp tới'});
  assert.equal(create.status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Lịch sắp tới');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 200);

  const reloaded = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(reloaded.status, 'cancelled');

  const roomsRes = await app.api('/api/rooms?date=2026-12-20');
  const room2 = roomsRes.body.find((room) => room.id === 2);
  assert.deepEqual(room2.bookedSlots, []);
});

test('giữ nguyên dữ liệu bản 0.1 và từ chối hủy lịch v0.1 đã bắt đầu', async () => {
  const bookings = await app.listBookings();
  const seed = bookings.find((item) => item.title === 'Họp nhóm tuần' && item.date === '2026-12-14');
  assert.ok(seed, 'Dữ liệu mẫu bản 0.1 phải còn tồn tại');
  assert.equal(seed.status, 'booked');

  const response = await app.api(`/api/bookings/${seed.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(response.status, 409);
  assert.equal(response.body.code, 'ALREADY_STARTED');

  const reloaded = (await app.listBookings()).find((item) => item.id === seed.id);
  assert.equal(reloaded.status, 'booked');
});

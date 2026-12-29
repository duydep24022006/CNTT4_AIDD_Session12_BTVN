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

test('từ chối hủy chuỗi (following) khi buổi đầu đã bắt đầu và giữ nguyên các buổi còn lại', async () => {
  const create = await app.book({
    roomId: 1,
    date: '2026-12-16',
    startTime: '10:00',
    endTime: '11:00',
    title: 'Chuỗi có buổi đã bắt đầu',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(create.status, 201);

  const series = (await app.listBookings()).filter((item) => item.title === 'Chuỗi có buổi đã bắt đầu');
  assert.equal(series.length, 3);

  const response = await app.api(`/api/bookings/${series[0].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 409);
  assert.equal(response.body.code, 'ALREADY_STARTED');

  const reloaded = (await app.listBookings()).filter((item) => item.title === 'Chuỗi có buổi đã bắt đầu');
  assert.deepEqual(
    reloaded.map((item) => item.status),
    ['booked', 'booked', 'booked'],
  );
});

test('từ chối hủy chuỗi (following) khi buổi được chọn đã hủy trước đó và giữ nguyên buổi sau', async () => {
  const create = await app.book({
    roomId: 2,
    date: '2027-01-05',
    startTime: '10:00',
    endTime: '11:00',
    title: 'Chuỗi đã hủy buổi 1',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(create.status, 201);

  const series = (await app.listBookings()).filter((item) => item.title === 'Chuỗi đã hủy buổi 1');
  assert.equal((await app.api(`/api/bookings/${series[0].id}/cancel`, 'PATCH', {scope: 'single'})).status, 200);

  const secondAttempt = await app.api(`/api/bookings/${series[0].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(secondAttempt.status, 409);
  assert.equal(secondAttempt.body.code, 'ALREADY_CANCELLED');

  const reloaded = (await app.listBookings()).filter((item) => item.title === 'Chuỗi đã hủy buổi 1');
  assert.deepEqual(
    reloaded.map((item) => item.status),
    ['cancelled', 'booked', 'booked'],
  );
});

test('cho phép hủy các buổi còn lại (following) từ buổi tương lai đang đặt, giữ nguyên buổi trước', async () => {
  const create = await app.book({
    roomId: 3,
    date: '2027-02-02',
    startTime: '14:00',
    endTime: '15:00',
    title: 'Chuỗi hủy từ tuần 2',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(create.status, 201);

  const series = (await app.listBookings()).filter((item) => item.title === 'Chuỗi hủy từ tuần 2');
  const response = await app.api(`/api/bookings/${series[1].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.cancelledIds, [series[1].id, series[2].id]);

  const reloaded = (await app.listBookings()).filter((item) => item.title === 'Chuỗi hủy từ tuần 2');
  assert.deepEqual(
    reloaded.map((item) => item.status),
    ['booked', 'cancelled', 'cancelled'],
  );
});

test('từ chối scope hủy không hợp lệ (400 INVALID_SCOPE) và không hủy lịch', async () => {
  const create = await app.book({
    roomId: 1,
    date: '2027-03-01',
    startTime: '09:00',
    endTime: '10:00',
    title: 'Lịch thử scope sai',
  });
  assert.equal(create.status, 201);
  const target = (await app.listBookings()).find((item) => item.title === 'Lịch thử scope sai');

  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'all'});
  assert.equal(response.status, 400);
  assert.equal(response.body.code, 'INVALID_SCOPE');

  const reloaded = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(reloaded.status, 'booked');
});

test('resolveCancelOutcome: xử lý lỗi 409 ALREADY_STARTED (đóng modal, hiện lỗi, không đổi danh sách)', async () => {
  const mod = await import('../src/cancel-feedback.js').catch(() => null);
  assert.ok(mod && typeof mod.resolveCancelOutcome === 'function', 'Thiếu hàm resolveCancelOutcome trong src/cancel-feedback.js');

  const outcome = mod.resolveCancelOutcome(
    false,
    {code: 'ALREADY_STARTED', error: 'Không thể hủy lịch đã bắt đầu'},
    10,
  );
  assert.deepEqual(outcome, {
    ok: false,
    message: 'Không thể hủy lịch đã bắt đầu',
    shouldCloseModal: true,
    shouldReload: false,
    cancelledIds: [],
  });
});

test('resolveCancelOutcome: xử lý lỗi 409 ALREADY_CANCELLED (đóng modal, báo lỗi và đồng bộ lại danh sách)', async () => {
  const mod = await import('../src/cancel-feedback.js').catch(() => null);
  assert.ok(mod && typeof mod.resolveCancelOutcome === 'function', 'Thiếu hàm resolveCancelOutcome trong src/cancel-feedback.js');

  const outcome = mod.resolveCancelOutcome(
    false,
    {code: 'ALREADY_CANCELLED', error: 'Không thể hủy lịch đã hủy trước đó'},
    11,
  );
  assert.deepEqual(outcome, {
    ok: false,
    message: 'Không thể hủy lịch đã hủy trước đó',
    shouldCloseModal: true,
    shouldReload: true,
    cancelledIds: [],
  });
});

test('resolveCancelOutcome và applyCancellationToList: xử lý hủy thành công (đóng modal, cập nhật đúng thẻ)', async () => {
  const mod = await import('../src/cancel-feedback.js').catch(() => null);
  assert.ok(
    mod && typeof mod.resolveCancelOutcome === 'function' && typeof mod.applyCancellationToList === 'function',
    'Thiếu hàm xử lý phản hồi hủy trong src/cancel-feedback.js',
  );

  const outcome = mod.resolveCancelOutcome(true, {ok: true, cancelledIds: [2, 3]}, 2);
  assert.deepEqual(outcome, {
    ok: true,
    message: 'Đã hủy 2 buổi lịch thành công.',
    shouldCloseModal: true,
    shouldReload: false,
    cancelledIds: [2, 3],
  });

  const updated = mod.applyCancellationToList(
    [
      {id: 1, status: 'booked'},
      {id: 2, status: 'booked'},
      {id: 3, status: 'booked'},
    ],
    outcome.cancelledIds,
  );
  assert.deepEqual(updated, [
    {id: 1, status: 'booked'},
    {id: 2, status: 'cancelled'},
    {id: 3, status: 'cancelled'},
  ]);
});

const VIETNAM_TIMEZONE = 'Asia/Ho_Chi_Minh';

export function getCurrentVietnamTimeIso(nowEnv = process.env.APP_NOW) {
  if (typeof nowEnv === 'string' && nowEnv.trim().length > 0) {
    const normalized = nowEnv.trim().replace(' ', 'T');
    return normalized.slice(0, 16);
  }

  const formatter = new Intl.DateTimeFormat('sv-SE', {
    timeZone: VIETNAM_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return formatter.format(new Date()).replace(' ', 'T').slice(0, 16);
}

export function validateCancellation(booking, nowIso = getCurrentVietnamTimeIso()) {
  if (booking.status === 'cancelled') {
    return {
      ok: false,
      status: 409,
      code: 'ALREADY_CANCELLED',
      error: 'Không thể hủy lịch đã hủy trước đó',
    };
  }

  const bookingStartIso = `${booking.date}T${booking.startTime}`;
  if (bookingStartIso <= nowIso) {
    return {
      ok: false,
      status: 409,
      code: 'ALREADY_STARTED',
      error: 'Không thể hủy lịch đã bắt đầu',
    };
  }

  return {ok: true};
}

export function resolveCancelOutcome(responseOk, result, targetId) {
  if (!responseOk) {
    return {
      ok: false,
      message: result?.error || 'Không thể hủy lịch',
      shouldCloseModal: true,
      shouldReload: result?.code === 'ALREADY_CANCELLED',
      cancelledIds: [],
    };
  }

  const cancelledIds = Array.isArray(result?.cancelledIds) ? result.cancelledIds : [targetId];
  const message =
    cancelledIds.length > 1
      ? `Đã hủy ${cancelledIds.length} buổi lịch thành công.`
      : 'Đã hủy lịch thành công.';

  return {
    ok: true,
    message,
    shouldCloseModal: true,
    shouldReload: false,
    cancelledIds,
  };
}

export function applyCancellationToList(bookings, cancelledIds) {
  const idSet = new Set(cancelledIds);
  return bookings.map((item) => (idSet.has(item.id) ? {...item, status: 'cancelled'} : item));
}

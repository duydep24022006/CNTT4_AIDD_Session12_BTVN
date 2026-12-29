# Changelog

Mọi thay đổi đáng chú ý của ứng dụng **Đặt phòng họp** được ghi nhận tại đây.

## [0.2.0] - 2026-12-29

### Added
- Quy tắc từ chối hủy lịch trong `server/cancel-rules.js` (`validateCancellation`, `getCurrentVietnamTimeIso`):
  - Từ chối hủy lịch đã bắt đầu hoặc đúng phút bắt đầu (`409 ALREADY_STARTED`: `Không thể hủy lịch đã bắt đầu`).
  - Từ chối hủy lịch đã ở trạng thái `Đã hủy` (`409 ALREADY_CANCELLED`: `Không thể hủy lịch đã hủy trước đó`).
  - Hỗ trợ biến môi trường `APP_NOW` để kiểm thử thời gian xác định và cố định múi giờ `Asia/Ho_Chi_Minh`.
- Kiểm tra phạm vi hủy hợp lệ (`single` hoặc `following`) ở `PATCH /api/bookings/:id/cancel`, từ chối giá trị lạ (`400 INVALID_SCOPE`).
- Mô-đun xử lý phản hồi hủy lịch cho giao diện `src/cancel-feedback.js` (`resolveCancelOutcome`, `applyCancellationToList`).
- Bộ test tự động mới theo TDD: `tests/cancel-rules.test.js` và `tests/cancel-series-and-ui.test.js` (nâng tổng số test từ 8 lên 20, 20/20 pass).
- Tài liệu phát hành và bằng chứng: `docs/plans/cancel-booking-rules.md`, `docs/deploy.md`, `docs/delegation-log.md`, `docs/evidence/red-1.txt`, `docs/evidence/green-1.txt`, `docs/evidence/red-2.txt`, `docs/evidence/green-2.txt`, `docs/evidence/verification.md`.

### Changed
- `src/MyBookingsView.jsx`: khi yêu cầu hủy bị từ chối (`409`), tự động đóng hộp thoại xác nhận, hiển thị thông báo lỗi rõ ràng (`role="alert"`), giữ nguyên trạng thái thẻ và tự đồng bộ lại danh sách nếu lịch đã bị hủy trước đó; hiển thị thông báo thành công (`role="status"`) khi hủy hợp lệ.

### Compatibility
- Bảo toàn 100% dữ liệu SQLite từ bản `0.1` (`rooms`, `bookings`), không thay đổi schema phá vỡ.

## [0.1.0] - 2026-12-29

### Added
- Bản nền khởi tạo từ `starter-booking-app` (đặt lịch đơn, đặt lịch lặp hằng tuần, xem `Phòng họp`, xem và hủy `Lịch của tôi`, 8 bài kiểm thử cơ bản).

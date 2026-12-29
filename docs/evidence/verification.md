# Bảng kiểm bản 0.2 (lưu thành docs/evidence/verification.md)

Link chạy: `<Điền URL bản chạy thật sau khi deploy theo docs/deploy.md (chạy thử tại máy: http://localhost:5191)>`
Commit gắn tag v0.2: `tag v0.2` (xem `git rev-parse v0.2`)

## Đỏ rồi xanh

| Task | Test trượt lúc đỏ (tên, lý do) | Kết quả lúc xanh | `git diff` tệp test trống? |
|---|---|---|---|
| Task 1 (`tests/cancel-rules.test.js`) | 4 test trượt trong `docs/evidence/red-1.txt` (cùng lý do `AssertionError: 200 !== 409` vì API v0.1 chưa có quy tắc từ chối):<br>1. `từ chối hủy lịch đã bắt đầu trong quá khứ (409 ALREADY_STARTED) và giữ trạng thái booked`<br>2. `từ chối hủy lịch ngay tại phút bắt đầu (409 ALREADY_STARTED)`<br>3. `từ chối hủy lịch đã hủy trước đó (409 ALREADY_CANCELLED)`<br>4. `giữ nguyên dữ liệu bản 0.1 và từ chối hủy lịch v0.1 đã bắt đầu` | `docs/evidence/green-1.txt`: **13/13 pass, 0 fail** (`npm test`, commit `d6caaa5`) | Có (`git diff --stat -- tests/` trống) |
| Task 2 (`tests/cancel-series-and-ui.test.js`) | 4 test trượt trong `docs/evidence/red-2.txt`:<br>1. `từ chối scope hủy không hợp lệ (400 INVALID_SCOPE) và không hủy lịch` (`200 !== 400`)<br>2. `resolveCancelOutcome: xử lý lỗi 409 ALREADY_STARTED...` (thiếu `src/cancel-feedback.js`)<br>3. `resolveCancelOutcome: xử lý lỗi 409 ALREADY_CANCELLED...` (thiếu `src/cancel-feedback.js`)<br>4. `resolveCancelOutcome và applyCancellationToList: xử lý hủy thành công...` (thiếu `src/cancel-feedback.js`) | `docs/evidence/green-2.txt`: **20/20 pass, 0 fail** (`npm test`) + `npm run build` sạch (commit `f619976`) | Có (`git diff --stat -- tests/` trống) |

## Thử bỏ quy tắc

| Quy tắc tạm bỏ | Test nào trượt | Đã khôi phục? |
|---|---|---|
| Không hủy lịch đã bắt đầu (`bookingStartIso <= nowIso` trong `server/cancel-rules.js`) | 4 test trượt (`200 !== 409`):<br>- `từ chối hủy lịch đã bắt đầu trong quá khứ (409 ALREADY_STARTED) và giữ trạng thái booked`<br>- `từ chối hủy lịch ngay tại phút bắt đầu (409 ALREADY_STARTED)`<br>- `giữ nguyên dữ liệu bản 0.1 và từ chối hủy lịch v0.1 đã bắt đầu`<br>- `từ chối hủy chuỗi (following) khi buổi đầu đã bắt đầu và giữ nguyên các buổi còn lại` | Đã khôi phục bằng `git restore server/cancel-rules.js`; chạy lại `npm test` đạt **20/20 pass** |
| Không hủy lịch đã hủy trước đó (`booking.status === 'cancelled'` trong `server/cancel-rules.js`) | 2 test trượt (`200 !== 409`):<br>- `từ chối hủy lịch đã hủy trước đó (409 ALREADY_CANCELLED)`<br>- `từ chối hủy chuỗi (following) khi buổi được chọn đã hủy trước đó và giữ nguyên buổi sau` | Đã khôi phục bằng `git restore server/cancel-rules.js`; chạy lại `npm test` đạt **20/20 pass** |

## Thử trên trình duyệt

*(Ghi chú: Chrome trên máy chưa bật remote debugging khi agent chạy kiểm tự động, nên server bản build đã chạy sẵn tại `http://localhost:5191` để người làm tự bấm kiểm từng tiêu chí và đánh dấu xác nhận sau khi bấm thử tại máy và trên bản deploy thật.)*

| Tiêu chí | Ở máy (`http://localhost:5191`) | Trên mạng (sau deploy) |
|---|---|---|
| **AC1:** Đặt lịch tương lai (`15/01/2027 · 09:00–10:00`) → vào `Lịch của tôi` → bấm `Hủy lịch` → `Xác nhận hủy` → thấy `Đã hủy lịch thành công.`, thẻ chuyển `Đã hủy` & mất nút `Hủy lịch`, tải lại trang vẫn còn, `Phòng họp` mở lại khung giờ | `[ ]` Chờ người làm tự bấm xác nhận trên `http://localhost:5191` | `[ ]` Chờ xác nhận sau deploy |
| **AC2 (Từ chối 1):** Trên `Lịch của tôi`, bấm `Hủy lịch` ở lịch đã bắt đầu (`Họp nhóm tuần`, `14/12/2026 · 09:00–10:00`) → `Xác nhận hủy` → hộp thoại đóng, hiện cảnh báo đỏ `Không thể hủy lịch đã bắt đầu`, thẻ giữ nguyên `Đã đặt` sau khi tải lại | `[ ]` Chờ người làm tự bấm xác nhận trên `http://localhost:5191` | `[ ]` Chờ xác nhận sau deploy |
| **AC3 (Từ chối 2):** Thẻ đã ở trạng thái `Đã hủy` không có nút `Hủy lịch`; gửi lại `PATCH /api/bookings/:id/cancel` trả `409 ALREADY_CANCELLED` (`Không thể hủy lịch đã hủy trước đó`) | `[ ]` Chờ người làm tự bấm xác nhận trên `http://localhost:5191` | `[ ]` Chờ xác nhận sau deploy |
| **AC4 (Chuỗi lặp):** Tạo chuỗi lặp 3 tuần ở tương lai → bấm `Hủy lịch` ở tuần 2 → chọn `Hủy các buổi còn lại` → thấy `Đã hủy 2 buổi lịch thành công.`, tuần 1 giữ `Đã đặt`, tuần 2–3 thành `Đã hủy` | `[ ]` Chờ người làm tự bấm xác nhận trên `http://localhost:5191` | `[ ]` Chờ xác nhận sau deploy |
| **AC5 (Dữ liệu v0.1 & giao diện `AGENTS.md`):** Dữ liệu mẫu bản `0.1` (`Họp nhóm tuần`, `Demo cho khách`) vẫn còn đầy đủ; ngày hiển thị `DD/MM/YYYY`; danh sách dạng thẻ (không `<table>`); màu chính `#b3121b` | `[ ]` Chờ người làm tự bấm xác nhận trên `http://localhost:5191` | `[ ]` Chờ xác nhận sau deploy |

## Dữ liệu từ bản 0.1

- Bản `0.2` không thay đổi cấu trúc bảng `rooms` hay `bookings` trong `server/db.js`, chỉ đọc thêm cột `start_time` đã có sẵn từ bản `0.1` trước khi kiểm tra quy tắc hủy.
- Đã được kiểm chứng tự động trong `tests/cancel-rules.test.js` (`giữ nguyên dữ liệu bản 0.1 và từ chối hủy lịch v0.1 đã bắt đầu`): các bản ghi mẫu từ bản `0.1` (`Họp nhóm tuần` `14/12/2026`, `Demo cho khách` `15/12/2026`, `Phỏng vấn` `14/12/2026`) vẫn đọc nguyên vẹn và chịu quy tắc bảo vệ không cho hủy khi đã bắt đầu.

## Cách quay lại bản 0.1

1. Tại repo local:
   ```bash
   git checkout v0.1
   npm install && npm run build && npm start
   ```
2. Trên môi trường đã deploy (Render / Railway): chọn lại commit của tag `v0.1` (`33ac877`) trong lịch sử deploy và bấm **Rollback / Redeploy**. Dữ liệu SQLite hiện có hoàn toàn tương thích ngược với bản `0.1`.

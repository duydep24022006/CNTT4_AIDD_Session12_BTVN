# Cancel Booking Rejection Rules Implementation Plan

> **For agentic workers:** Follow strict TDD (Red -> verify fail -> commit `test:` -> Green without touching `tests/` -> verify pass & empty test diff -> commit `feat:`). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm quy tắc từ chối khi hủy lịch đặt phòng (`Không hủy lịch đã bắt đầu`, `Không hủy lịch đã hủy`) cho cả lịch đơn và chuỗi lặp hằng tuần, kèm phản hồi rõ ràng trên giao diện `Lịch của tôi` mà vẫn giữ nguyên dữ liệu bản `v0.1`.

**Architecture:** Tách toàn bộ quy tắc kiểm tra hủy lịch vào mô-đun thuần `server/cancel-rules.js` (không phụ thuộc HTTP hay SQLite, hỗ trợ `APP_NOW` để test xác định theo giờ Việt Nam `Asia/Ho_Chi_Minh`). Route `PATCH /api/bookings/:id/cancel` trong `server/index.js` kiểm tra quy tắc trước khi cập nhật CSDL và trả HTTP `409` kèm `code` + `error` tiếng Việt. Phía giao diện tách bộ xử lý phản hồi hủy lịch thuần vào `src/cancel-feedback.js` và nối vào `src/MyBookingsView.jsx` để đóng hộp thoại, hiện thông báo lỗi/thành công rõ ràng và đồng bộ lại trạng thái khi cần.

**Tech Stack:** Node.js >= 22.13 (`node:sqlite`, `node:http`, `node:test`), React 19, Vite 7, ES Modules.

**Spec:** `AGENTS.md` và `docs/specs/weekly-booking.md` (bổ sung quy tắc từ chối hủy lịch cho bản `0.2`).

## Tiêu chí nghiệm thu (Acceptance Criteria)

1. **AC1 – Hủy thành công lịch tương lai đang `Đã đặt`:**
   - *Làm gì:* Tạo lịch mới ở tương lai (ví dụ `Phòng Sen`, tiêu đề `Họp kế hoạch v0.2`, ngày `15/01/2027`, giờ `09:00–10:00`), vào `Lịch của tôi`, bấm `Hủy lịch` → `Xác nhận hủy`.
   - *Thấy gì:* API trả `200`, giao diện hiện thông báo `Đã hủy lịch thành công`, thẻ đổi nhãn thành `Đã hủy` và không còn nút `Hủy lịch`; tải lại trang thẻ vẫn còn với nhãn `Đã hủy`; sang `Phòng họp` lọc `15/01/2027` khung `09:00–10:00` trống trở lại.
2. **AC2 – Từ chối hủy lịch đã bắt đầu (trường hợp từ chối 1):**
   - *Làm gì:* Với lịch đang `Đã đặt` nhưng có thời điểm bắt đầu `<= hiện tại` (ví dụ lịch v0.1 có sẵn `Họp nhóm tuần` ngày `14/12/2026 · 09:00–10:00`), bấm `Hủy lịch` → `Xác nhận hủy` (hoặc gọi `PATCH /api/bookings/:id/cancel`).
   - *Thấy gì:* API trả `409` với `{ code: 'ALREADY_STARTED', error: 'Không thể hủy lịch đã bắt đầu' }`; hộp thoại xác nhận đóng lại, giao diện hiện cảnh báo đỏ `Không thể hủy lịch đã bắt đầu`, thẻ giữ nguyên nhãn `Đã đặt`, tải lại trang vẫn là `Đã đặt`.
3. **AC3 – Từ chối hủy lịch đã hủy trước đó (trường hợp từ chối 2):**
   - *Làm gì:* Với lịch đã ở trạng thái `Đã hủy`, kiểm tra trên giao diện không có nút `Hủy lịch`; gọi lại `PATCH /api/bookings/:id/cancel` lần 2 (hoặc thao tác hủy từ một trạng thái cũ chưa tải lại).
   - *Thấy gì:* API trả `409` với `{ code: 'ALREADY_CANCELLED', error: 'Không thể hủy lịch đã hủy trước đó' }`, trạng thái trong CSDL không đổi. Trên giao diện (nếu bấm từ tab cũ), hộp thoại đóng, hiện cảnh báo lỗi và tự đồng bộ lại danh sách để thẻ hiển thị đúng `Đã hủy`.
4. **AC4 – Từ chối hủy chuỗi (`scope: 'following'`) khi buổi được chọn đã bắt đầu hoặc đã hủy (trường hợp từ chối 3):**
   - *Làm gì:* Tạo chuỗi lặp hằng tuần, gọi `PATCH /api/bookings/:id/cancel` với `{ scope: 'following' }` trên một buổi đã bắt đầu (`<= hiện tại`) hoặc đã bị hủy trước đó.
   - *Thấy gì:* API trả `409` (`ALREADY_STARTED` hoặc `ALREADY_CANCELLED`) và giữ nguyên trạng thái mọi buổi khác trong chuỗi. Nếu buổi được chọn ở tương lai và đang `Đã đặt`, hủy `{ scope: 'following' }` thành công (`200`), chuyển buổi đó và các buổi sau thành `Đã hủy`, giữ nguyên các buổi trước.
5. **AC5 – Giữ nguyên dữ liệu từ bản 0.1:**
   - *Làm gì:* Khởi động bản `0.2` trên CSDL SQLite đã có dữ liệu bản `0.1` (`Họp nhóm tuần`, `Demo cho khách`, `Phỏng vấn`).
   - *Thấy gì:* Toàn bộ bản ghi bản `0.1` vẫn hiển thị đầy đủ trên `Lịch của tôi` và `Phòng họp`, không mất bản ghi, không lỗi schema; mọi test cũ ở `tests/booking-basics.test.js` vẫn xanh.

## Cách giữ dữ liệu đang có

- Không thêm/xóa cột bắt buộc hay tạo lại bảng `rooms`, `bookings` trong `server/db.js`.
- Tận dụng nguyên các cột đã có từ bản `0.1` (`id`, `date`, `start_time`, `status`, `series_id`).
- Câu lệnh kiểm tra chỉ đọc thêm `start_time` trước khi chạy `UPDATE bookings SET status = 'cancelled'`, nên mọi bản ghi `v0.1` tương thích 100% không cần migrate.

## Global Constraints

- Tuân thủ toàn bộ 10 mục trong `AGENTS.md`: màu chủ đạo `#b3121b`, ngày hiển thị `DD/MM/YYYY`, API dùng `YYYY-MM-DD`, trình bày dạng thẻ không dùng `<table>`, nút `Hủy lịch` chỉ hiện ở thẻ `Đã đặt`, luôn có hộp thoại xác nhận tiếng Việt trước khi hủy.
- Tên tệp, hàm, biến bằng tiếng Anh có nghĩa; thông báo người dùng bằng tiếng Việt rõ ràng.
- Không sửa `tests/booking-basics.test.js`; chỉ thêm tệp test mới trong `tests/`.
- Không đưa mật khẩu, token hay dữ liệu nhạy cảm vào repo.

## Review Focus

- **Đúng phút bắt đầu (`bookingStart === now`):** Phải bị coi là đã bắt đầu và từ chối (`409 ALREADY_STARTED`), không cho lọt qua do dùng `<` thay vì `<=`.
- **Thứ tự ưu tiên quy tắc khi lịch vừa quá khứ vừa đã hủy:** Trả `ALREADY_CANCELLED` trước vì trạng thái lịch đã hủy rồi.
- **Lịch ngay trước phút bắt đầu 1 phút (`now < bookingStart`):** Vẫn hủy được bình thường (`200`).
- **Chuỗi lặp có buổi đầu đã bắt đầu, buổi sau ở tương lai:** Bấm `following` ở buổi đầu phải bị từ chối `409` và không làm hủy các buổi tương lai; bấm `following` ở buổi tương lai phải hủy buổi đó và các buổi sau mà giữ nguyên buổi quá khứ.
- **UI kẹt modal khi API trả lỗi `409`:** Bắt buộc đóng modal xác nhận khi có lỗi từ chối để người dùng nhìn thấy rõ thông báo lỗi và trạng thái thẻ không bị đổi sai sang `Đã hủy`.

---

### Task 1: Quy tắc từ chối hủy lịch đơn và bảo toàn dữ liệu v0.1

**Files:**
- Create: `server/cancel-rules.js`
- Modify: `server/index.js`
- Test: `tests/cancel-rules.test.js`

**Interfaces:**
- Produces (`server/cancel-rules.js`):
  - `getCurrentVietnamTimeIso(nowEnv?: string) -> string` (định dạng `YYYY-MM-DDTHH:MM` theo `Asia/Ho_Chi_Minh`, hoặc đọc từ `APP_NOW` khi test).
  - `validateCancellation(booking: { status: string, date: string, startTime: string }, nowIso?: string) -> { ok: true } | { ok: false, status: 409, code: 'ALREADY_CANCELLED' | 'ALREADY_STARTED', error: string }`.
- Consumes (`server/index.js`): `validateCancellation`, `getCurrentVietnamTimeIso` trong `PATCH /api/bookings/:id/cancel`.

- [ ] **Step 1 (Đỏ):** Viết `tests/cancel-rules.test.js` kiểm tra:
  - Từ chối hủy lịch đã bắt đầu (quá khứ và đúng phút bắt đầu) trả `409` + `code: 'ALREADY_STARTED'`, trạng thái trong CSDL giữ nguyên `'booked'`.
  - Từ chối hủy lịch đã hủy lần 2 trả `409` + `code: 'ALREADY_CANCELLED'`.
  - Cho phép hủy lịch tương lai (kể cả trước giờ bắt đầu 1 phút) trả `200`, đổi trạng thái sang `'cancelled'` và mở lại khung giờ trên `GET /api/rooms?date=...`.
  - Dữ liệu mẫu bản `v0.1` (`Họp nhóm tuần` ngày `2026-12-14`) vẫn còn nguyên và bị từ chối khi hủy sau thời điểm bắt đầu.
- [ ] **Step 2 (Đỏ):** Chạy `npm test`, xác nhận test mới trượt vì chưa có hành vi, lưu kết quả vào `docs/evidence/red-1.txt`, commit `test: add cancellation rejection rule tests`.
- [ ] **Step 3 (Xanh):** Tạo `server/cancel-rules.js` và nối vào `server/index.js` (`SELECT` thêm `start_time AS startTime`, gọi `validateCancellation` trước khi cập nhật). Không sửa tệp trong `tests/`.
- [ ] **Step 4 (Xanh):** Chạy `npm test`, xác nhận toàn bộ test xanh, lưu `docs/evidence/green-1.txt`, kiểm `git diff tests/` trống, commit `feat: enforce cancel booking rejection rules`.
- [ ] **Step 5 (Kiểm trình duyệt):** Kiểm thử hủy lịch `Họp nhóm tuần` (bị từ chối) và hủy một lịch tương lai mới đặt (thành công).

---

### Task 2: Quy tắc từ chối cho hủy chuỗi lặp và phản hồi lỗi rõ ràng trên giao diện

**Files:**
- Create: `src/cancel-feedback.js`
- Modify: `src/MyBookingsView.jsx`
- Modify: `src/styles.css` (nếu cần kiểu hiển thị thông báo thành công `feedback.success`)
- Test: `tests/cancel-series-and-ui.test.js`

**Interfaces:**
- Produces (`src/cancel-feedback.js`):
  - `resolveCancelOutcome(responseOk: boolean, result: object, targetId: number) -> { ok: boolean, message: string, shouldCloseModal: boolean, shouldReload: boolean, cancelledIds: number[] }`
  - `applyCancellationToList(bookings: Array, cancelledIds: number[]) -> Array`
- Consumes (`src/MyBookingsView.jsx`): `resolveCancelOutcome`, `applyCancellationToList`.

- [ ] **Step 1 (Đỏ):** Viết `tests/cancel-series-and-ui.test.js` kiểm tra:
  - Chuỗi lặp 3 tuần: gọi `scope: 'following'` ở buổi đầu đã bắt đầu bị từ chối `409 ALREADY_STARTED` và không hủy các buổi tuần sau.
  - Chuỗi lặp 3 tuần: gọi `scope: 'following'` ở buổi đã hủy trước đó bị từ chối `409 ALREADY_CANCELLED` và không hủy các buổi sau.
  - Chuỗi lặp 3 tuần: gọi `scope: 'following'` ở buổi tuần 2 (tương lai, đang `booked`) thành công `200`, hủy tuần 2 và 3, giữ nguyên tuần 1.
  - `resolveCancelOutcome` xử lý phản hồi lỗi `409 ALREADY_STARTED` (đóng modal, giữ nguyên danh sách, trả thông báo lỗi, `shouldReload: false`), lỗi `409 ALREADY_CANCELLED` (đóng modal, `shouldReload: true`), và thành công `200` (đóng modal, trả `cancelledIds` và thông báo thành công).
- [ ] **Step 2 (Đỏ):** Chạy `npm test`, xác nhận test mới trượt vì chưa có `src/cancel-feedback.js`, lưu `docs/evidence/red-2.txt`, commit `test: add recurring cancel rejection and UI feedback tests`.
- [ ] **Step 3 (Xanh):** Tạo `src/cancel-feedback.js` và cập nhật `src/MyBookingsView.jsx` (dùng `resolveCancelOutcome` + `applyCancellationToList`, hiển thị rõ `role="alert"` cho lỗi từ chối và thông báo thành công, tự đóng modal khi bị từ chối và tải lại danh sách khi `shouldReload`). Không sửa tệp trong `tests/`.
- [ ] **Step 4 (Xanh):** Chạy `npm test` và `npm run build`, lưu `docs/evidence/green-2.txt`, kiểm `git diff tests/` trống, commit `feat: handle cancel rejection feedback in UI and series`.
- [ ] **Step 5 (Kiểm trình duyệt):** Kiểm thử trên trình duyệt toàn bộ AC1–AC5 (hủy lịch tương lai, thử hủy lịch đã bắt đầu, kiểm tra lịch đã hủy mất nút và từ chối nếu gọi lại, hủy chuỗi lặp, tải lại trang kiểm dữ liệu v0.1).

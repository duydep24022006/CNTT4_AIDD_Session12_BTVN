# Hướng dẫn đưa ứng dụng lên mạng (`docs/deploy.md`)

Ứng dụng `Đặt phòng họp` là ứng dụng full-stack gọn nhẹ dùng **Node.js >= 22.13** (`node:http` + `node:sqlite`) phục vụ đồng thời API (`/api/*`) và giao diện đã build (`dist/`) trên cùng một cổng (`PORT`).

## 1. Yêu cầu môi trường

- **Node.js:** `>= 22.13.0` (đã khai báo trong `package.json` mục `engines.node`).
- **CSDL:** SQLite tích hợp sẵn (`node:sqlite`), tự động khởi tạo bảng và dữ liệu mẫu lần đầu nếu tệp DB chưa tồn tại.
- **Biến môi trường:**
  - `PORT`: cổng lắng nghe HTTP (mặc định `5191`; nền tảng cloud như Render/Railway tự cấp).
  - `DB_PATH`: (tuỳ chọn) đường dẫn tuyệt đối tới tệp SQLite (mặc định `server/data.db`). Khi deploy lên nền tảng có ổ đĩa bền vững (Persistent Disk), đặt ví dụ `/var/data/booking.db` để dữ liệu không mất khi restart.
  - `TZ`: khuyến nghị `Asia/Ho_Chi_Minh` (mã nguồn `server/cancel-rules.js` cũng đã cố định múi giờ `Asia/Ho_Chi_Minh` qua `Intl.DateTimeFormat`, đảm bảo so sánh giờ bắt đầu chính xác kể cả trên máy chủ UTC).
  - *Không cần mật khẩu, khóa API hay tệp `.env` nhạy cảm.*

## 2. Chạy kiểm tra bản phát hành tại máy

```bash
npm install
npm test
npm run build
npm start
```

Mở `http://localhost:5191` và kiểm tra endpoint sức khỏe `GET http://localhost:5191/api/health` trả về `200 {"ok":true}`.

## 3. Đưa lên mạng bằng Render (khuyến nghị)

1. Đẩy mã nguồn (kèm tag `v0.2`) lên GitHub:
   ```bash
   git push -u github --all
   git push github --tags
   ```
2. Đăng nhập [Render](https://render.com) → chọn **New +** → **Web Service** → kết nối tới repo GitHub của dự án.
3. Cấu hình dịch vụ:
   - **Runtime:** `Node`
   - **Branch:** `main`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Trong mục **Environment Variables**, thêm:
   - `NODE_VERSION` = `22.13.0` (hoặc `22`)
   - `TZ` = `Asia/Ho_Chi_Minh`
   - *(Tuỳ chọn nếu gắn Disk)* `DB_PATH` = `/var/data/booking.db`
5. Bấm **Create Web Service** và đợi build hoàn tất.

## 4. Kiểm tra sau khi lên mạng (Smoke Test)

1. Truy cập `<URL>/api/health` → thấy `{"ok":true}`.
2. Mở `<URL>` trên trình duyệt → vào `Lịch của tôi`, kiểm tra dữ liệu bản `0.1` (`Họp nhóm tuần`, `Demo cho khách`) vẫn còn.
3. Thử hủy `Họp nhóm tuần` (`14/12/2026`) → thấy cảnh báo đỏ `Không thể hủy lịch đã bắt đầu`, thẻ giữ nguyên `Đã đặt`.
4. Đặt một lịch mới ở tương lai → sang `Lịch của tôi` bấm `Hủy lịch` → xác nhận → thấy `Đã hủy lịch thành công.`, tải lại trang thẻ vẫn giữ `Đã hủy`.
5. Dán URL bản chạy thật vào dòng đầu tiên của `README.md` và `docs/evidence/verification.md`.

## 5. Cách quay lại bản `v0.1` khi có sự cố

- **Trên máy / Git:**
  ```bash
  git checkout v0.1
  npm install && npm run build && npm start
  ```
- **Trên Render/Railway:** Chọn lại commit của tag `v0.1` (`33ac877`) trong mục **Deploys** và bấm **Rollback / Redeploy**, hoặc tạo branch sửa nóng từ `v0.1`. Do bản `0.2` không thay đổi cấu trúc bảng SQLite, dữ liệu hiện có tương thích ngược hoàn toàn với `v0.1`.

# Đặt phòng họp (`meeting-room-booking`) — Bản 0.2

- **Địa chỉ bản chạy thật:** `<Điền URL sau khi deploy theo docs/deploy.md, hoặc link video chạy npm start kèm lý do>`
- **Chạy thử tại máy:** `http://localhost:5191` (xem hướng dẫn chạy bên dưới)
- **Phiên bản phát hành:** `v0.2` (nâng cấp từ bản nền `v0.1` – `starter-booking-app`)

## Tính năng mới ở bản 0.2

- Thêm quy tắc từ chối khi hủy lịch đặt phòng (`PATCH /api/bookings/:id/cancel`):
  - **Không hủy lịch đã bắt đầu** (`409 ALREADY_STARTED`): áp dụng cho cả lịch trong quá khứ lẫn đúng phút bắt đầu, cho cả lịch đơn và hủy chuỗi (`scope: 'following'`).
  - **Không hủy lịch đã hủy trước đó** (`409 ALREADY_CANCELLED`): ngăn hủy lặp hai lần, bảo toàn trạng thái `Đã hủy`.
  - **Từ chối phạm vi hủy không hợp lệ** (`400 INVALID_SCOPE`).
- Cải thiện giao diện `Lịch của tôi`: tự động đóng hộp thoại xác nhận khi bị từ chối, hiển thị cảnh báo lỗi rõ ràng (`role="alert"`), thông báo thành công khi hủy hợp lệ, và tự đồng bộ lại danh sách nếu lịch đã bị hủy ở phiên khác.
- Bảo toàn 100% dữ liệu SQLite từ bản `v0.1` (`rooms`, `bookings`).

## Yêu cầu môi trường & Lệnh chạy

Yêu cầu **Node.js >= 22.13** (dùng `node:sqlite` tích hợp sẵn).

```bash
npm install
npm test          # Chạy toàn bộ 20 bài kiểm thử (node --test)
npm run build     # Build giao diện React/Vite vào dist/
npm start         # Chạy server + giao diện tại http://localhost:5191
```

## Tài liệu dự án

- Quy ước sản phẩm & giao diện: [AGENTS.md](AGENTS.md)
- Kế hoạch & tiêu chí nghiệm thu bản 0.2: [docs/plans/cancel-booking-rules.md](docs/plans/cancel-booking-rules.md)
- Nhật ký giao việc AI: [docs/delegation-log.md](docs/delegation-log.md)
- Bằng chứng Đỏ–Xanh & bảng kiểm: [docs/evidence/verification.md](docs/evidence/verification.md)
- Hướng dẫn đưa lên mạng: [docs/deploy.md](docs/deploy.md)
- Ghi chú phát hành: [CHANGELOG.md](CHANGELOG.md)

# Hướng dẫn thiết lập môi trường Local (Getting Started)

Tài liệu này hướng dẫn thành viên mới, QA và giảng viên thiết lập, khởi chạy và khắc phục sự cố cho dự án **vCraft — Tinh hoa làng nghề (Gốm Bát Tràng)** trên máy cá nhân.

---

## 1. Yêu cầu môi trường

| Công cụ | Phiên bản khuyến nghị | Ghi chú |
|---|---|---|
| Node.js | 24.x | Kèm `npm` (trên Windows PowerShell dùng `npm.cmd` nếu gặp lỗi ExecutionPolicy) |
| PostgreSQL | 17.x (hoặc dùng `embedded-postgres` tích hợp) | Mặc định local dùng cổng `15432` |
| Docker Desktop | Mới nhất (tùy chọn) | Dùng khi chạy bằng `docker compose` |
| Google Chrome | Mới nhất (tùy chọn) | Phục vụ chạy kiểm thử E2E Playwright |

---

## 2. Cấu hình biến môi trường (`.env.example`)

Sao chép file mẫu `.env.example` thành `.env` ở thư mục gốc:

```powershell
Copy-Item .env.example .env
```

Nội dung các biến môi trường:

| Biến | Giá trị mẫu | Mô tả |
|---|---|---|
| `DATABASE_URL` | `postgresql://vcraft:vcraft_dev@localhost:15432/vcraft?schema=public` | Chuỗi kết nối PostgreSQL cho Prisma |
| `APP_URL` | `http://localhost:3000` | URL công khai của ứng dụng (dùng để sinh link trong mã QR) |
| `BETTER_AUTH_URL` | `http://localhost:3000` | Origin kiểm tra CSRF và callback của Better Auth |
| `BETTER_AUTH_SECRET` | `<chuỗi ngẫu nhiên >= 32 ký tự>` | Khóa bí mật ký session/token. **Bắt buộc thay đổi trước khi triển khai** |
| `STORAGE_DIR` | `./storage` | Thư mục lưu ảnh gốc/thumbnail ngoài `public/` |
| `UPLOAD_MAX_FILES` | `8` | Số lượng ảnh tối đa mỗi lần tải lên |
| `UPLOAD_MAX_MB` | `8` | Dung lượng tối đa cho mỗi tệp ảnh (MB) |
| `DEMO_SEED` | `false` (đặt `true` khi seed) | Cờ bảo vệ, chỉ cho phép chạy seed/reset dữ liệu demo khi bật `true` |

> **Lưu ý khi quét QR bằng điện thoại:** Đặt `APP_URL` thành địa chỉ IP LAN (ví dụ `http://192.168.1.10:3000`) và khởi động lại app để điện thoại mở được trang truy xuất nguồn gốc.

---

## 3. Khởi chạy nhanh (Chạy trực tiếp trên máy)

### Bước 1: Cài đặt thư viện và sinh Prisma Client
```powershell
npm.cmd ci
npm.cmd run db:generate
```

### Bước 2: Khởi động PostgreSQL cục bộ
Mở cửa sổ terminal thứ nhất và giữ chạy:
```powershell
npm.cmd run db:local
```
PostgreSQL cục bộ lắng nghe ở cổng `15432`, dữ liệu lưu bền vững tại `.data/postgres`.

### Bước 3: Chạy Migration, Seed dữ liệu mẫu và khởi chạy Dev Server
Mở cửa sổ terminal thứ hai:
```powershell
npm.cmd run db:migrate
$env:DEMO_SEED="true"
npm.cmd run db:seed
npm.cmd run dev
```
*(Trên Linux/macOS: `DEMO_SEED=true npm run db:seed && npm run dev`)*

---

## 4. Khởi chạy bằng Docker Compose

```powershell
docker compose up -d db
npm.cmd run db:migrate
$env:DEMO_SEED="true"
npm.cmd run db:seed
docker compose cp storage/. app:/app/storage
docker compose up --build -d app
```

Hoặc seed trực tiếp bên trong container:
```powershell
docker compose exec -e DEMO_SEED=true -e NODE_ENV=development app npm run db:seed
```

Hai volume `postgres_data` và `media_data` giúp dữ liệu và ảnh tải lên tồn tại sau khi khởi động lại container.

---

## 5. Các cổng truy cập (Ports)

| Dịch vụ | Cổng mặc định | URL |
|---|---|---|
| Next.js Web & API (Dev / Prod) | `3000` | `http://localhost:3000` |
| PostgreSQL cục bộ (`db:local`) | `15432` | `localhost:15432` |
| Docker Verification App | `3100` | `http://localhost:3100` |
| Docker Verification DB | `15433` | `localhost:15433` |

---

## 6. Tài khoản test mẫu (Demo Accounts)

Mật khẩu chung cho toàn bộ tài khoản demo: **`GomViet2026!`** (chỉ được tạo khi chạy `db:seed` với `DEMO_SEED=true`).

| Vai trò | Email | Trạng thái / Mục đích test |
|---|---|---|
| Quản trị viên (Admin / BQL) | `admin@vcraft.local` | Duyệt hộ nghệ nhân, quản lý tin tức, danh mục, điều phối đơn |
| Khách hàng (Buyer) | `buyer@vcraft.local`, `buyer2@vcraft.local` | Tạo yêu cầu báo giá, so sánh, chốt phân bổ, xác nhận nhận hàng |
| Nghệ nhân đã duyệt (Artisan) | `artisan1@vcraft.local` → `artisan5@vcraft.local` | Quản lý xưởng, sản phẩm, nhật ký lô/QR, gửi báo giá, giao hàng |
| Nghệ nhân chờ duyệt | `artisan6@vcraft.local` | Kiểm thử luồng chờ duyệt (`PENDING`) và duyệt hồ sơ bởi Admin |

### Lệnh quản trị dữ liệu demo
- Làm mới nội dung triển lãm (không xóa dữ liệu tự tạo):
  ```powershell
  $env:DEMO_SEED="true"; npm.cmd run db:refresh-exhibition
  ```
- Đặt lại toàn bộ DB demo cục bộ (chỉ chạy ngoài production):
  ```powershell
  $env:DEMO_SEED="true"; npm.cmd run db:reset -- --confirm-reset
  ```

---

## 7. Các lỗi thường gặp & Cách xử lý

| Hiện tượng | Nguyên nhân | Cách khắc phục |
|---|---|---|
| PowerShell báo lỗi `running scripts is disabled` khi gõ `npm` | Chính sách ExecutionPolicy chặn `npm.ps1` | Dùng `npm.cmd` thay cho `npm` |
| Lỗi `P1001: Can't reach database server at localhost:15432` | Chưa chạy PostgreSQL cục bộ | Mở terminal khác chạy `npm.cmd run db:local` hoặc kiểm tra `DATABASE_URL` |
| Lỗi `BETTER_AUTH_SECRET is required` | Chưa cấu hình `.env` hoặc secret < 32 ký tự | Cập nhật `BETTER_AUTH_SECRET` trong `.env` bằng chuỗi ngẫu nhiên >= 32 ký tự |
| Ảnh bị lỗi 404 sau khi seed vào Docker | Chưa copy thư mục `storage/` vào volume container | Chạy `docker compose cp storage/. app:/app/storage` |
| Quét QR bằng điện thoại không mở được trang | `APP_URL` đang là `http://localhost:3000` | Đổi `APP_URL` sang IP LAN của máy chủ và khởi động lại app |

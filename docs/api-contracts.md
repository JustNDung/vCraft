# Đặc tả API & Hợp đồng Kỹ thuật (API & Event Contracts)

Tài liệu mô tả quy ước REST API `/api/v1`, cơ chế xác thực/CSRF, mã lỗi, idempotency, phân trang và thông báo nội bộ của **vCraft**.

---

## 1. Quy ước chung

- **Base URL:** `/api/v1` (riêng xác thực dùng `/api/auth/*` do Better Auth quản lý).
- **Định dạng dữ liệu:** JSON (`application/json`), riêng upload ảnh dùng `multipart/form-data`, tải QR trả `image/png`, đọc media trả `image/webp` (hoặc định dạng tương ứng).
- **Envelope phản hồi thành công:**
  ```json
  { "data": { ... } }
  ```
- **Envelope phản hồi lỗi:**
  ```json
  {
    "error": {
      "message": "Mô tả lỗi bằng tiếng Việt",
      "fields": { "quantity": "Số lượng phải lớn hơn 0" }
    }
  }
  ```

---

## 2. Xác thực, CSRF, Idempotency & Phân trang

- **Xác thực (Session):** Cookie phiên `HttpOnly`, `SameSite=Lax`, hết hạn 7 ngày, lưu trong bảng `Session`. Đăng xuất vô hiệu hóa ngay token phiên trong DB.
- **Chống CSRF:** Các request ghi (`POST`, `PUT`, `PATCH`, `DELETE`) kiểm tra `Origin` khớp với `BETTER_AUTH_URL` / `APP_URL`.
- **Idempotency & Concurrency:**
  - `POST /api/v1/quotes/:id/accept` nhận kèm `idempotencyKey` (lưu vào `QuoteRequest.acceptanceKey`) và `version` của `QuoteRequest` cùng danh sách `version` của các `Bid`.
  - Nếu request bị mất kết nối mạng và gửi lại với cùng `idempotencyKey`, server trả về kết quả chốt đã tạo mà không sinh phân bổ trùng.
  - Nếu giá/số lượng/version hoặc trạng thái xưởng đã thay đổi trước lúc chốt, server trả `HTTP 409 Conflict` để client tải lại dữ liệu mới nhất.
- **Phân trang phía máy chủ (Pagination):**
  - Query params chuẩn: `?page=1&q=...&status=...&sort=...`
  - Kích thước trang: `12` bản ghi/trang cho Catalog công khai (`/san-pham`); `10` bản ghi/trang cho 9 danh sách quản trị/nghiệp vụ.
  - Quyền vai trò và sở hữu luôn được áp dụng **trước** khi đếm tổng số bản ghi (`total`).

---

## 3. Mã lỗi HTTP chuẩn

| Mã HTTP | Ý nghĩa | Trường hợp điển hình |
|---|---|---|
| `200` / `201` | Thành công | Truy vấn, cập nhật hoặc tạo mới bản ghi thành công |
| `400` | Dữ liệu không hợp lệ | Lỗi validate Zod (trả kèm `error.fields`), file upload sai định dạng ảnh |
| `401` | Chưa đăng nhập | Phiên hết hạn hoặc không có cookie phiên hợp lệ |
| `403` | Không đủ quyền | Sai vai trò (RBAC), không phải chủ sở hữu, xưởng chưa `APPROVED`, truy cập ảnh `private` trái phép |
| `404` | Không tìm thấy | Bản ghi không tồn tại hoặc lô/sản phẩm chưa công bố với khách ẩn danh |
| `409` | Xung đột trạng thái / dữ liệu | Chốt báo giá khi `version` cũ, xưởng vừa sửa báo giá, quá hạn báo giá, hoặc trùng khóa duy nhất |
| `429` | Quá giới hạn tần suất | Vượt rate limit cho phép |
| `500` | Lỗi máy chủ nội bộ | Lỗi không mong muốn ở server/DB |

---

## 4. Danh mục Endpoint chính (`/api/v1`)

### 4.1. Công khai (Public — Không cần đăng nhập)
| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/v1/catalog` | Danh sách sản phẩm công khai (lọc theo `q`, `category`, `workshop`, `minPrice`, `maxPrice`, `sort`, `page`) |
| `GET` | `/api/v1/batches/:code` | Lấy thông tin truy xuất nguồn gốc công khai theo `publicCode` |
| `GET` | `/api/v1/qr/:id` | Sinh và trả về ảnh PNG mã QR trỏ tới `${APP_URL}/truy-xuat/:publicCode` |
| `GET` | `/api/v1/media/:id` | Phục vụ ảnh WebP/thumbnail (`?thumb=1`). Nếu `private=true`, bắt buộc kiểm tra session & quyền |

### 4.2. Đa phương tiện (Upload)
| Method | Endpoint | Vai trò | Mô tả |
|---|---|---|---|
| `POST` | `/api/v1/uploads` | Đã đăng nhập | Upload nhiều ảnh (`multipart/form-data`, trường `files` và cờ `private`). Xác minh bằng `sharp`, nén WebP + thumbnail. |

### 4.3. Luồng Báo giá & Điều phối đơn (Quotes & Allocations)
| Method | Endpoint | Vai trò | Mô tả |
|---|---|---|---|
| `GET` | `/api/v1/quotes/:id` | Buyer (chủ), Artisan (được mời), Admin | Xem chi tiết yêu cầu báo giá, danh sách lời mời, báo giá và phân bổ |
| `POST` | `/api/v1/quotes` | `BUYER` | Tạo hoặc lưu nháp (`DRAFT`) yêu cầu báo giá |
| `POST` | `/api/v1/quotes/:id/submit` | `BUYER` (chủ) | Gửi yêu cầu (`DRAFT -> SENT`), tự động mời các xưởng `APPROVED` phù hợp |
| `POST` | `/api/v1/quotes/:id/bid` | `ARTISAN` (được mời) | Gửi hoặc cập nhật báo giá trước `biddingDeadline` (`SENT -> BIDDING`) |
| `POST` | `/api/v1/quotes/:id/proposal` | `ADMIN` | Lưu phương án đề xuất phân bổ (không tự chốt thay Buyer) |
| `POST` | `/api/v1/quotes/:id/accept` | `BUYER` (chủ) | Chốt phân bổ đa xưởng nguyên tử (`Serializable` + `idempotencyKey`), chuyển `ACCEPTED` |
| `POST` | `/api/v1/quotes/:id/cancel` | `BUYER` (chủ) | Hủy yêu cầu trước khi chốt (`CANCELLED`) |
| `POST` | `/api/v1/allocations/:id/start` | `ARTISAN` (được phân bổ) | Bắt đầu sản xuất (`ALLOCATED -> IN_PRODUCTION`) |
| `POST` | `/api/v1/allocations/:id/dispatch` | `ARTISAN` (được phân bổ) | Báo gửi hàng sau khi gắn lô đủ số lượng (`IN_PRODUCTION -> DISPATCHED`) |
| `POST` | `/api/v1/allocations/:id/receive` | `BUYER` (chủ) | Xác nhận nhận hàng (`DISPATCHED -> DELIVERED`); nếu đủ mọi phân bổ thì `QuoteRequest -> DELIVERED` |

### 4.4. Xưởng, Sản phẩm, Lô, Tin tức & Quản trị
| Nhóm Endpoint | Vai trò | Chức năng chính |
|---|---|---|
| `/api/v1/workshop`, `/api/v1/applications/:id` | `ARTISAN`, `ADMIN` | Cập nhật hồ sơ xưởng, nộp/duyệt/từ chối/tạm ngừng hồ sơ nghệ nhân |
| `/api/v1/products`, `/api/v1/batches` | `ARTISAN` | CRUD sản phẩm, tạo lô sản xuất, thêm/hiệu chỉnh mốc (ghi `AuditLog` nếu đã công bố) |
| `/api/v1/news`, `/api/v1/categories` | `ADMIN` | CRUD danh mục, tạo/công bố/ghim/lưu trữ tin cộng đồng |
| `/api/v1/notifications`, `/api/v1/profile` | Đã đăng nhập | Đọc/đánh dấu đã đọc thông báo; cập nhật thông tin tài khoản cá nhân |

---

## 5. Sự kiện & Thông báo nội bộ (In-App Notifications)

Hiện tại hệ thống chưa dùng Message Queue/WebSocket rời mà ghi nhận trực tiếp bảng `Notification` và `AuditLog` trong cùng transaction DB để đảm bảo nhất quán (tương đương Outbox đồng bộ):
- Khi Buyer gửi yêu cầu (`submit`) → tạo `Notification` cho từng chủ xưởng được mời.
- Khi Artisan gửi báo giá (`bid`) → tạo `Notification` cho Buyer.
- Khi Buyer chốt phân bổ (`accept`) → tạo `Notification` cho các xưởng được chọn.
- Khi Admin duyệt/từ chối/tạm ngừng xưởng → tạo `Notification` cho chủ xưởng và ghi `AuditLog`.

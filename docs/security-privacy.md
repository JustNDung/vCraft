# Chính sách Bảo mật & Quyền riêng tư Dữ liệu (Security & Data Privacy Policy)

Tài liệu quy định cơ chế phân quyền (RBAC/Ownership), bảo vệ dữ liệu nhạy cảm (PII), nhật ký kiểm toán (Audit Log) và quản lý bí mật (Secrets) trong dự án **vCraft**.

---

## 1. Phân quyền theo vai trò & Quyền sở hữu (RBAC & Ownership)

Mọi yêu cầu API đều được kiểm tra tập trung ở tầng **Service** (`src/services/`), không tin cậy dữ liệu vai trò gửi từ client.

| Tài nguyên / Hành động | `GUEST` | `BUYER` | `ARTISAN` (`PENDING`/`REJECTED`) | `ARTISAN` (`APPROVED`) | `ADMIN` |
|---|---|---|---|---|---|
| Xem triển lãm, bản đồ, tin tức, truy xuất QR công khai | Đọc | Đọc | Đọc | Đọc | Đọc |
| Tạo / Sửa / Hủy / Chốt `QuoteRequest` | — | Chỉ đơn của mình | — | — | Xem & Đề xuất (`proposal`), không chốt thay |
| Xem lời mời & Gửi `Bid` | — | — | — | Chỉ đơn được mời | Xem |
| Cập nhật tiến độ `FulfillmentAllocation` (`start`/`dispatch`) | — | — | Chỉ cam kết cũ (nếu `SUSPENDED`) | Chỉ phân bổ của xưởng mình | Xem |
| Xác nhận nhận hàng (`receive`) | — | Chỉ đơn của mình | — | — | — |
| Quản lý Sản phẩm & Lô sản xuất / QR | — | — | Chỉ xem/sửa hồ sơ | Chỉ của xưởng mình | Xem |
| Duyệt / Từ chối / Tạm ngừng xưởng, Quản lý Danh mục & Tin tức | — | — | — | — | Toàn quyền |
| Xem `AuditLog` | — | — | — | — | Toàn quyền |

---

## 2. Kiểm soát truy cập tệp đính kèm & Dữ liệu nhạy cảm (PII)

- **Phân loại tệp (`MediaAsset.private`):**
  - Toàn bộ tệp tải lên lưu tại `STORAGE_DIR` nằm **ngoài** thư mục `public/`, không thể truy cập trực tiếp bằng đường dẫn tĩnh.
  - Ảnh riêng tư (`private = true`: tài liệu xác minh xưởng, ảnh tham chiếu yêu cầu báo giá) chỉ được trả về qua `/api/v1/media/:id` cho **chủ sở hữu**, **Admin**, hoặc **nghệ nhân được mời vào đúng yêu cầu báo giá đó**. Người khác nhận `HTTP 403`.
- **Che & Giới hạn dữ liệu cá nhân (PII):**
  - Mật khẩu băm bằng `scrypt`, không bao giờ trả về trong bất kỳ response API nào.
  - Thông tin liên hệ (`contactName`, `contactPhone`, `email`) của Buyer trong `QuoteRequest` chỉ hiển thị cho chính Buyer, Admin và các xưởng được mời; không lộ ra API công khai.
  - Khi gặp lỗi quyền truy cập (`401`/`403`/`404`), giao diện client lập tức xóa/ẩn dữ liệu riêng tư đang lưu trong cache.
- **Chống XSS & Injection:**
  - Nội dung tin tức cộng đồng được render bằng component React escape HTML an toàn (`src/components/rich-text.tsx`), không dùng `dangerouslySetInnerHTML` với dữ liệu thô.
  - Mọi truy vấn DB đi qua Prisma ORM (parameterized queries), chặn SQL Injection.

---

## 3. Nhật ký Kiểm toán (Audit Log)

Bảng `AuditLog` ghi nhận các thao tác nhạy cảm theo nguyên tắc **chỉ ghi thêm (append-only)**:
- Admin duyệt (`APPROVED`), từ chối (`REJECTED`) hoặc tạm ngừng (`SUSPENDED`) hồ sơ xưởng.
- Nghệ nhân hiệu chỉnh thông tin mốc của lô sản xuất đã công bố (lưu giá trị trước và sau trong `details` JSON, nằm trong cùng DB transaction).
- Các chuyển trạng thái quan trọng của `QuoteRequest` và `FulfillmentAllocation`.

---

## 4. Quản lý Secret & Môi trường

- **Không hardcode secret:** `BETTER_AUTH_SECRET`, `DATABASE_URL` chỉ đọc từ biến môi trường; `.env` nằm trong `.gitignore`.
- **Build Docker an toàn:** Quá trình build image dùng secret ngẫu nhiên tạm thời trong bộ nhớ để thu thập route và **không** ghi vào `ENV` của Docker image. Runtime bắt buộc nạp `BETTER_AUTH_SECRET` (>= 32 ký tự ngẫu nhiên) từ môi trường triển khai.
- **Bảo vệ lệnh phá hủy dữ liệu:** `db:seed`, `db:refresh-exhibition`, và `db:reset` đều kiểm tra cờ `DEMO_SEED=true` và chặn chạy trên môi trường `production`.

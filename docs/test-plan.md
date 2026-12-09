# Kế hoạch Kiểm thử & Tiêu chí Nghiệm thu (Test Plan & Test Cases)

Tài liệu mô tả chiến lược kiểm thử (Unit, API/DB Integration, E2E Browser), dữ liệu test giả lập và quy trình chạy regression trước khi merge cho dự án **vCraft**.

---

## 1. Chiến lược kiểm thử 3 tầng

| Tầng kiểm thử | Công cụ | Lệnh chạy | Mục tiêu chính |
|---|---|---|---|
| **Static Check** | TypeScript (`tsc`) | `npm.cmd run typecheck` | Đảm bảo không lỗi kiểu dữ liệu toàn dự án |
| **Unit & API/DB Integration** | Vitest + PostgreSQL thật (schema cô lập) | `npm.cmd test` | Kiểm tra nghiệp vụ, RBAC/ownership, transaction `Serializable`, concurrency, ràng buộc DB, upload ảnh |
| **E2E Browser & Responsive** | Playwright + Google Chrome | `npm.cmd run test:e2e` | Kiểm tra luồng người dùng đầu-cuối, giao diện 390/768/1440 px, bảo mật HTTP/CSRF/cookie, phục hồi lỗi mạng |
| **Docker Persistence** | Docker Compose + Verification script | `npm.cmd run verify:docker` | Kiểm tra dữ liệu, session, hash ảnh/QR và quyền ảnh riêng tư sau khi restart cả App và DB |

---

## 2. Tiêu chí nghiệm thu & Bộ Test Cases cốt lõi

### 2.1. Xác thực, Phân quyền & Bảo mật
- **TC-AUTH-01:** Đăng ký Buyer thành công; đăng nhập sinh cookie `HttpOnly`, `SameSite=Lax`; đăng xuất vô hiệu hóa ngay token cũ.
- **TC-AUTH-02:** Request ghi có `Origin` lạ bị từ chối (CSRF).
- **TC-RBAC-01:** Khách chưa đăng nhập hoặc người không liên quan truy cập ảnh `private` (tài liệu duyệt xưởng / ảnh tham chiếu báo giá) nhận `HTTP 403`.
- **TC-RBAC-02:** Xưởng `PENDING` / `REJECTED` không thể công bố sản phẩm, lô sản xuất hoặc gửi báo giá. Xưởng `SUSPENDED` vẫn xem/xử lý được phân bổ cũ nhưng không công bố mới.

### 2.2. Nhật ký Sản xuất & Truy xuất Nguồn gốc (QR Code)
- **TC-QR-01:** Nghệ nhân tạo lô, thêm chuỗi mốc kèm ảnh, công bố lô → `GET /api/v1/qr/:id` trả ảnh PNG hợp lệ.
- **TC-QR-02:** Khách ẩn danh mở `/truy-xuat/[code]` xem đủ câu chuyện xưởng, mốc thời gian (giờ Việt Nam `UTC+7`) và ảnh công đoạn. Lô chưa công bố trả `404` với khách ẩn danh.
- **TC-QR-03:** Hiệu chỉnh mốc của lô đã công bố tạo bản ghi `AuditLog` chứa giá trị trước/sau trong cùng transaction.

### 2.3. Luồng Yêu cầu Báo giá & Điều phối đa xưởng (Concurrency)
- **TC-QT-01:** Buyer tạo nháp 4 bước và gửi (`DRAFT -> SENT`) → hệ thống tự động mời các xưởng `APPROVED` đúng chuyên môn, không mời trùng.
- **TC-QT-02:** Hai xưởng cùng gửi báo giá trước hạn (`SENT -> BIDDING`); gửi sau `biddingDeadline` bị từ chối.
- **TC-QT-03:** Buyer chốt phân bổ cho 2 xưởng (VD: 60% / 40% tổng 5.000 sản phẩm) → tổng phân bổ sai hoặc vượt số lượng chào giá bị chặn cả ở UI và Server.
- **TC-QT-04 (Concurrency & Idempotency):** Hai request chốt đồng thời hoặc sửa báo giá cạnh tranh với chốt → transaction `Serializable` trả `HTTP 409` cho request xung đột; gửi lại cùng `idempotencyKey` khi mất mạng không tạo phân bổ trùng.
- **TC-QT-05 (Fulfillment):** Xưởng chuyển `ALLOCATED -> IN_PRODUCTION -> DISPATCHED` (chỉ được gửi khi lô gắn kèm đủ số lượng) → Buyer xác nhận `DELIVERED` từng phân bổ → `QuoteRequest` chỉ chuyển `DELIVERED` khi tất cả phân bổ đã nhận đủ.

### 2.4. Bản đồ số & Đa phương tiện
- **TC-MAP-01:** `/ban-do` hiển thị đủ ghim xưởng `APPROVED`, lọc xưởng đang mở cửa/trải nghiệm hoạt động đúng; click Pin mở popup không bị reset khi đồng hồ cập nhật.
- **TC-MEDIA-01:** Upload nhiều ảnh hợp lệ được chuyển sang WebP + thumbnail; upload file giả mạo ảnh (sai magic bytes) bị `sharp` từ chối (`400`).

---

## 3. Dữ liệu test giả lập & Cô lập môi trường

- **Cô lập DB:** Mỗi lần chạy `npm.cmd test` hoặc `npm.cmd run test:e2e`, runner tự tạo một schema PostgreSQL riêng và thư mục `storage` tạm, chạy 2 migration thật, thực thi test rồi tự động dọn dẹp sau khi kết thúc — không làm bẩn dữ liệu dev.
- **Dữ liệu giả lập:** Dùng fixture riêng trong `tests/` (bao gồm fixture 105 yêu cầu / 55 thông báo để kiểm thử phân trang phía máy chủ) và bộ seed minh họa (`DEMO_SEED=true`).

---

## 4. Quy trình chạy Regression trước khi Merge vào `main`

Mọi PR trước khi merge bắt buộc vượt qua chuỗi lệnh sau (yêu cầu PostgreSQL cục bộ đang chạy):

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run test:e2e
npm.cmd run build
```

Chi tiết kết quả kiểm chứng thực tế của từng giai đoạn được lưu tại [VALIDATION.md](../VALIDATION.md).

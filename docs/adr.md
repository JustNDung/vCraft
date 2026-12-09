# Bản ghi Quyết định Kiến trúc (ADR — Architecture Decision Records)

Tài liệu ghi lại ngắn gọn các quyết định công nghệ và thiết kế cốt lõi của **vCraft** nhằm giữ sự thống nhất trong nhóm và làm căn cứ giải trình khi vấn đáp.

---

## ADR-001: Chọn kiến trúc Modular Monolith với Next.js 16 (App Router)
- **Bối cảnh:** Nhóm gồm 3 sinh viên thực hiện bài tập lớn trong 1 học kỳ, cần cả SEO/SSR cho trang Triển lãm số & Truy xuất QR lẫn REST API nghiệp vụ phức tạp.
- **Quyết định:** Sử dụng **Next.js 16 (App Router) + TypeScript** theo mô hình Modular Monolith, tách lớp rõ ràng (`app` / `components` / `services` / `persistence` / `storage`).
- **Lý do:** Giảm chi phí vận hành và đồng bộ schema (dùng chung Zod & TypeScript types giữa frontend và backend), triển khai gọn trong 1 container app, nhưng vẫn dễ tách microservice sau này vì `services/` không phụ thuộc HTTP layer.
- **Đánh đổi:** Giới hạn scale ngang nếu dùng local disk storage và in-memory rate limit (đã ghi rõ trong tài liệu vận hành).

---

## ADR-002: Chọn PostgreSQL + Prisma ORM và Transaction `Serializable`
- **Bối cảnh:** Luồng Yêu cầu báo giá & Điều phối đa xưởng đòi hỏi ràng buộc chặt (tổng phân bổ = tổng yêu cầu, 1 xưởng 1 báo giá, chống chốt trùng hoặc chốt trên giá vừa bị sửa).
- **Quyết định:** Dùng **PostgreSQL 17** kết hợp **Prisma ORM**, bổ sung `CHECK` / `UNIQUE` constraints và đóng gói thao tác chốt/sửa báo giá trong transaction `Serializable` kèm row-level locking và `version` + `acceptanceKey`.
- **Lý do:** Đảm bảo tính toàn vẹn ACID tuyệt đối tại tầng DB, tránh các lỗi race condition mà NoSQL hoặc kiểm tra thuần ở tầng ứng dụng khó đảm bảo.

---

## ADR-003: Chọn Better Auth (Session Database + scrypt) thay vì Stateless JWT
- **Bối cảnh:** Hệ thống có 3 vai trò (`BUYER`, `ARTISAN`, `ADMIN`), cần thu hồi phiên ngay khi đăng xuất hoặc khi tài khoản/xưởng bị tạm ngừng.
- **Quyết định:** Dùng **Better Auth** với session lưu trong bảng `Session`, cookie `HttpOnly` + `SameSite=Lax`, băm mật khẩu bằng `scrypt` và kiểm tra CSRF theo `Origin`.
- **Lý do:** Cho phép vô hiệu hóa phiên ngay lập tức (revocation) khi logout, tránh rủi ro lộ token trong `localStorage` (XSS).

---

## ADR-004: Chọn Leaflet + OpenStreetMap cho Bản đồ số Làng nghề
- **Bối cảnh:** Đề bài yêu cầu hiển thị bản đồ làng nghề với các ghim tọa độ `(Latitude, Longitude)` và popup thông tin xưởng.
- **Quyết định:** Dùng **Leaflet** (`react-leaflet`) với dữ liệu nền **OpenStreetMap**.
- **Lý do:** Mã nguồn mở, miễn phí hoàn toàn, không yêu cầu thẻ tín dụng/API key trả phí như Google Maps API, dễ tùy biến popup và bộ lọc trạng thái mở cửa theo thời gian thực (`UTC+7`).

---

## ADR-005: Xử lý ảnh bằng Sharp và lưu trữ ngoài `public/`
- **Bối cảnh:** Sản phẩm thủ công mỹ nghệ cần nhiều ảnh chất lượng cao, đồng thời có ảnh riêng tư (giấy tờ duyệt xưởng, ảnh tham chiếu đơn hàng sỉ).
- **Quyết định:** Xác minh và nén ảnh sang **WebP** kèm thumbnail bằng **Sharp** ở Backend; lưu file vào thư mục `STORAGE_DIR` nằm **ngoài** `public/`, phục vụ qua `/api/v1/media/:id`.
- **Lý do:** Giảm mạnh dung lượng tải trang catalog, chặn upload file giả mạo ảnh, và kiểm soát chặt quyền truy cập đối với ảnh riêng tư (`403` cho người không có quyền).

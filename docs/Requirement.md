# Đặc tả Yêu cầu Sản phẩm (SRS — Software Requirements Specification)

**Dự án:** vCraft — *Tinh hoa làng nghề, muôn phương lan tỏa*  
**Học phần:** INT3306 — Phát triển ứng dụng web (Fall 2026)  
**Làng nghề lựa chọn:** Làng gốm truyền thống **Bát Tràng**  

---

## 1. Bài toán & Mục tiêu

Các làng nghề truyền thống (như Gốm Bát Tràng) gặp ba rào cản lớn khi chuyển đổi số:
1. **Thiếu bản sắc & minh bạch nguồn gốc:** Bán lẻ trên sàn thương mại điện tử thông thường không kể được câu chuyện gia đình nghệ nhân và quy trình chế tác thủ công, dẫn đến nguy cơ hàng nhái trà trộn.
2. **Khó kết nối khách tham quan với xưởng mở cửa:** Du khách khó biết xưởng nào đang mở cửa đón khách tham quan, trải nghiệm làm gốm tại thời điểm hiện tại.
3. **Khó điều phối đơn hàng sỉ quy mô lớn:** Một hộ nghệ nhân đơn lẻ không đủ công suất đáp ứng đơn hàng hàng nghìn sản phẩm (VD: 5.000 cốc in logo trường ĐH Công nghệ trong 1 tháng); Ban quản lý (BQL) cần công cụ mời chào giá minh bạch và chia nhỏ đơn hàng cho nhiều hộ cùng thực hiện.

**vCraft** giải quyết bài toán trên bằng một **Triển lãm số** kết hợp **Truy xuất nguồn gốc qua mã QR**, **Bản đồ số làng nghề** và **Hệ thống Yêu cầu Báo giá & Điều phối đơn hàng sỉ (Quotation State Machine)**.

---

## 2. Đối tượng người dùng (Roles)

| Vai trò | Mã vai trò | Mô tả |
|---|---|---|
| **Khách tham quan (Ẩn danh)** | `GUEST` | Xem triển lãm số, sản phẩm, hồ sơ xưởng, bản đồ làng nghề, tin tức cộng đồng và quét mã QR truy xuất nguồn gốc lô sản phẩm. |
| **Khách hàng / Khách mua sỉ** | `BUYER` | Đăng ký tài khoản, tạo Yêu cầu báo giá (Quote Request), so sánh báo giá từ nhiều xưởng, chốt phân bổ đơn hàng và xác nhận nhận hàng. |
| **Hộ gia đình / Nghệ nhân** | `ARTISAN` | Đăng ký hồ sơ xưởng (chờ BQL duyệt), quản lý câu chuyện xưởng/chứng nhận/giờ mở cửa, đăng sản phẩm, ghi Nhật ký lô sản xuất & sinh QR, gửi báo giá và cập nhật tiến độ đơn được phân bổ. |
| **Quản trị viên (BQL / Hội làng nghề)** | `ADMIN` | Kiểm duyệt/từ chối/tạm ngừng hồ sơ hộ nghệ nhân, quản lý danh mục nghề, quản lý tin tức cộng đồng, điều phối bổ sung lời mời báo giá và đề xuất phương án phân bổ, xem nhật ký hệ thống (Audit Log). |

---

## 3. Phạm vi sản phẩm (Scope)

### 3.1. Trong phạm vi (In-scope)
- Triển lãm số sản phẩm thủ công theo Hộ gia đình và Phân loại, hỗ trợ tìm kiếm, lọc, sắp xếp và phân trang.
- Hồ sơ xưởng nghệ nhân (câu chuyện, ảnh xưởng, chứng nhận chất lượng, lịch mở cửa, trạng thái tham quan/trải nghiệm).
- Bản đồ số làng nghề (Leaflet + OpenStreetMap) hiển thị ghim (Pins) tọa độ xưởng, lọc xưởng đang mở cửa/nhận trải nghiệm và popup thông tin vắn tắt.
- Nhật ký sản xuất theo lô (Production Batch & Milestones) kèm ảnh chứng minh và tự động sinh **Mã QR** trỏ tới trang Landing Page truy xuất nguồn gốc công khai.
- Luồng Yêu cầu báo giá & Điều phối đơn hàng sỉ (`DRAFT -> SENT -> BIDDING -> ACCEPTED -> IN_PRODUCTION -> DELIVERED` / `CANCELLED`), hỗ trợ chia đơn cho nhiều xưởng cùng thực hiện (`FulfillmentAllocation`).
- Kiểm duyệt hộ nghệ nhân (`PENDING -> APPROVED / REJECTED / SUSPENDED`) và Quản lý tin tức cộng đồng bởi Admin.
- Upload nhiều ảnh, xác minh định dạng và tối ưu hóa kích thước/WebP bằng `sharp` ở Backend.

### 3.2. Ngoài phạm vi (Out-of-scope)
- Cổng thanh toán trực tuyến (VNPay, Momo, thẻ tín dụng) và kế toán/hóa đơn điện tử.
- Tích hợp đơn vị vận chuyển thời gian thực (GHN, GHTK) và tính phí ship tự động.
- Gửi email/SMS thật ra ngoài mạng (thay bằng hệ thống Thông báo nội bộ trong ứng dụng).
- Chat thời gian thực (WebSocket) giữa Buyer và Artisan.

---

## 4. Yêu cầu chức năng (Functional Requirements — FR)

### FR-01: Xác thực & Phân quyền
- Đăng ký tài khoản `BUYER`, đăng nhập/đăng xuất bằng email & mật khẩu (session database).
- Đăng ký hồ sơ hộ nghệ nhân (`ARTISAN`) ở trạng thái `PENDING`; chỉ xưởng `APPROVED` mới được công bố sản phẩm/lô công khai và tham gia báo giá mới.

### FR-02: Triển lãm số & Danh mục sản phẩm
- Xem trang chủ giới thiệu làng nghề, xưởng nổi bật, tin tức cộng đồng.
- Tìm kiếm, lọc theo danh mục, xưởng, khoảng giá, sắp xếp và phân trang danh mục sản phẩm.
- Xem chi tiết sản phẩm gồm bộ ảnh tối ưu, thông số (chất liệu, men, kích thước, thời gian chế tác), liên kết xưởng, lô sản xuất công khai và nút tạo yêu cầu báo giá điền sẵn.

### FR-03: Hồ sơ xưởng & Bản đồ số Làng nghề
- Nghệ nhân cập nhật thông tin xưởng, lịch sử gia đình, tọa độ (Latitude, Longitude), giờ mở cửa theo thứ, cờ đón tham quan/trải nghiệm, ảnh xưởng và chứng nhận.
- Bản đồ tương tác hiển thị các ghim xưởng theo tọa độ; click vào ghim hiển thị popup vắn tắt (tên xưởng, nghệ nhân, trạng thái mở cửa hiện tại theo múi giờ Việt Nam `UTC+7`, nút xem chi tiết).

### FR-04: Nhật ký Sản xuất & Truy xuất Nguồn gốc (QR Code)
- Nghệ nhân tạo lô sản xuất (`ProductionBatch`) gắn với sản phẩm (và phân bổ đơn hàng nếu có), ghi nhận chuỗi mốc thời gian (`ProductionMilestone`: nhào đất → tạo hình → phơi mộc → tráng men → nung lò → thành phẩm) kèm ảnh chứng minh.
- Hệ thống tự động sinh mã công khai (`publicCode`) và hình ảnh **Mã QR** (PNG tải về/in nhãn) cho từng lô.
- Khách quét QR (không cần đăng nhập) mở trang `/truy-xuat/[code]` xem toàn bộ câu chuyện xưởng và dòng thời gian chế tác của lô. Mọi chỉnh sửa mốc sau khi công bố đều ghi Audit Log.

### FR-05: Luồng Yêu cầu Báo giá & Điều phối đơn (Quotation State Machine)
- **Tạo & Gửi (`DRAFT -> SENT`):** Buyer tạo nháp yêu cầu báo giá (quy cách, số lượng, hạn báo giá, ngày giao mong muốn, ảnh tham chiếu), sau đó gửi đi; hệ thống tự động ghép và tạo lời mời (`QuoteInvitation`) tới các xưởng `APPROVED` có chuyên môn phù hợp (không mời trùng).
- **Chào giá (`SENT -> BIDDING`):** Xưởng được mời gửi/cập nhật báo giá (`Bid`: số lượng đáp ứng, đơn giá, ngày hoàn thành, ghi chú) trước hạn báo giá.
- **Điều phối bởi BQL (Admin):** Admin có thể mời thêm xưởng phù hợp hoặc lưu phương án đề xuất phân bổ (`proposal`) để hỗ trợ Buyer (chỉ Buyer mới có quyền chốt cuối cùng).
- **Chốt phân bổ (`BIDDING -> ACCEPTED`):** Buyer so sánh báo giá, phân bổ số lượng cho một hoặc nhiều xưởng (tổng phân bổ phải bằng đúng tổng số lượng yêu cầu, từng xưởng không vượt quá số lượng đã chào giá, đáp ứng hạn giao). Thao tác chốt dùng khóa hàng (`Serializable`) và idempotency key để chống xung đột/chốt trùng.
- **Sản xuất & Giao nhận (`ACCEPTED -> IN_PRODUCTION -> DELIVERED`):** Từng xưởng cập nhật trạng thái phân bổ (`ALLOCATED -> IN_PRODUCTION -> DISPATCHED`), gắn lô sản xuất hoàn thành đủ số lượng; Buyer xác nhận đã nhận (`DELIVERED`) từng phân bổ. Yêu cầu báo giá chỉ chuyển sang `DELIVERED` khi toàn bộ phân bổ đã nhận đủ.
- **Hủy (`CANCELLED`):** Buyer có thể hủy yêu cầu trước khi chốt.

### FR-06: Quản trị cộng đồng (Admin)
- Duyệt (`APPROVED`), từ chối (`REJECTED`) hoặc tạm ngừng (`SUSPENDED`) hồ sơ xưởng; xưởng bị tạm ngừng vẫn xử lý được cam kết cũ nhưng không công bố mới.
- Quản lý danh mục sản phẩm (CRUD) và tin tức cộng đồng (giá nguyên vật liệu, lịch cúp điện, chính sách hỗ trợ) với trạng thái nháp/công bố/lưu trữ/ghim.
- Xem nhật ký kiểm toán (`AuditLog`) các thao tác quan trọng.

### FR-07: Xử lý Đa phương tiện (Upload & Image Optimization)
- Hỗ trợ tải lên nhiều ảnh cùng lúc (multipart/form-data), giới hạn số lượng và dung lượng cấu hình qua `.env`.
- Xác minh nội dung ảnh thật (magic bytes / metadata) bằng `sharp`, tự động resize và chuyển đổi sang định dạng **WebP** kèm ảnh thumbnail.
- Hỗ trợ ảnh công khai và ảnh riêng tư (tài liệu duyệt xưởng, ảnh tham chiếu yêu cầu báo giá) kiểm soát quyền truy cập qua API.

---

## 5. Yêu cầu phi chức năng (Non-Functional Requirements — NFR)

| Nhóm | Yêu cầu cụ thể |
|---|---|
| **Bảo mật** | Mật khẩu băm bằng `scrypt` (Better Auth); cookie phiên `HttpOnly`, `SameSite=Lax`; kiểm tra CSRF theo `Origin`; kiểm tra RBAC và quyền sở hữu (Ownership) ở tầng Service cho mọi API; ảnh riêng tư lưu ngoài `public/` và kiểm tra quyền trước khi trả file; escape HTML khi render tin tức. |
| **Hiệu năng** | Tối ưu ảnh sang WebP + thumbnail ở Backend; phân trang phía máy chủ (12 sản phẩm/trang ở catalog, 10 bản ghi/trang ở danh sách quản trị); sử dụng index DB cho các truy vấn lọc phổ biến. |
| **Độ tin cậy & Toàn vẹn dữ liệu** | Thao tác chốt báo giá và sửa báo giá dùng transaction `Serializable` kết hợp row-level locking và `version` (optimistic locking) + `acceptanceKey` (idempotency), trả `HTTP 409` khi có xung đột; ràng buộc `UNIQUE` và `CHECK` ở PostgreSQL. |
| **Logging & Audit** | Ghi `AuditLog` cho các hành động duyệt/tạm ngừng xưởng, hiệu chỉnh mốc lô đã công bố, chốt phân bổ, thay đổi trạng thái đơn hàng. |
| **Khả năng sử dụng (UX/Responsive)** | Giao diện tập trung hình ảnh (Image-centric), tiếng Việt chuẩn, định dạng tiền tệ VND và múi giờ Việt Nam (`UTC+7`), hiển thị tốt trên 390px (mobile), 768px (tablet), 1440px (desktop). |

---

## 6. Danh sách Use Case chính

| Mã UC | Tên Use Case | Tác nhân | Tóm tắt luồng chính |
|---|---|---|---|
| `UC-01` | Xem triển lãm & lọc sản phẩm | Guest / Buyer | Duyệt `/san-pham`, tìm kiếm/lọc theo danh mục, xưởng, giá và xem chi tiết sản phẩm. |
| `UC-02` | Khám phá bản đồ làng nghề | Guest / Buyer | Mở `/ban-do`, lọc xưởng đang mở cửa/nhận trải nghiệm, click Pin xem popup và đi tới hồ sơ xưởng. |
| `UC-03` | Quét QR truy xuất nguồn gốc | Guest / Buyer | Quét mã QR trên sản phẩm → mở `/truy-xuat/[code]` xem thông tin xưởng và toàn bộ mốc sản xuất kèm ảnh. |
| `UC-04` | Đăng ký & Duyệt hộ nghệ nhân | Artisan, Admin | Nghệ nhân nộp hồ sơ xưởng + tài liệu → Admin kiểm tra và duyệt (`APPROVED`) hoặc từ chối (`REJECTED`). |
| `UC-05` | Tạo lô sản xuất & sinh QR | Artisan | Nghệ nhân tạo lô, thêm các mốc công đoạn kèm ảnh → công bố lô → tải/in mã QR PNG. |
| `UC-06` | Tạo yêu cầu & Chào giá sỉ | Buyer, Artisan | Buyer tạo & gửi Quote Request → hệ thống mời xưởng phù hợp → các xưởng gửi Bid trước hạn. |
| `UC-07` | Chốt phân bổ đa xưởng | Buyer, Admin | (Tùy chọn) Admin đề xuất phân bổ → Buyer so sánh Bid, nhập số lượng phân bổ từng xưởng → chốt nguyên tử (`ACCEPTED`). |
| `UC-08` | Thực hiện & Giao nhận đơn | Artisan, Buyer | Xưởng cập nhật `IN_PRODUCTION`, gắn lô hoàn thành, gửi hàng (`DISPATCHED`) → Buyer xác nhận nhận (`DELIVERED`). |
| `UC-09` | Quản lý tin tức cộng đồng | Admin, Guest | Admin soạn và công bố tin tức cộng đồng → người dùng xem tại `/tin-tuc/[slug]`. |

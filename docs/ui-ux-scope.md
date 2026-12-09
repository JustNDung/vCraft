# Phạm vi Giao diện, Menu & Luồng Người dùng (UI/UX & Menu Scope)

Tài liệu mô tả sơ đồ màn hình theo từng vai trò, các luồng người dùng cốt lõi (User Flows) và trạng thái triển khai thực tế của **vCraft**.

---

## 1. Sơ đồ màn hình & Menu theo vai trò

### 1.1. Khu vực Công khai (Guest / Mọi vai trò)

| Đường dẫn (Route) | Tên màn hình | Mục đích chính | Trạng thái |
|---|---|---|---|
| `/` | Trang chủ Triển lãm | Giới thiệu làng nghề Bát Tràng, xưởng nổi bật, tin tức mới, lối tắt bản đồ & QR | Đã xong |
| `/san-pham` | Danh mục sản phẩm | Tìm kiếm, lọc (danh mục, xưởng, giá), sắp xếp, phân trang | Đã xong |
| `/san-pham/[slug]` | Chi tiết sản phẩm | Bộ ảnh + Lightbox viewer, thông số, xưởng, lô công khai, nút Yêu cầu báo giá | Đã xong |
| `/xuong` | Danh sách xưởng | Danh sách các hộ nghệ nhân đã được BQL duyệt | Đã xong |
| `/xuong/[slug]` | Hồ sơ xưởng | Câu chuyện gia đình, ảnh xưởng, giờ mở cửa, chứng nhận, sản phẩm của xưởng | Đã xong |
| `/ban-do` | Bản đồ số làng nghề | Bản đồ Leaflet + Pin tọa độ xưởng, bộ lọc mở cửa/trải nghiệm, popup vắn tắt | Đã xong |
| `/truy-xuat/[code]` | Truy xuất nguồn gốc (QR) | Landing page công khai kể quy trình từng mốc của lô sản phẩm | Đã xong |
| `/tin-tuc/[slug]` | Chi tiết tin cộng đồng | Thông báo giá nguyên liệu, lịch cúp điện, chính sách hỗ trợ | Đã xong |
| `/nguon-anh` | Nguồn ảnh & Giấy phép | Công khai tác giả và giấy phép ảnh triển lãm minh họa | Đã xong |
| `/dang-nhap`, `/dang-ky` | Đăng nhập / Đăng ký Buyer | Xác thực tài khoản người dùng | Đã xong |
| `/dang-ky-nghe-nhan` | Đăng ký hộ nghệ nhân | Nộp hồ sơ xưởng mới kèm tài liệu xác minh | Đã xong |

### 1.2. Không gian Khách hàng (Buyer — `/tai-khoan/*`)

| Đường dẫn (Route) | Tên màn hình | Mục đích chính | Trạng thái |
|---|---|---|---|
| `/tai-khoan` | Tổng quan tài khoản | Thống kê yêu cầu báo giá, cam kết gần nhất, thông báo chưa đọc | Đã xong |
| `/tai-khoan/yeu-cau-bao-gia` | Danh sách yêu cầu báo giá | Quản lý nháp, yêu cầu đã gửi, đang chào giá, đang sản xuất, hoàn tất | Đã xong |
| `/tai-khoan/yeu-cau-bao-gia/[id]` | Chi tiết & Chốt báo giá | So sánh báo giá, nhập số lượng phân bổ nhiều xưởng, xác nhận chốt, xác nhận nhận hàng | Đã xong |

### 1.3. Không gian Hộ gia đình / Nghệ nhân (Artisan — `/nghe-nhan/*`)

| Đường dẫn (Route) | Tên màn hình | Mục đích chính | Trạng thái |
|---|---|---|---|
| `/nghe-nhan` | Tổng quan xưởng | Trạng thái duyệt, lời mời báo giá còn hạn, đơn đang thực hiện, thông báo | Đã xong |
| `/nghe-nhan/ho-so-xuong` | Hồ sơ xưởng | Cập nhật câu chuyện, tọa độ bản đồ, giờ mở cửa, ảnh xưởng, chứng nhận | Đã xong |
| `/nghe-nhan/san-pham` | Quản lý sản phẩm | Tạo, sửa, công bố/ẩn sản phẩm và bộ ảnh | Đã xong |
| `/nghe-nhan/lo-san-xuat/[id]` | Nhật ký lô & Mã QR | Tạo lô, thêm/sửa mốc công đoạn kèm ảnh, công bố lô, tải/in mã QR PNG | Đã xong |
| `/nghe-nhan/bao-gia` | Lời mời & Chào giá | Xem quy cách yêu cầu sỉ, ảnh tham chiếu, gửi/cập nhật báo giá trước hạn | Đã xong |
| `/nghe-nhan/don-duoc-phan-bo` | Đơn được phân bổ | Cập nhật trạng thái sản xuất, gắn lô hoàn thành, báo gửi hàng (`DISPATCHED`) | Đã xong |

### 1.4. Không gian Quản trị viên (Admin — `/quan-tri/*`)

| Đường dẫn (Route) | Tên màn hình | Mục đích chính | Trạng thái |
|---|---|---|---|
| `/quan-tri` | Bảng điều khiển BQL | Tổng quan số liệu làng nghề, hồ sơ chờ duyệt, hàng đợi điều phối | Đã xong |
| `/quan-tri/nghe-nhan` | Kiểm duyệt nghệ nhân | Xem tài liệu xác minh, duyệt (`APPROVED`), từ chối (`REJECTED`), tạm ngừng (`SUSPENDED`) | Đã xong |
| `/quan-tri/yeu-cau-bao-gia/[id]` | Điều phối đơn hàng sỉ | Mời thêm xưởng phù hợp, tạo đề xuất phương án phân bổ (`proposal`) | Đã xong |
| `/quan-tri/danh-muc` | Quản lý danh mục | Thêm/sửa/ẩn danh mục sản phẩm | Đã xong |
| `/quan-tri/tin-tuc` | Quản lý tin cộng đồng | Tạo/sửa/công bố/ghim/lưu trữ tin tức làng nghề | Đã xong |
| `/quan-tri/nhat-ky` | Nhật ký hệ thống (Audit) | Tra cứu lịch sử thao tác quan trọng | Đã xong |

---

## 2. Luồng người dùng cốt lõi (User Flows)

### Luồng 1: Truy xuất nguồn gốc qua mã QR
```mermaid
flowchart LR
    A[Nghệ nhân tạo lô sản xuất] --> B[Thêm các mốc công đoạn + ảnh]
    B --> C[Công bố lô & Tải mã QR PNG]
    C --> D[Khách quét mã QR trên sản phẩm]
    D --> E["Mở /truy-xuat/[code] (Ẩn danh)"]
    E --> F[Xem câu chuyện xưởng & dòng thời gian chế tác]
```

### Luồng 2: Yêu cầu báo giá & Điều phối đa xưởng
```mermaid
flowchart TD
    A[Buyer tạo nháp QuoteRequest 4 bước] --> B[Gửi yêu cầu: SENT]
    B --> C[Hệ thống tự mời xưởng APPROVED đúng chuyên môn]
    C --> D[Admin có thể mời thêm xưởng / đề xuất phân bổ]
    C --> E[Các xưởng gửi Bid trước hạn: BIDDING]
    E --> F[Buyer so sánh Bid & nhập số lượng chia cho từng xưởng]
    F --> G[Xác nhận chốt nguyên tử: ACCEPTED]
    G --> H[Từng xưởng sản xuất & gắn lô: IN_PRODUCTION]
    H --> I[Xưởng giao hàng: DISPATCHED]
    I --> J[Buyer xác nhận nhận từng phân bổ: DELIVERED]
    J --> K[Đủ tất cả phân bổ -> QuoteRequest DELIVERED]
```

### Luồng 3: Khám phá bản đồ làng nghề
```mermaid
flowchart LR
    A[Khách mở /ban-do] --> B[Lọc xưởng đang mở cửa / có trải nghiệm]
    B --> C[Click Pin xưởng trên bản đồ Leaflet]
    C --> D[Xem popup: tên xưởng, trạng thái mở cửa UTC+7]
    D --> E["Đi tới /xuong/[slug] xem chi tiết & sản phẩm"]
```

---

## 3. Ghi chú thiết kế UI/UX
- **Hệ thống màu & Typography:** Phong cách gốm truyền thống (Ivory / Clay / Cobalt), font `Be Vietnam Pro` và `Noto Serif`.
- **Responsive:** Kiểm thử đầy đủ trên 3 kích thước `390px`, `768px`, `1440px` không tràn ngang.
- **Trải nghiệm ảnh:** Gallery có hộp thoại xem ảnh lớn (native dialog), hỗ trợ phím mũi tên/Escape và lazy loading.

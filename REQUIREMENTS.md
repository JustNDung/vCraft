# Ánh xạ yêu cầu

| Nhóm yêu cầu | Route / mã triển khai |
|---|---|
| Trang chủ, câu chuyện gốm, hộ nổi bật, tin, bản đồ, QR | / và src/components/public-pages.tsx |
| Tìm, lọc, giá, sắp xếp, phân trang và URL | /san-pham, services/queries.ts catalog, catalog-filters.tsx |
| Chi tiết, bộ ảnh, thông số, xưởng, lô và yêu cầu điền sẵn | /san-pham/[slug], gallery.tsx, QuoteEditor |
| Hồ sơ, lịch mở cửa, tham quan, trải nghiệm, chuyên môn | /xuong và /xuong/[slug], workshopInclude |
| Bản đồ Leaflet, filter, list/map, popup, tọa độ | /ban-do, components/map.tsx, format.ts isOpen |
| Đăng nhập, session, logout, đăng ký người mua | /dang-nhap, /dang-ky, lib/auth.ts và api/auth |
| Hồ sơ ứng tuyển, bổ sung, duyệt, từ chối, tạm ngừng | /dang-ky-nghe-nhan, /nghe-nhan/ho-so-xuong, /quan-tri/nghe-nhan, services/content.ts |
| Sản phẩm và ảnh xưởng | /nghe-nhan/san-pham, Product/WorkshopMedia, services/content.ts |
| Lô, mốc, thời gian, ảnh, hiệu chỉnh có audit | /nghe-nhan/lo-san-xuat/[id], saveBatch/saveMilestone |
| QR tuyệt đối, PNG tải, nhãn in và truy xuất ẩn danh | /api/v1/qr/[id], /truy-xuat/[code], queries.publicBatch |
| Nháp CRUD, gửi, ghép chuyên môn, chống mời trùng | /tai-khoan/yeu-cau-bao-gia, services/quotes.ts |
| Báo giá, sửa trước hạn, giá cố định, so sánh | /nghe-nhan/bao-gia, BidComparison, quotes.bid |
| Phân bổ nhiều xưởng, tổng đúng, commit nguyên tử | quotes.accept, persistence/transactions.ts, unique constraints |
| Sản xuất, gửi, nhận từng xưởng và hoàn tất chung | /nghe-nhan/don-duoc-phan-bo, transitionAllocation |
| Điều phối thêm, đề xuất quản trị do người mua chốt | /quan-tri/yeu-cau-bao-gia/[id], routeRequest/propose |
| Danh mục, tin CRUD/publish/archive, audit, số liệu | /quan-tri, /quan-tri/danh-muc, /quan-tri/tin-tuc, /quan-tri/nhat-ky |
| Tin cộng đồng và rich text escape | /tin-tuc/[slug], components/rich-text.tsx |
| Upload multipart, nhiều ảnh, bìa/thứ tự/bỏ ảnh | components/forms.tsx UploadControl, services/media.ts |
| Xác minh nội dung ảnh, tối ưu, thumbnail, file riêng tư | Sharp, storage/local.ts, readableMedia |
| Thông báo bền vững, chưa đọc và đánh dấu | Notification, notify, workspace sidebar |
| Tiếng Việt, VND, múi giờ Việt Nam | lib/format.ts, schemas.ts, tất cả giao diện |
| Migrations, seed, Docker và volume | prisma/, compose.yaml, Dockerfile, scripts/local-db.mjs |
| Kiểm thử transaction, concurrency, quyền, truy xuất, upload | tests/business.test.ts |
| Luồng trình diễn và responsive browser | tests/e2e/workflow.spec.ts |

Các danh sách nghiệp vụ hiện có giới hạn 100 bản ghi, thông báo 50 và public catalog 12 sản phẩm mỗi trang. Bộ lọc trên điện thoại dùng disclosure gọn, tin dùng tập cú pháp văn bản an toàn. Các phạm vi này được ghi trong README để đánh giá đúng bản trình diễn.

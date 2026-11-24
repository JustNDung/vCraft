# Kết quả kiểm chứng

## Cập nhật Phase 1 — 24/11/2026

- Quotation form có bốn bước với kiểm tra từng nhóm trường, lựa chọn sản phẩm/xưởng phụ thuộc danh mục và bản xem lại đủ thông tin. Quay lại sửa giữ giá trị đã nhập; bản nháp được ghi sau bước Liên hệ & ảnh, chưa tự lưu các bước chưa hoàn tất.
- Lời mời nghệ nhân hiển thị đủ quy cách, tùy chỉnh, ngân sách, liên hệ, sản phẩm và ảnh tham chiếu. HTTP kiểm tra ảnh thật trả 200 cho nghệ nhân được mời và 403 cho khách ngoài cuộc.
- Hồ sơ PENDING/REJECTED có điều hướng và dữ liệu workspace giới hạn; deep link chức năng sản phẩm trả về trạng thái hồ sơ. Lịch sử cam kết của xưởng tạm ngừng vẫn có thể xem và xử lý theo quyền hiện có.
- Hạn báo giá nhập theo UTC+7, hiển thị giờ Việt Nam; lỗi ngày/hạn/ngân sách và tham chiếu không còn hợp lệ được gắn đúng trường. Mốc truy xuất hiển thị cả giờ sự kiện.
- Sửa lỗi đăng ký tên ngắn không có thông báo; tên trường và mô tả lỗi được liên kết riêng. Browser-local response interception kiểm tra thông báo 429, 503 và mất mạng, không ngụ ý đã gây rate limit thật.
- `npm run test`: 20/20 bài thành công trên schema PostgreSQL riêng. `npm run test:e2e`: 6/6 bài thành công, gồm biểu mẫu nhiều bước, ảnh riêng tư, duyệt nghệ nhân, chào giá, phân bổ hai xưởng, ghi lô/QR, gửi và nhận đủ. Production build và typecheck thành công.
- Hai reviewer độc lập kiểm tra thiết kế và kỹ thuật/accessibility. 21 ảnh Phase 1 ở 390/768/1440 px không tràn ngang; các phát hiện về văn bản tiếng Việt, thông báo chọn loại sản phẩm, nhãn trường và mô tả xưởng tạm ngừng đã sửa và recheck. Ảnh bản xem lại của reviewer dùng fixture chỉ trong trình duyệt; kiểm thử tích hợp ghi/đọc dữ liệu và ảnh thật riêng.
- `npm run check:design` thành công với Python 3.14, Impeccable 0.1.18 và detector không có phát hiện. Dùng UIUX Orchestrator cho điều phối, frontend-design cho so sánh phương án trong hệ thiết kế hiện có, Impeccable clarify/harden cho biểu mẫu và review độc lập.
- Không chạy lại Docker hoặc kiểm tra thiết bị thật trong Phase 1. Kết quả Docker/iPhone ở các mục bên dưới thuộc lần kiểm tra trước. Việc kiểm tra iPhone đã được người dùng yêu cầu dừng. Chưa chứng nhận đầy đủ với trình đọc màn hình.

Các mục bên dưới lưu kết quả kiểm tra trước Phase 1.

Ngày kiểm tra 23/11/2026. PostgreSQL thật, dữ liệu ghi bền vững trong thư mục dự án. Bộ test dùng schema riêng để tạo và dọn dữ liệu.

## Kiểm tra đã thực hiện

- TypeScript chạy thành công bằng npm run typecheck.
- Production build Next.js 16.4.6 chạy thành công, bao gồm kiểm tra TypeScript và tạo route.
- Vitest chạy 17 test thành công sau khi bổ sung migration CHECK constraints. Gồm quyền vai trò và sở hữu, ghép xưởng, lời mời không trùng, báo giá không hợp lệ, tổng phân bổ, atomic acceptance, chốt đồng thời, sửa báo giá cạnh tranh với chốt, version cũ, quá hạn, đề xuất quản trị, production/dispatch/receipt, truy xuất công khai/nháp và upload sai nội dung.
- Playwright đã thực hiện thành công luồng nghệ nhân mới, duyệt, công bố sản phẩm, yêu cầu của người mua, hai báo giá, phân bổ 60/40, tạo lô và ảnh, mở QR ẩn danh, gửi hàng và nhận đủ.
- Browser checks đã duyệt 11 route công khai và ba dashboard ở 390, 768, 1440 px. Các lần kiểm tra sau sửa sidebar không có tràn ngang.
- Fresh rendered review xem homepage, catalog, provenance, tài khoản người mua, hồ sơ nghệ nhân và duyệt nghệ nhân. Các ảnh cuối nằm ở .tools/final-review, gồm contact.png. Review kỹ thuật riêng có 39 snapshot trong .tools/review-b.
- Kiểm tra riêng xác nhận cookie HttpOnly, SameSite Lax, hết hạn 7 ngày, token cũ bị vô hiệu sau logout, private HTTP endpoints từ chối người lạ, CSRF từ chối nguồn bên ngoài.
- npm audit trả 0 vulnerabilities sau khi cập nhật Sharp/Vitest và pin các phụ thuộc CLI.
- PostgreSQL đã được khởi động lại từ thư mục dữ liệu cũ và đọc lại được sản phẩm, yêu cầu, lô và tài khoản. Hai migration deploy thành công trên database sạch trong mỗi bộ test.

## Sửa từ quan sát thực tế

Sửa sidebar mobile để track grid co được và thanh điều hướng cuộn trong phạm vi của nó. Mỗi form/dialog có ID duy nhất. Thêm liên kết lỗi tới trường, focus của skip link, Escape cho menu, chữ input mobile 16 px và viền input có độ tương phản cao hơn. Bộ lọc catalog đóng gọn trên mobile. Ảnh bằng chứng có kích thước và tỷ lệ ổn định. Lỗi mất mạng được diễn đạt bằng tiếng Việt. Cache dữ liệu tài khoản được xóa khi đổi session.

## Thực thi workflow thiết kế

UIUX Orchestrator 1.5.2 được cài project-local bằng CLI chính thức sau dry-run, commit 08363de46ac835c84b3f3f3ae165dc80297ec8e7. Các instruction-driven activations thực tế gồm frontend-design cho concept/art direction và Emil animate cho feedback transitions. Component contract chọn native HTML, các control có state, semantics, focus và reduced motion. Các thư viện giao diện bổ sung đã được đọc để chọn nguồn phù hợp, không được tính là thực thi thành công nếu chỉ đọc.

Foundation lấy yêu cầu sản phẩm từ hai file gốc, UUPM local guidelines và Impeccable shape instruction fallback. Khái niệm đã chọn và tokens nằm trong DESIGN.md. Trong lần kiểm tra đầu, launcher Python và download engine thất bại. Đã khắc phục bằng Python 3.14 tại đường dẫn cài đặt thực và tải engine 0.1.18 với quyền người dùng bình thường. Context, source detector, live browser overlays, Python research, runtime probe và kiểm tra package UIUX Orchestrator đều chạy được. Script check-design.ps1 tự tìm runtime, bật UTF-8 và hỗ trợ -Record để kiểm tra execution record khi được cung cấp.

Theo critique skill, hai review context riêng đã kiểm tra hình ảnh và accessibility, gửi các phát hiện cụ thể và recheck sidebar. Hai review context đã tiếp tục và xuất báo cáo cuối trong .tools/review-a/final.md và .tools/review-b/final.md. Assessment A kiểm tra 18 render ở ba kích thước, Assessment B kiểm tra 39 mẫu browser và bốn live overlay. Đã sửa cỡ chữ phụ dưới 12 px, thứ bậc heading catalog và đưa yêu cầu đang làm lên trước biểu mẫu hồ sơ người mua. Detector source trả [] với exit 0. Các cảnh báo palette có đối chiếu với yêu cầu màu gốm đã chọn.

## Giới hạn xác minh

Docker Desktop đã được khởi động. Đã sửa lockfile thiếu optional dependencies giữa Windows và Linux, build image thật, migrate/seed database trong volume riêng và chạy 3/3 Playwright trên production app tại cổng 3100. Restart cả PostgreSQL và app vẫn giữ session, ảnh upload (hash khớp), QR PNG (hash khớp) và trang truy xuất. iPhone 11 / iOS 17.5 đã kết nối USB và tải thực tế homepage, catalog, provenance, map ở 414 px, không tràn ngang. Người dùng yêu cầu dừng iPhone trước khi hoàn tất touch/keyboard. Chưa kiểm tra trình đọc màn hình hoặc máy in thật. QR PNG đã tải qua HTTP và mở được trang công khai; quét bằng camera điện thoại phụ thuộc APP_URL truy cập được từ điện thoại. Chứng nhận công khai có form và server authorization, chưa có tài liệu demo mang dấu chứng nhận để tránh ngụ ý xác thực.

Một lần chạy browser gặp process dev server dừng giữa chừng, được ghi nhận là lỗi hạ tầng và chạy lại. Test runner đã chuyển sang port tự chọn và dọn process server thuộc chính lần chạy. Lần chạy cuối hoàn tất 3/3 bài Playwright trong 46,1 giây. Báo cáo HTML nằm trong playwright-report.

Sau điều chỉnh cleanup, kiểm tra lại riêng authentication hoàn tất 1/1 trong 4,1 giây và test runner thoát thành công. Production build cuối cùng tiếp tục thành công.

Docker browser suite hoàn tất 3/3 trong 41,3 giây. Chi tiết restart/hash trong .tools/docker-persistence.json. UIUX tools có thể chạy lại bằng npm run check:design. Các ảnh iPhone thật trong .tools/iphone-verification. Đã cài Apple Devices chính thức để thiết lập kết nối USB; không tạo firewall rule vì Windows từ chối quyền quản trị. Kết nối thực tế dùng mạng USB tethering.

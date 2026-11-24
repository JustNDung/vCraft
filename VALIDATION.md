# Kết quả kiểm chứng

## Cập nhật Phase 4 — 24/11/2026

- Xác nhận phân bổ dùng bản chụp độc lập của số lượng, giá, điều kiện, ngày hoàn thành và version. Báo giá cập nhật không tự thay điều khoản đang xác nhận; nút chốt khóa khi dữ liệu đổi hoặc hết hạn. Quay lại so sánh giữ số lượng, gồm thao tác bỏ xưởng đã mất điều kiện nhận đơn.
- Khi mất phản hồi sau chốt, giao diện đối chiếu trạng thái máy chủ. Nếu chưa thể xác định kết quả, lần thử lại giữ cùng nội dung và idempotency key. Phản hồi chốt thành công được đưa vào cache với các quan hệ phân bổ thật, ngay cả khi GET kế tiếp thất bại. Phiên hết hạn khóa xác nhận và đưa ra đăng nhập lại.
- Lỗi tải nền tạm thời giữ nội dung và dữ liệu đang nhập trong workspace/danh sách/chi tiết, có nút thử lại. Lỗi quyền truy cập 401/403/404 không tiếp tục hiển thị dữ liệu riêng tư đã cache. Ngày công bố đầu tiên của tin được giữ qua sửa/ẩn/đăng lại; ngày cập nhật hiển thị riêng. Quyền công bố mốc và chứng nhận được đọc lại bên trong transaction.
- `npm run test`: 39/39 thành công, gồm bản chụp điều khoản, lịch sử công bố và trạng thái duyệt thay đổi tại ranh giới transaction trên PostgreSQL thật. `npm run test:e2e`: 24/24 thành công, gồm 7 kịch bản phục hồi mới và toàn bộ hồi quy Phase 1–3. Trường hợp mất phản hồi sau giao dịch thật xác nhận không tạo phân bổ trùng; các lỗi mạng/quyền được mô phỏng có kiểm soát ở trình duyệt.
- Production build, TypeScript và `npm run check:design` thành công. Python 3.14 và Impeccable 0.1.18 hoạt động; source detector trả `[]`. Hai review độc lập kiểm tra xác nhận thường/cũ/đã cập nhật ở 390/768/1440 px, cùng lỗi đọc, mất phản hồi, hết phiên và hết hạn. Không tràn ngang hoặc lỗi JavaScript trong mẫu. Các phát hiện về xác nhận sau 401, hiển thị sau POST thành công/GET lỗi và bỏ xưởng không đủ điều kiện đã sửa và được recheck chấp nhận. Bằng chứng trong `.tools/phase4-design` và `.tools/phase4-tech`.
- Docker build dùng secret ngẫu nhiên chỉ trong tiến trình build để Better Auth thu thập route; không ghi vào Docker ENV. Khi chạy, Compose vẫn yêu cầu `BETTER_AUTH_SECRET` riêng. Script persistence xác minh HTTP/PNG, quyền ảnh riêng tư và ghi trạng thái thất bại thay vì giữ báo cáo thành công cũ.
- Docker production hồi quy: 24/24 Playwright thành công trong 135,4 giây, không skip, không flaky. Dùng project `vcraft-verify`, app cổng 3100 và PostgreSQL 17 cổng 15433, làm mới nội dung bằng `db:refresh-exhibition`, không reset volume. Restart cả database và app thành công: session còn hiệu lực, hash ảnh upload và QR không đổi, truy xuất/QR mở được khi chưa đăng nhập, ảnh riêng tư trả 403 trước/sau restart. Báo cáo `.tools/phase4-docker/browser-report.json` và `.tools/phase4-docker/persistence.json`. Đã dừng các server review và container verification sau kiểm tra, giữ dữ liệu.
- Không kiểm tra tiếp iPhone theo yêu cầu người dùng. Chưa chứng nhận trình đọc màn hình hoặc máy in thật; các kiểm tra responsive bằng trình duyệt không thay thế thử nghiệm thiết bị vật lý.

## Cập nhật Phase 3 — 24/11/2026

- Tuyển chọn và xem trực tiếp 19 ảnh Pexels bổ sung, tối ưu WebP, tối đa 1600 px; tổng dung lượng khoảng 2,30 MB. Manifest có nguồn, tác giả, giấy phép, alt và chú thích. Trang `/nguon-anh` công khai đầy đủ nguồn ảnh cũ/mới. Không gọi các ảnh khác đối tượng là góc chụp của cùng sản phẩm.
- 18 sản phẩm minh họa có 18 ảnh bìa khác nhau và ba ảnh trong gallery; ảnh sau giải thích bối cảnh công đoạn với chú thích minh bạch. Sáu hồ sơ có câu chuyện riêng theo đoạn. Trên mobile, tên sản phẩm, giá tham khảo và yêu cầu báo giá xuất hiện trước gallery.
- Nhật ký lô dùng ảnh đúng công đoạn tạo hình/quai, phơi mộc, trang trí và chuẩn bị lò. Ảnh lò được ghi rõ là chuẩn bị/xếp gốm, không phải lò đang nung. Công đoạn chưa có ảnh phù hợp giữ mô tả chữ. Không dùng QR hay ảnh tư liệu làm bằng chứng chứng nhận.
- Gallery có viewer native dialog, phím mũi tên/Home/End, Escape, focus return, khóa/khôi phục cuộn nền, chú thích và nguồn. Gallery một ảnh không lặp thumbnail. Đã sửa lỗi ảnh hỏng trước hydration không hiện retry; ảnh lớn chỉ tải khi mở viewer, ảnh công đoạn inline dùng lazy loading.
- Liên kết từ hồ sơ xưởng sang bản đồ chọn đúng xưởng. Popup, tọa độ nhìn và map instance không reset sau nhịp đồng hồ một phút; lọc bỏ xưởng thì xóa lựa chọn. Coordinate picker vẫn cập nhật tọa độ và callback hiện tại.
- Đã áp dụng `db:refresh-exhibition` trên database phát triển, không reset. Unit regression xác nhận giữ batch dates/codes/status và toàn bộ điều khoản phân bổ, giữ sản phẩm/ảnh tự tạo; sửa mốc công khai có audit transaction và chạy lại không tạo correction trùng.
- `npm run test`: 30/30 bài thành công. `npm run test:e2e`: 17/17 bài thành công, gồm toàn bộ Phase 1/2, gallery/viewer/retry và map selection/clock/filter/picker. Production build và TypeScript thành công.
- Hai review độc lập kiểm tra thiết kế và kỹ thuật, mỗi bên có 18 trạng thái công khai ở 390/768/1440 px. Không tràn ngang hoặc lỗi JavaScript trong mẫu; các ảnh đã tải không hỏng. Các phát hiện về thứ tự mobile, category cũ, mô tả provenance, lặp hero và tải ảnh viewer đã sửa, được recheck chấp nhận. Ảnh/JSON trong `.tools/phase3-design` và `.tools/phase3-tech`.
- UIUX Orchestrator scoped improvement giữ hệ ivory/clay/cobalt; frontend-design cân nhắc gallery thuần đồ vật, đa góc chưa xác minh và hành trình đồ vật → công đoạn, chọn phương án cuối có chú thích thật. Impeccable harden/adapt phục vụ viewer và trạng thái lỗi; critique/audit độc lập xác minh đầu ra. Không chạy lại Docker, thiết bị thật hoặc chứng nhận screen reader trong Phase 3; iPhone vẫn ngoài phạm vi theo yêu cầu người dùng.

## Cập nhật Phase 2 — 24/11/2026

- Thêm API phân trang phía máy chủ cho 9 danh sách: yêu cầu báo giá, lời mời, phân bổ, sản phẩm, lô, hồ sơ nghệ nhân, tin cộng đồng, nhật ký và thông báo. Mỗi trang 10 bản ghi; tìm kiếm, trạng thái, sắp xếp và trang nằm trong URL. Quyền vai trò/sở hữu được áp dụng trước khi đếm và đọc dữ liệu.
- Dashboard dùng số đếm database, lời mời còn hạn và cam kết gần nhất. Mỗi lời mời xem trước mở đúng hồ sơ chi tiết bằng một liên kết. Quản trị mặc định xem PENDING, mở tài liệu/quyết định theo từng hồ sơ. Hàng đợi điều phối tìm được yêu cầu cũ ngoài 100 bản ghi mới nhất.
- So sánh báo giá đứng trước thông tin bổ trợ. Bảng dùng table/th/td, chuyển bố cục trên màn hình nhỏ, tổng phân bổ bám khi cuộn. Lỗi vượt số lượng/không nguyên/không đủ điều kiện hiện theo xưởng; chưa hợp lệ thì không mở được xác nhận. Giữ kiểm tra và giao dịch nguyên tử ở máy chủ.
- Bộ lọc catalog hiện từng chip có thể xóa khi phần điều khiển đang đóng. Xóa bộ lọc giữ cách sắp xếp và đặt lại trang; URL có trang vượt số kết quả được đưa về trang hợp lệ khi truy vấn.
- `npm run test`: 27/27 bài thành công. Fixture riêng kiểm tra 105 yêu cầu thuộc chủ sở hữu, 55 thông báo và 105 lô để truy cập ngoài giới hạn cũ; không ghi fixture vào dữ liệu trình diễn chính.
- `npm run test:e2e`: toàn bộ 11/11 bài thành công. Kiểm tra thêm 2/2 bài bị tác động sau chỉnh sửa về tổng trên mobile/lỗi bộ lọc và 1/1 bài sau khi chuyển focus về đầu kết quả lúc phân trang. Có ghi thật 21 yêu cầu vào schema test để xác minh 10/10/1 bản ghi, lịch sử trình duyệt, one-tap lời mời, pending-first admin và tổng 5.000 sản phẩm. Luồng chốt hai xưởng → sản xuất → QR → nhận đủ của Phase 1 tiếp tục thành công.
- Production build, TypeScript và `npm run check:design` thành công. Hai context review độc lập đã gửi quan sát và ghi ảnh/JSON; kết quả kỹ thuật có 21 mẫu ở 390/768/1440 px, không tràn ngang, thiếu nhãn, trùng ID hoặc lỗi JavaScript trong các mẫu. Context review dừng do giới hạn lượt dùng trước khi xuất báo cáo cuối; agent chính đã đọc dữ liệu/ảnh và hoàn tất kiểm tra cùng các bài test. Không coi đây là chứng nhận accessibility toàn diện.
- UIUX Orchestrator điều phối scoped improvement; frontend-design so sánh phương án trong hệ thiết kế hiện có; Impeccable layout/distill/harden phục vụ thứ bậc nhiệm vụ, disclosure và validation. Bộ công cụ Python/Impeccable đã chạy được. Không chạy lại Docker hoặc thiết bị thật trong Phase 2; iPhone vẫn được loại khỏi phạm vi theo yêu cầu người dùng.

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

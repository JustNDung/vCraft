# vCraft — Bát Tràng

Ứng dụng học phần INT3306, Fall 2026. Khám phá xưởng gốm, xem nhật ký lô qua QR và phối hợp đơn hàng sỉ giữa nhiều hộ.

## Chạy trên Windows / PowerShell

Cần Node.js 24 và npm. Dùng `npm.cmd` nếu PowerShell chặn npm.ps1.

```powershell
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run db:generate
npm.cmd run db:local
```

Giữ cửa sổ PostgreSQL đang chạy. Cửa sổ thứ hai chạy các lệnh sau.

```powershell
npm.cmd run db:migrate
$env:DEMO_SEED="true"
npm.cmd run db:seed
npm.cmd run dev
```

Mở http://localhost:3000. PostgreSQL cục bộ dùng cổng 15432, dữ liệu lưu ở `.data/postgres`. Ảnh tải lên nằm trong `storage`, tồn tại sau khi khởi động lại. Đổi BETTER_AUTH_SECRET trong .env bằng chuỗi ngẫu nhiên ít nhất 32 ký tự trước khi triển khai. Phiên làm việc hiện tại đã có .env với secret ngẫu nhiên.

Trên Linux/macOS dùng `npm` và `DEMO_SEED=true npm run db:seed`. Có thể dùng PostgreSQL có sẵn bằng cách đổi DATABASE_URL.

## Docker

```powershell
docker compose up -d db
npm.cmd run db:migrate
$env:DEMO_SEED="true"
npm.cmd run db:seed
docker compose up --build -d app
```

Hai volume postgres_data và media_data giữ dữ liệu. Khi seed bằng host trước khi chạy app Docker, cần sao chép ảnh vào volume app bằng `docker compose cp storage/. app:/app/storage`. Hoặc seed trực tiếp trong app bằng `docker compose exec -e DEMO_SEED=true -e NODE_ENV=development app npm run db:seed`. Docker engine phải được bật. Phase 4 đã build và chạy thực tế với PostgreSQL 17, migration, dữ liệu triển lãm mới và 24 bài Playwright trên production app. Restart cả database và app giữ session, ảnh tải lên, mã QR và truy xuất; ảnh riêng tư vẫn từ chối người chưa đăng nhập.

Build image dùng `scripts/build-production.mjs` với secret ngẫu nhiên chỉ trong tiến trình thu thập route. Runtime vẫn lấy `BETTER_AUTH_SECRET` bắt buộc từ Compose; secret build không được đặt trong Docker ENV.

## Tài khoản trình diễn

Mật khẩu chung `GomViet2026!`. Chỉ tạo bằng lệnh seed với DEMO_SEED=true.

| Vai trò | Email |
|---|---|
| Quản trị | admin@vcraft.local |
| Người mua | buyer@vcraft.local, buyer2@vcraft.local |
| Nghệ nhân đã duyệt | artisan1@vcraft.local đến artisan5@vcraft.local |
| Nghệ nhân chờ duyệt | artisan6@vcraft.local |

Seed có thể chạy lại và giữ các bản ghi đã có. Đặt lại toàn bộ cơ sở dữ liệu demo cục bộ bằng `npm.cmd run db:reset -- --confirm-reset` khi DEMO_SEED=true. Lệnh này kiểm tra môi trường và địa chỉ database trước khi xóa schema public. Chỉ dùng với dữ liệu trình diễn.

## Biến môi trường

| Biến | Công dụng |
|---|---|
| DATABASE_URL | PostgreSQL và schema Prisma |
| APP_URL, BETTER_AUTH_URL | URL tuyệt đối của ứng dụng, nguồn CSRF và liên kết QR |
| BETTER_AUTH_SECRET | Secret xác thực, tối thiểu 32 ký tự ngẫu nhiên |
| STORAGE_DIR | Thư mục ảnh bền vững, mặc định ./storage |
| UPLOAD_MAX_FILES | Giới hạn tệp mỗi lần tải, mặc định 8 |
| UPLOAD_MAX_MB | Giới hạn từng ảnh, mặc định 8 MB |
| DEMO_SEED | Phải là true để tạo tài khoản và dữ liệu demo |

Khi quét QR từ điện thoại, APP_URL phải là URL điện thoại truy cập được. Khởi động lại app sau khi đổi URL. Mã công khai của lô vẫn giữ nguyên.

## Làm mới nội dung triển lãm minh họa

Ảnh bìa của 18 sản phẩm có nguồn riêng, mỗi bộ ảnh gồm mẫu đồ vật và tư liệu công đoạn được chú thích rõ. Sáu câu chuyện xưởng là sáng tác cho bản trình diễn. Nguồn, tác giả và giấy phép của ảnh bổ sung nằm trong ASSETS.md và trang `/nguon-anh`.

Với database phát triển đã có dữ liệu, dùng lệnh dưới để cập nhật nội dung minh họa mà không reset database:

```powershell
$env:DEMO_SEED="true"
npm.cmd run db:refresh-exhibition
```

Lệnh chỉ chạy trên database cục bộ và ngoài production. Nó cập nhật các ID minh họa cố định, giữ nguyên trạng thái, ngày lô, mã QR, điều khoản đã chốt và nội dung tự tạo. Ảnh do người dùng tải thêm được giữ lại. Hiệu chỉnh mốc đã công bố có nhật ký trước/sau trong cùng transaction. Chạy lại không tạo bản ghi hiệu chỉnh trùng khi nội dung không đổi. Không dùng lệnh reset chỉ để làm mới nội dung triển lãm.

## Kiến trúc và API

Next.js App Router, TypeScript, Tailwind CSS, Prisma/PostgreSQL, Better Auth với session database và scrypt. React Hook Form quản lý biểu mẫu, TanStack Query tải lại dữ liệu sau thao tác. Leaflet hiển thị bản đồ OpenStreetMap. Sharp xác minh và tối ưu ảnh WebP qua lớp Storage.

- `src/components` chứa giao diện, biểu mẫu và các trạng thái tương tác.
- `src/lib/schemas.ts` chứa Zod validation tiếng Việt.
- `src/services` chứa phân quyền, nghiệp vụ, truy vấn và xử lý ảnh.
- `src/persistence/transactions.ts` cô lập khóa hàng và transaction Serializable.
- `src/storage/local.ts` lưu file với tên an toàn ngoài public.
- `prisma` chứa schema, hai migration và seed.

REST JSON dùng `/api/v1`, trả `{data}` hoặc `{error:{message,fields?}}`. GET catalog, batch, media, qr phục vụ nội dung công khai đủ điều kiện. GET workspace và quotes/:id kiểm tra session và quyền sở hữu. POST quotes lưu nháp, quotes/:id/submit tạo lời mời, /bid nhận báo giá, /proposal lưu đề xuất quản trị, /accept chốt, /cancel hủy trước chốt. POST allocations/:id/start, /dispatch, /receive cập nhật sản xuất và nhận hàng. Các endpoint workshop, applications/:id, products, batches, news, categories, notifications và profile phục vụ từng vai trò. uploads nhận multipart với files và private.

## Quy tắc đặt hàng

DRAFT → SENT → BIDDING → ACCEPTED → IN_PRODUCTION → DELIVERED. Chỉ người mua sở hữu yêu cầu được chốt. Số lượng phân bổ phải dương, không vượt báo giá và cộng đúng tổng yêu cầu. Ngày hoàn thành phải đáp ứng hạn giao. Phải chốt trong hạn nhận báo giá. Mỗi request, xưởng có một lời mời và một báo giá.

Chốt và sửa báo giá cùng khóa hàng yêu cầu trong transaction Serializable. Chốt kiểm tra lại version, giá, trạng thái xưởng và các số lượng, tạo toàn bộ phân bổ, lưu điều khoản cố định và khóa nhận báo giá. Idempotency key hỗ trợ gửi lại cùng lần chốt. Xung đột trả HTTP 409 để xem lại dữ liệu.

Hộp xác nhận giữ bản chụp điều khoản đã xem. Khi giá/điều kiện thay đổi, người mua quay lại so sánh và mở xác nhận mới; số lượng đã nhập được giữ. Mất phản hồi sau khi gửi sẽ đối chiếu trạng thái trước, rồi cho thử lại cùng nội dung và khóa khi kết quả chưa rõ. Phản hồi chốt thành công vẫn hiển thị nếu tải chi tiết sau đó lỗi. Lỗi tải nền tạm thời có thử lại và giữ nội dung đang làm; lỗi quyền truy cập ẩn dữ liệu riêng tư đã cache.

ALLOCATED → IN_PRODUCTION → DISPATCHED → DELIVERED. Nghệ nhân được phân công cập nhật sản xuất và gửi hàng sau khi các lô hoàn thành đủ số lượng. Người mua xác nhận nhận từng phân bổ. Yêu cầu chỉ hoàn tất khi tất cả phân bổ đã nhận. Xưởng bị tạm ngừng vẫn xem và xử lý cam kết cũ, ghi lô nháp, nhưng công bố mới cần được khôi phục.

Ảnh riêng tư chỉ chủ sở hữu, quản trị hoặc người tham gia yêu cầu phù hợp được xem. Nội dung tin hỗ trợ tiêu đề, danh sách, chữ đậm/nghiêng và được render bằng React để escape HTML.

## Kiểm thử

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run test:e2e
npm.cmd run build
npm.cmd start
```

Test cần PostgreSQL cục bộ đang chạy. Mỗi lần chạy tạo schema và thư mục ảnh riêng rồi dọn chúng. Playwright dùng Google Chrome đã cài, chạy app riêng ở cổng tạm tự chọn. Vitest kiểm tra giao dịch, quyền sở hữu, concurrency và các trường hợp bất hợp lệ. Playwright kiểm tra luồng hoàn chỉnh, bảo mật HTTP và màn hình 390/768/1440 px. Chi tiết kết quả thực chạy trong VALIDATION.md.

## Tài liệu bàn giao & Mục lục hệ thống tài liệu

### 1. Tổng quan & Onboarding
- [README.md](README.md): Tổng quan dự án, lệnh chạy nhanh và kiến trúc ngắn gọn.
- [docs/getting-started.md](docs/getting-started.md): Hướng dẫn thiết lập local, `.env.example`, Docker/DB seed, tài khoản mẫu, cổng truy cập và xử lý lỗi.
- [CONTRIBUTING.md](CONTRIBUTING.md): Quy tắc nhánh Git, convention commit/code, review PR và kỷ luật không commit secret/PII.

### 2. Yêu cầu & Phạm vi sản phẩm
- [docs/Requirement.md](docs/Requirement.md): Đặc tả yêu cầu sản phẩm (SRS), vai trò người dùng, In-scope/Out-of-scope, FR, NFR và Use Cases.
- [docs/ui-ux-scope.md](docs/ui-ux-scope.md): Sơ đồ màn hình theo vai trò, User Flow và trạng thái triển khai.
- [REQUIREMENTS.md](REQUIREMENTS.md) & [DESIGN.md](DESIGN.md): Ánh xạ yêu cầu sang mã nguồn và hướng thiết kế UI/UX.

### 3. Kiến trúc, Dữ liệu & Hợp đồng kỹ thuật
- [docs/architecture.md](docs/architecture.md): Kiến trúc tổng thể (Frontend, Backend, PostgreSQL, Storage, Leaflet) và ranh giới trách nhiệm.
- [docs/Data_Model.md](docs/Data_Model.md): Lược đồ dữ liệu (ERD), quan hệ khóa ngoại, ràng buộc bất biến, phân quyền DB và chính sách lưu trữ.
- [docs/api-contracts.md](docs/api-contracts.md): Đặc tả REST API `/api/v1`, mã lỗi, xác thực/CSRF, idempotency, phân trang và thông báo.
- [docs/adr.md](docs/adr.md): Architecture Decision Records (ADR) — lý do chọn công nghệ và thiết kế.

### 4. Kiểm thử & Chất lượng
- [docs/test-plan.md](docs/test-plan.md): Kế hoạch kiểm thử (Unit, API/DB integration, E2E Playwright), dữ liệu giả lập và quy trình regression.
- [docs/security-privacy.md](docs/security-privacy.md): Chính sách bảo mật, RBAC/ownership, bảo vệ PII, audit log và quản lý secret.
- [VALIDATION.md](VALIDATION.md), [DEMO.md](DEMO.md), [ASSETS.md](ASSETS.md): Kết quả kiểm chứng thực tế, kịch bản demo và nguồn ảnh.

Giới hạn vận hành hiện tại gồm lưu file trên một máy và rate limit trong một tiến trình. Các danh sách thao tác đã có phân trang phía máy chủ. Triển khai nhiều instance cần storage dùng chung và rate limit dùng chung. Chưa có email/SMS. Các chứng nhận, nếu được cung cấp, cần kiểm tra ngoài nền tảng. Đã kiểm tra layout trên iPhone 11 / iOS 17.5 bằng Safari thật. Người dùng yêu cầu dừng các kiểm tra iPhone tiếp theo trước khi hoàn tất touch/keyboard.


## Chạy lại Docker verification và UIUX tools

Docker verification dùng project và volume riêng, cổng 3100 cho app và 15433 cho database, giữ nguyên app phát triển.

```powershell
docker compose -p vcraft-verify -f compose.yaml -f compose.verify.yaml up --build -d
docker compose -p vcraft-verify -f compose.yaml -f compose.verify.yaml exec -T -e DEMO_SEED=true -e NODE_ENV=development app npm run db:refresh-exhibition
$env:APP_URL="http://localhost:3100"
$env:VCRAFT_TEST_SERVER_MANAGED="true"
npx.cmd playwright test
npm.cmd run verify:docker
npm.cmd run check:design
```

Các bài browser tạo dữ liệu kiểm thử trong project verification riêng. `verify:docker` restart hai service của đúng project này, kiểm tra hash ảnh/QR, session và quyền truy cập, rồi ghi kết quả hiện tại vào `.tools/phase4-docker/persistence.json`. Không xóa volume. Có thể dừng sau khi kiểm tra bằng `docker compose -p vcraft-verify -f compose.yaml -f compose.verify.yaml stop`.

check:design dùng Python cài sẵn, Impeccable engine pin và hướng dẫn UUPM trong .agents. Lần đầu tải engine cần network và quyền ghi cache trong .tools. PowerShell script hỗ trợ -Record để kiểm tra full-design execution record riêng. Dữ liệu test và ảnh chụp nằm trong .tools, báo cáo browser trong playwright-report. scripts/verify-iphone.py có thể chạy bằng Python với pymobiledevice3 khi phone đã pair, mở khóa, bật Web Inspector và Remote Automation.

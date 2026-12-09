# Tổng quan Kiến trúc Hệ thống (Architecture Overview)

Tài liệu mô tả kiến trúc tổng thể, sơ đồ thành phần và ranh giới trách nhiệm trong dự án **vCraft**.

---

## 1. Kiến trúc tổng thể (Modular Monolith trên Next.js App Router)

vCraft được thiết kế theo mô hình **Modular Monolith** sử dụng **Next.js 16 (App Router)** kết hợp **PostgreSQL + Prisma ORM** và **Local File Storage** (ngoài `public/`). Kiến trúc này tối ưu cho nhóm 3 sinh viên: triển khai đơn giản (1 container app + 1 container DB), nhưng vẫn tách biệt rạch ròi tầng giao diện, tầng API, tầng nghiệp vụ, tầng giao dịch DB và tầng lưu trữ file.

```mermaid
flowchart TB
    Client["Trình duyệt (Desktop / Mobile)<br/>React 19 + Tailwind CSS + TanStack Query + Leaflet"]
    OSM["OpenStreetMap Tile Server<br/>(External Map Tiles)"]

    subgraph App["vCraft Application Server (Next.js 16 App Router)"]
        Pages["Pages & RSC<br/>src/app/*"]
        API["REST API & Auth Handlers<br/>/api/v1/* & /api/auth/*"]
        Auth["Better Auth<br/>Session DB + scrypt + CSRF"]
        Schemas["Zod Validation<br/>src/lib/schemas.ts"]
        Services["Business Services & RBAC<br/>src/services/*"]
        MediaSvc["Image Pipeline (Sharp)<br/>WebP + Thumbnail + QRCode"]
        Tx["Persistence & Locking<br/>src/persistence/transactions.ts"]
        Storage["Storage Adapter<br/>src/storage/local.ts"]
    end

    DB[("PostgreSQL 17<br/>Prisma ORM")]
    Disk[("Local Volume / Disk<br/>./storage (ngoài public/)")]

    Client -->|HTTPS / REST JSON / Multipart| Pages
    Client -->|HTTPS / REST JSON| API
    Client -->|Map Tiles| OSM

    Pages --> Services
    API --> Auth
    API --> Schemas
    API --> Services
    Services --> MediaSvc
    Services --> Tx
    Tx --> DB
    Services --> DB
    MediaSvc --> Storage
    Storage --> Disk
```

---

## 2. Ranh giới trách nhiệm giữa các thành phần

| Thành phần | Thư mục / Công nghệ | Trách nhiệm chính | Không được làm |
|---|---|---|---|
| **Presentation (Frontend)** | `src/app/`, `src/components/`, React Hook Form, TanStack Query, Leaflet | Render giao diện, quản lý state form/cache, hiển thị bản đồ, xử lý trạng thái loading/error/retry. | Không chứa logic phân quyền cuối cùng hay truy vấn DB trực tiếp từ client. |
| **API Layer** | `src/app/api/v1/[...path]`, `src/app/api/auth/[...all]` | Nhận HTTP request, kiểm tra session/CSRF, parse & validate payload bằng Zod, chuẩn hóa response `{data}` / `{error}`. | Không viết logic nghiệp vụ phức tạp hoặc câu lệnh SQL trực tiếp. |
| **Validation Layer** | `src/lib/schemas.ts` (Zod) | Định nghĩa schema input, kiểm tra kiểu dữ liệu, phạm vi số, định dạng ngày giờ `UTC+7` và thông báo lỗi tiếng Việt. | Không truy cập DB hay side-effect. |
| **Business Services** | `src/services/` | Thực thi toàn bộ nghiệp vụ: RBAC/Ownership, Quotation State Machine, quản lý lô/mốc/QR, tin tức, thông báo, Audit Log. | Không phụ thuộc vào đối tượng HTTP `NextRequest`/`NextResponse`. |
| **Persistence & Transactions** | `src/persistence/transactions.ts`, `prisma/` | Đóng gói transaction `Serializable`, row-level lock (`FOR UPDATE`), xử lý retry/conflict (`HTTP 409`). | Không chứa logic hiển thị UI. |
| **Media & Storage** | `src/storage/local.ts`, `sharp`, `qrcode` | Xác minh ảnh thật, resize + chuyển đổi WebP, tạo thumbnail, sinh mã QR PNG, lưu file ngoài `public/` với key an toàn. | Không phục vụ file trực tiếp không qua kiểm tra quyền (đối với ảnh riêng tư). |

---

## 3. Luồng dữ liệu đặc thù

1. **Upload & Phục vụ ảnh:**
   - Upload `POST /api/v1/uploads` → `sharp` kiểm tra định dạng thật → resize + nén WebP (ảnh chính + thumbnail) → lưu vào `STORAGE_DIR` (ngoài `public/`) → ghi metadata vào bảng `MediaAsset`.
   - Đọc ảnh `GET /api/v1/media/[id]` → nếu `private = true`, kiểm tra session & quyền sở hữu/tham gia đơn hàng trước khi stream file.
2. **Truy xuất nguồn gốc & Mã QR:**
   - Mỗi `ProductionBatch` có `publicCode` (UUID).
   - `GET /api/v1/qr/[id]` sinh ảnh PNG mã QR chứa URL tuyệt đối `${APP_URL}/truy-xuat/${publicCode}`.
3. **Giao dịch chốt phân bổ (Concurrency Control):**
   - `POST /api/v1/quotes/[id]/accept` và `POST /api/v1/quotes/[id]/bid` cùng khóa hàng `QuoteRequest` trong transaction `Serializable` để ngăn chốt trùng hoặc chốt dựa trên giá cũ.

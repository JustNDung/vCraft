# Mô hình Dữ liệu & Lược đồ ERD (Data Model)

Tài liệu đặc tả lược đồ cơ sở dữ liệu PostgreSQL (quản lý qua Prisma tại [prisma/schema.prisma](../prisma/schema.prisma)), các quan hệ khóa ngoại, ràng buộc bất biến và chính sách lưu trữ dữ liệu của **vCraft**.

---

## 1. Sơ đồ quan hệ thực thể (ERD)

```mermaid
erDiagram
    User ||--o{ Session : has
    User ||--o{ Account : has
    User ||--o| Workshop : owns
    User ||--o{ QuoteRequest : creates
    User ||--o{ Notification : receives
    User ||--o{ MediaAsset : uploads
    User ||--o{ AuditLog : performs

    Workshop ||--o| WorkshopApplication : submits
    Workshop ||--o{ WorkshopOpeningHours : defines
    Workshop ||--o{ WorkshopCertificate : holds
    Workshop ||--o{ WorkshopSpecialty : has
    Workshop ||--o{ Product : produces
    Workshop ||--o{ ProductionBatch : logs
    Workshop ||--o{ QuoteInvitation : receives
    Workshop ||--o{ Bid : submits
    Workshop ||--o{ FulfillmentAllocation : fulfills

    Category ||--o{ WorkshopSpecialty : links
    Category ||--o{ Product : classifies
    Category ||--o{ QuoteRequest : targets

    Product ||--o{ ProductionBatch : tracked_by
    ProductionBatch ||--o{ ProductionMilestone : contains

    QuoteRequest ||--o{ QuoteInvitation : sends
    QuoteRequest ||--o{ Bid : collects
    QuoteRequest ||--o{ FulfillmentAllocation : splits_into
    Bid ||--o{ FulfillmentAllocation : awarded_as
    FulfillmentAllocation ||--o{ ProductionBatch : fulfilled_by
```

---

## 2. Danh sách bảng & Quan hệ chính

### 2.1. Xác thực & Người dùng (Better Auth)
- **`User`**: `id`, `name`, `email` (unique), `role` (`BUYER | ARTISAN | ADMIN`), `organization`, `phone`.
- **`Session`**: `id`, `token` (unique), `expiresAt`, `userId` (FK → `User`, `ON DELETE CASCADE`).
- **`Account`**: `id`, `providerId`, `accountId`, `password` (scrypt hash), `userId` (FK → `User`, `ON DELETE CASCADE`).
- **`Verification`**: Lưu token xác minh tạm thời.

### 2.2. Xưởng Nghệ nhân & Danh mục
- **`Workshop`**: `id`, `ownerId` (unique FK → `User`), `name`, `slug` (unique), `story`, `artisan`, `address`, `latitude`, `longitude`, `phone`, `status` (`PENDING | APPROVED | REJECTED | SUSPENDED`), `visitAvailable`, `experienceAvailable`, `manuallyClosed`, `capacity`.
- **`WorkshopApplication`**: Hồ sơ ứng tuyển của xưởng (`workshopId` unique FK → `Workshop`), `notes`, `submittedAt`, `reviewedAt`.
- **`WorkshopOpeningHours`**: Giờ mở cửa theo thứ (`weekday`, `openMinute`, `closeMinute`).
- **`WorkshopCertificate`**: Chứng nhận chất lượng gắn với `MediaAsset`.
- **`Category`**: Danh mục sản phẩm (`name`, `slug` đều unique, `active`).
- **`WorkshopSpecialty`**: Bảng nối nhiều-nhiều giữa `Workshop` và `Category`.

### 2.3. Sản phẩm, Đa phương tiện & Truy xuất nguồn gốc
- **`Product`**: `id`, `workshopId`, `categoryId`, `slug` (unique), `name`, `description`, `materials`, `dimensions`, `glaze`, `care`, `leadDays`, `referencePrice`, `published`, `archived`.
- **`MediaAsset`**: `id`, `ownerId`, `key` (unique), `thumbnailKey`, `width`, `height`, `mime`, `private` (boolean). Liên kết qua các bảng trung gian có thứ tự `position`: `ProductMedia`, `WorkshopMedia`, `MilestoneMedia`, `QuoteMedia`, `ApplicationDocument`.
- **`ProductionBatch`**: `id`, `workshopId`, `productId`, `allocationId` (nullable FK → `FulfillmentAllocation`), `internalCode`, `publicCode` (unique UUID dùng cho QR), `quantity`, `startedAt`, `completedAt`, `published`.
- **`ProductionMilestone`**: `id`, `batchId`, `title`, `description`, `occurredAt`, `position`, `creatorId`.

### 2.4. Luồng Báo giá & Điều phối đơn (Quotation State Machine)
- **`QuoteRequest`**: `id`, `buyerId`, `categoryId`, `productId?`, `preferredWorkshopId?`, `title`, `specifications`, `quantity`, `unit`, `deliveryDate`, `biddingDeadline`, `destination`, `customization`, `budgetMin?`, `budgetMax?`, `contactName`, `contactPhone`, `status` (`DRAFT | SENT | BIDDING | ACCEPTED | IN_PRODUCTION | DELIVERED | CANCELLED`), `version` (Int — optimistic lock), `acceptanceKey` (unique — idempotency), `proposal` (Json).
- **`QuoteInvitation`**: Lời mời xưởng tham gia báo giá (`quoteId`, `workshopId`, `basis`).
- **`Bid`**: Báo giá của xưởng (`quoteId`, `workshopId`, `quantity`, `unitPrice`, `completionDate`, `notes`, `version`).
- **`FulfillmentAllocation`**: Phân bổ đơn sau khi chốt (`quoteId`, `workshopId`, `bidId`, `quantity`, `unitPrice`, `completionDate`, `conditions`, `status`: `ALLOCATED | IN_PRODUCTION | DISPATCHED | DELIVERED`).

### 2.5. Cộng đồng, Thông báo & Kiểm toán
- **`NewsPost`**: Tin tức cộng đồng (`slug` unique, `category`, `excerpt`, `body`, `published`, `archived`, `pinned`, `publishedAt`).
- **`Notification`**: Thông báo nội bộ cho người dùng (`userId`, `message`, `href`, `readAt`).
- **`AuditLog`**: Nhật ký kiểm toán (`actorId`, `entity`, `entityId`, `action`, `details` Json, `createdAt`).

---

## 3. Ràng buộc bất biến (Unique, Index, Versioning, Check)

| Bảng | Ràng buộc / Index | Ý nghĩa nghiệp vụ |
|---|---|---|
| `Workshop` | `UNIQUE(ownerId)`, `UNIQUE(slug)`, `INDEX(status)` | Mỗi tài khoản nghệ nhân sở hữu tối đa 1 xưởng; lọc nhanh xưởng `APPROVED` / `PENDING`. |
| `WorkshopOpeningHours` | `UNIQUE(workshopId, weekday)` | Mỗi xưởng có tối đa 1 khung giờ cho mỗi ngày trong tuần. |
| `Product` | `UNIQUE(slug)`, `INDEX(categoryId, published)`, `INDEX(workshopId)` | Tối ưu truy vấn catalog công khai theo danh mục. |
| `ProductionBatch` | `UNIQUE(publicCode)`, `UNIQUE(workshopId, internalCode)` | Mã QR công khai duy nhất toàn hệ thống; mã nội bộ duy nhất trong từng xưởng. |
| `ProductionMilestone` | `UNIQUE(batchId, position)` | Thứ tự các mốc trong một lô không bị trùng lặp. |
| `QuoteRequest` | `UNIQUE(acceptanceKey)`, `INDEX(buyerId, status)`, `version` | Đảm bảo idempotency khi chốt đơn và chống race condition. |
| `QuoteInvitation`, `Bid`, `FulfillmentAllocation` | `UNIQUE(quoteId, workshopId)` | Trong mỗi yêu cầu báo giá, mỗi xưởng chỉ có tối đa 1 lời mời, 1 báo giá và 1 phân bổ. |
| `Notification` | `INDEX(userId, readAt)` | Đếm nhanh số thông báo chưa đọc trên thanh điều hướng. |
| `AuditLog` | `INDEX(entity, entityId)` | Tra cứu nhanh lịch sử hiệu chỉnh theo từng thực thể. |

---

## 4. Phân quyền DB & Chính sách Lưu trữ / Xóa dữ liệu (Retention)

- **Phân quyền truy cập DB:** Ứng dụng kết nối PostgreSQL qua tài khoản riêng (`vcraft`) giới hạn trong schema `public`; mọi kiểm soát truy cập ở mức bản ghi (Row-level ownership) được thực thi tập trung tại `src/services/`.
- **Chính sách xóa dữ liệu:**
  - `Product`, `NewsPost`: Ưu tiên **xóa mềm** (`archived = true`, `published = false`) để bảo toàn lịch sử lô sản xuất, mã QR đã in và đơn hàng liên quan.
  - `Workshop`: Không xóa cứng khi đã có sản phẩm/đơn hàng; chuyển trạng thái sang `SUSPENDED` để giữ nguyên cam kết cũ.
  - `Session`, `Account`, `WorkshopOpeningHours`, bảng nối `*Media`: Xóa dây chuyền (`ON DELETE CASCADE`) khi bản ghi cha bị xóa.
  - `AuditLog`: Chỉ ghi thêm (append-only), không cho phép sửa hoặc xóa qua API.

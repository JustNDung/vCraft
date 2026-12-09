# Hướng dẫn đóng góp & Quy chuẩn làm việc nhóm (CONTRIBUTING)

Tài liệu này thống nhất quy trình Git, quy chuẩn mã nguồn, review Pull Request (PR) và kỷ luật bảo mật cho nhóm phát triển **vCraft** (3 sinh viên — INT3306).

---

## 1. Quy tắc nhánh Git (Branching Strategy)

Sử dụng mô hình **Feature Branch** gọn nhẹ:

- `main`: Nhánh ổn định, luôn build xanh (`typecheck`, `test`, `build` đều pass), sẵn sàng demo. **Không push trực tiếp lên `main`**.
- `feat/<tên-ngắn>`: Phát triển tính năng mới (VD: `feat/qr-traceability`, `feat/quote-bidding`).
- `fix/<tên-ngắn>`: Sửa lỗi (VD: `fix/map-popup-reset`, `fix/upload-webp-limit`).
- `docs/<tên-ngắn>`: Cập nhật tài liệu (VD: `docs/api-contracts`).
- `chore/<tên-ngắn>`: Cấu hình, nâng cấp thư viện, script CI/Docker.

---

## 2. Quy chuẩn Commit (Conventional Commits)

Mỗi commit tuân theo định dạng:

```text
<type>(<scope>): <mô tả ngắn gọn bằng tiếng Việt hoặc tiếng Anh>
```

Các `type` phổ biến:
- `feat`: Tính năng mới
- `fix`: Sửa lỗi
- `docs`: Thay đổi tài liệu
- `style`: Định dạng code (Prettier/CSS, không đổi logic)
- `refactor`: Tái cấu trúc code, không đổi hành vi
- `test`: Thêm hoặc sửa unit/integration/E2E test
- `chore`: Công việc bảo trì, cấu hình build/Docker

Ví dụ:
- `feat(quotes): thêm khóa Serializable khi chốt phân bổ nhiều xưởng`
- `fix(map): giữ nguyên popup xưởng khi đồng hồ mở cửa cập nhật`
- `docs(erd): bổ sung ràng buộc unique cho QuoteInvitation và Bid`

---

## 3. Quy chuẩn mã nguồn (Code Conventions)

- **Ngôn ngữ:** TypeScript strict mode (`npm.cmd run typecheck` phải không có lỗi).
- **Format:** Tuân thủ Prettier; không để biến/import thừa.
- **Validation:** Mọi input từ client bắt buộc validate bằng **Zod** (`src/lib/schemas.ts`) ở phía server với thông báo lỗi tiếng Việt rõ ràng.
- **Phân tầng rõ ràng:**
  - `src/app/`: Route, Page, API Route Handler (mỏng, chỉ nhận request và gọi service).
  - `src/components/`: Giao diện React, biểu mẫu, trạng thái loading/error/empty.
  - `src/services/`: Nghiệp vụ cốt lõi, kiểm tra phân quyền (RBAC/ownership), truy vấn DB, xử lý ảnh.
  - `src/persistence/`: Giao dịch `Serializable` và row-level locking.
  - `src/storage/`: Lưu trữ file ảnh ngoài thư mục `public/`.
- **Ngôn ngữ hiển thị:** Toàn bộ UI, thông báo lỗi, định dạng tiền tệ (VND) và múi giờ (`UTC+7`) dùng tiếng Việt chuẩn.

---

## 4. Quy tắc Review Pull Request (PR)

1. **Quy mô PR:** Giữ PR tập trung vào một mục tiêu rõ ràng; tránh gộp nhiều tính năng không liên quan.
2. **Mô tả PR:** Ghi rõ mục tiêu, các file/luồng bị ảnh hưởng, cách kiểm thử (kèm ảnh chụp màn hình nếu có thay đổi UI).
3. **Checklist bắt buộc trước khi tạo PR:**
   - [ ] `npm.cmd run typecheck` pass
   - [ ] `npm.cmd test` (Unit & DB integration) pass
   - [ ] `npm.cmd run test:e2e` pass (nếu chạm vào luồng UI/API chính)
   - [ ] `npm.cmd run build` pass
4. **Duyệt PR:** Tối thiểu **1 thành viên khác trong nhóm** review và approve trước khi merge vào `main`.

---

## 5. Kỷ luật Bảo mật & Dữ liệu

- **Tuyệt đối không commit secret:** Không commit `.env`, `BETTER_AUTH_SECRET`, mật khẩu DB, API key hoặc chứng chỉ thật. Chỉ cập nhật `.env.example` với giá trị giả lập.
- **Không commit dữ liệu thật / PII:** Không đưa thông tin cá nhân thật (SĐT, địa chỉ, giấy tờ cá nhân) vào repo hoặc file seed. Toàn bộ dữ liệu seed phải là dữ liệu minh họa.
- **Không commit file sinh ra tự động:** `.data/`, `storage/`, `.next/`, `playwright-report/` phải nằm trong `.gitignore`.

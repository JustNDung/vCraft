# Trình diễn vCraft

## Kiểm tra phục hồi khi chốt phân bổ — Phase 4

- Mở cùng yêu cầu đang nhận báo giá ở hai phiên người mua/nghệ nhân. Người mua nhập phân bổ và mở xác nhận; nghệ nhân sửa giá hoặc điều kiện. Khi dữ liệu mới được tải, hộp xác nhận giữ nguyên điều khoản đã xem và khóa nút chốt. Quay lại so sánh giữ số lượng đã nhập; mở lại xác nhận để xem điều khoản hiện tại trước khi chốt.
- Nếu mất phản hồi sau khi gửi xác nhận, ứng dụng kiểm tra lại trạng thái. Khi chưa thể xác định kết quả, gửi lại dùng cùng nội dung và khóa idempotency. Các bài tự động mô phỏng mất phản hồi sau một giao dịch thật và xác nhận chỉ có một phân bổ.
- Lỗi tải lại tạm thời giữ bảng và số lượng, kèm thao tác thử lại. Khi phiên hết hạn, đăng nhập lại là hành động phục hồi; dữ liệu riêng tư không còn hiển thị sau lỗi quyền truy cập.
- Quản trị sửa, ẩn rồi công bố lại một tin: ngày đăng đầu tiên được giữ nguyên, ngày cập nhật hiển thị riêng.

## Luồng trình diễn chính

1. Mở trang chủ, bộ sưu tập, hồ sơ Gốm Nhà Lâm và bản đồ. Chọn sản phẩm và xem giá tham khảo. Giới thiệu dữ liệu hư cấu và ảnh tư liệu.
2. Đăng nhập admin@vcraft.local, vào /quan-tri/nghe-nhan. Duyệt Gốm Bên Sông bằng ghi chú cụ thể.
3. Đăng nhập artisan6@vcraft.local. Cập nhật câu chuyện, tọa độ, giờ mở cửa, ảnh xưởng. Tạo và công bố sản phẩm cốc trong danh mục Cốc & ly.
4. Đăng nhập buyer@vcraft.local. Tạo yêu cầu theo bốn bước: Ý tưởng sản phẩm → Số lượng & thời hạn → Liên hệ & ảnh → Xem lại yêu cầu. Chọn 100 cốc, hạn báo giá trong 7 ngày với giờ đóng nhận cụ thể theo giờ Việt Nam, ngày giao trong 30 ngày. Thêm ảnh tham chiếu riêng tư, lưu nháp và kiểm tra đủ quy cách, tùy chỉnh, ngân sách, liên hệ, ảnh trước khi gửi. Xem cơ sở ghép xưởng.
5. Với artisan1 và artisan2, mở lời mời và xem đầy đủ yêu cầu cùng ảnh tham chiếu được cấp quyền. Chào lần lượt 60 và 50 cốc, giá 75.000 và 80.000 VND. Hoàn thành trước hạn giao.
6. Người mua chọn 60 và 40 cốc. Kiểm tra tổng 100 và giá trị 7.700.000 VND, mở xác nhận và chốt. Có thể trình diễn lỗi khi tổng số lượng thiếu hoặc vượt.
7. Mỗi nghệ nhân bắt đầu sản xuất. Tạo lô gắn với đúng phân bổ, ghi mốc theo thời gian, tải ảnh minh họa và công bố lô. Tải QR và xem nhãn in.
8. Dùng cửa sổ ẩn danh mở URL truy xuất. Thấy sản phẩm, xưởng, số lượng, ngày và dòng thời gian. Mở mã /truy-xuat/bat-trang-demo-4 để minh họa lô chưa công bố.
9. Đánh dấu lô hoàn thành và gửi từng phân bổ. Người mua xác nhận nhận lần lượt. Sau lần đầu yêu cầu còn sản xuất, sau lần cuối yêu cầu Đã nhận đủ.
10. Mở thông báo của hai vai trò và nhật ký quản trị để đối chiếu.

Các yêu cầu demo có sẵn ở trạng thái nháp, đã gửi, đang báo giá, đã chốt, đang sản xuất và đã nhận đủ. Yêu cầu /tai-khoan/yeu-cau-bao-gia/demo-bidding có phương án 2.000 + 1.500 + 1.500 cốc để trình diễn nhanh.

Phase 2: ở tổng quan nghệ nhân, bấm một lời mời trong “Lời mời cần phản hồi” để mở đúng yêu cầu. Các danh sách có tìm kiếm/trạng thái/sắp xếp và phân trang giữ trong URL; dùng Quay lại của trình duyệt để kiểm tra vị trí cũ. Admin mặc định thấy hồ sơ chờ duyệt, chọn “Tất cả” để xem lịch sử. Trên điện thoại, xóa từng chip catalog khi bộ lọc đang đóng. Trong so sánh báo giá, thử vượt số lượng một xưởng để thấy lỗi; chọn đủ 5.000 mới mở xác nhận.

Phase 3: xem các ảnh bìa khác nhau trong bộ sưu tập, mở một sản phẩm và dùng mũi tên/Home/End trên thumbnail. Mở ảnh lớn, đổi ảnh và nhấn Escape để trở về nút mở. Đọc một câu chuyện xưởng rồi chọn “Xem trên bản đồ” để thấy đúng popup. Ở nhật ký QR, phân biệt tư liệu công đoạn với bằng chứng của lô; xem những bước giữ mô tả chữ khi chưa có ảnh phù hợp. Trang `/nguon-anh` có nguồn và giấy phép. Database cũ có thể cập nhật bằng `db:refresh-exhibition` theo README, không cần reset.

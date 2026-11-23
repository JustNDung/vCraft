import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource/noto-serif/vietnamese-400.css";
import "@fontsource/noto-serif/vietnamese-500.css";
import "@fontsource/noto-serif/latin-400.css";
import "@fontsource/noto-serif/latin-500.css";
import "@fontsource/be-vietnam-pro/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/vietnamese-500.css";
import "@fontsource/be-vietnam-pro/vietnamese-600.css";
import "@fontsource/be-vietnam-pro/latin-400.css";
import "@fontsource/be-vietnam-pro/latin-500.css";
import "@fontsource/be-vietnam-pro/latin-600.css";
import "./globals.css";
import { Header } from "@/components/header";
import { Providers } from "@/components/providers";
export const metadata: Metadata = {
  title: { default: "vCraft — Bát Tràng", template: "%s | vCraft — Bát Tràng" },
  description:
    "Khám phá gốm thủ công, những người giữ nghề và hành trình từ đất đến tác phẩm. Kết nối đặt hàng với các xưởng Bát Tràng.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <Providers>
          <a href="#main" className="skip-link">
            Đến nội dung chính
          </a>
          <Header />
          <main id="main" tabIndex={-1}>
            {children}
          </main>
          <footer className="footer">
            <div>
              <Link href="/" className="brand">
                vCraft<span>Bát Tràng</span>
              </Link>
              <p>
                Mỗi nếp đất, một câu chuyện.
                <br />
                Mỗi tác phẩm, một cuộc gặp gỡ.
              </p>
            </div>
            <div>
              <h3>Ghé thăm làng gốm</h3>
              <Link href="/san-pham">Bộ sưu tập gốm</Link>
              <Link href="/xuong">Các xưởng thủ công</Link>
              <Link href="/ban-do">Bản đồ trải nghiệm</Link>
            </div>
            <div>
              <h3>Cùng nhau làm nghề</h3>
              <Link href="/tai-khoan/yeu-cau-bao-gia/moi">Yêu cầu báo giá</Link>
              <Link href="/dang-ky-nghe-nhan">Đăng ký xưởng</Link>
              <Link href="/tin-tuc">Tin cộng đồng</Link>
            </div>
            <div className="footer-bottom">
              <span>© 2026 vCraft. Dự án học phần INT3306.</span>
              <span>
                Dữ liệu xưởng, vị trí và lô sản xuất là minh họa.{" "}
                <Link href="/nguon-anh">Nguồn ảnh</Link>
              </span>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}

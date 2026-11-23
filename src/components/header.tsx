"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { Menu, X, UserRound } from "lucide-react";
export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);
  const links = [
    ["/san-pham", "Bộ sưu tập"],
    ["/xuong", "Những người giữ nghề"],
    ["/ban-do", "Bản đồ làng gốm"],
    ["/tin-tuc", "Chuyện làng"],
  ];
  return (
    <>
      <div className="top-strip">
        Tinh hoa làng nghề, muôn phương lan tỏa <span>Bát Tràng, Hà Nội</span>
      </div>
      <header className="site-header">
        <Link
          href="/"
          className="brand"
          aria-label="vCraft Bát Tràng, trang chủ"
        >
          vCraft<span>Bát Tràng</span>
        </Link>
        <nav
          id="primary-menu"
          aria-label="Điều hướng chính"
          className={open ? "nav open" : "nav"}
        >
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={path.startsWith(href) ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
          <Link
            className="nav-account"
            href="/tai-khoan"
            onClick={() => setOpen(false)}
          >
            <UserRound size={18} /> Tài khoản
          </Link>
        </nav>
        <button
          ref={toggle}
          aria-controls="primary-menu"
          className="icon-button menu-toggle"
          aria-label={open ? "Đóng menu" : "Mở menu"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </header>
    </>
  );
}

"use client";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { createAuthClient } from "better-auth/react";
export const authClient = createAuthClient();
export function AuthForm({ register = false }: { register?: boolean }) {
  const cache = useQueryClient();
  const form = useForm<{ name: string; email: string; password: string }>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const params = useSearchParams();
  return (
    <div className="auth-layout container">
      <div className="auth-story">
        <img
          src="/images/clay.webp"
          alt="Một người thợ chăm chút cho chiếc bình gốm"
        />
        <div>
          <h2>
            Câu chuyện tiếp theo,
            <br />
            có bạn trong đó.
          </h2>
          <p>Kết nối với những người giữ nghề Bát Tràng.</p>
        </div>
      </div>
      <section className="auth-panel">
        <h1>{register ? "Cùng vCraft kết nối" : "Chào bạn trở lại"}</h1>
        <p>
          {register
            ? "Tạo tài khoản người mua để gửi yêu cầu và theo dõi đơn hàng."
            : "Đăng nhập để tiếp tục câu chuyện của bạn."}
        </p>
        <form
          onSubmit={form.handleSubmit(async (d) => {
            setPending(true);
            setError("");
            try {
              const r = register
                ? await authClient.signUp.email(d)
                : await authClient.signIn.email(d);
              if (r.error) {
                setError(
                  r.error.code === "USER_ALREADY_EXISTS"
                    ? "Email đã có tài khoản. Hãy đăng nhập."
                    : "Email hoặc mật khẩu chưa hợp lệ. Vui lòng kiểm tra lại.",
                );
                return;
              }
              cache.clear();
              const next = params.get("next");
              const destination = new URL(
                next || "/tai-khoan",
                location.origin,
              );
              router.push(
                destination.origin === location.origin
                  ? destination.pathname + destination.search
                  : "/tai-khoan",
              );
              router.refresh();
            } catch {
              setError("Không kết nối được máy chủ. Vui lòng thử lại.");
            } finally {
              setPending(false);
            }
          })}
        >
          {register && (
            <label>
              Họ và tên
              <input
                autoComplete="name"
                {...form.register("name", {
                  required: "Nhập họ tên.",
                  minLength: 2,
                })}
              />
            </label>
          )}
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              {...form.register("email", { required: "Nhập email." })}
            />
          </label>
          <label>
            Mật khẩu
            <input
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              {...form.register("password", {
                required: "Nhập mật khẩu.",
                minLength: {
                  value: 10,
                  message: "Mật khẩu cần ít nhất 10 ký tự.",
                },
              })}
            />
            <small>Ít nhất 10 ký tự.</small>
          </label>
          {Object.entries(form.formState.errors).map(([k, e]) => (
            <p key={k} role="alert" className="error-text">
              {e.message}
            </p>
          ))}
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          <button disabled={pending}>
            {pending ? "Đang xử lý…" : register ? "Tạo tài khoản" : "Đăng nhập"}
          </button>
        </form>
        <p>
          {register ? "Đã có tài khoản?" : "Chưa có tài khoản?"}{" "}
          <Link
            href={
              (register ? "/dang-nhap" : "/dang-ky") +
              (params.get("next")
                ? "?next=" + encodeURIComponent(params.get("next")!)
                : "")
            }
          >
            {register ? "Đăng nhập" : "Đăng ký"}
          </Link>
        </p>
        <Link className="underlined" href="/dang-ky-nghe-nhan">
          Bạn là người làm gốm? Đăng ký xưởng
        </Link>
      </section>
    </div>
  );
}

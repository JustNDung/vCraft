"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { createAuthClient } from "better-auth/react";
export const authClient = createAuthClient();
export function AuthForm({ register = false }: { register?: boolean }) {
  const cache = useQueryClient();
  const formId = useId();
  const errorRef = useRef<HTMLParagraphElement>(null);
  const form = useForm<{ name: string; email: string; password: string }>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const params = useSearchParams();
  const errors = form.formState.errors;
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);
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
          noValidate
          aria-busy={pending}
          onChange={() => error && setError("")}
          onSubmit={form.handleSubmit(
            async (d) => {
              setPending(true);
              setError("");
              try {
                const r = register
                  ? await authClient.signUp.email(d)
                  : await authClient.signIn.email(d);
                if (r.error) {
                  const { code, status } = r.error;
                  if (status === 429 || code === "TOO_MANY_REQUESTS")
                    setError(
                      "Bạn đã thử quá nhiều lần. Vui lòng đợi khoảng một phút rồi thử lại.",
                    );
                  else if (status >= 500)
                    setError(
                      "Máy chủ đang gặp sự cố. Thông tin bạn nhập vẫn được giữ lại; vui lòng thử lại sau.",
                    );
                  else if (status === 0)
                    setError(
                      "Không kết nối được máy chủ. Kiểm tra kết nối mạng rồi thử lại.",
                    );
                  else if (
                    code === "USER_ALREADY_EXISTS" ||
                    code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
                  )
                    setError(
                      "Email đã có tài khoản. Hãy chọn Đăng nhập bên dưới.",
                    );
                  else if (
                    [
                      "INVALID_EMAIL_OR_PASSWORD",
                      "INVALID_PASSWORD",
                      "USER_NOT_FOUND",
                    ].includes(code || "")
                  )
                    setError(
                      "Email hoặc mật khẩu chưa đúng. Vui lòng kiểm tra lại.",
                    );
                  else if (code === "EMAIL_NOT_VERIFIED")
                    setError(
                      "Email chưa được xác minh. Vui lòng mở thư xác minh rồi đăng nhập lại.",
                    );
                  else
                    setError(
                      register
                        ? "Chưa tạo được tài khoản. Kiểm tra thông tin và thử lại."
                        : "Chưa đăng nhập được. Vui lòng thử lại sau.",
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
            },
            () => setError(""),
          )}
        >
          {register && (
            <label htmlFor={`${formId}-name`}>
              <span id={`${formId}-name-label`}>Họ và tên</span>
              <input
                id={`${formId}-name`}
                aria-labelledby={`${formId}-name-label`}
                autoComplete="name"
                aria-invalid={!!errors.name}
                aria-describedby={
                  errors.name ? `${formId}-name-error` : undefined
                }
                {...form.register("name", {
                  required: "Nhập họ tên.",
                  setValueAs: (value: string) => value.trim(),
                  minLength: {
                    value: 2,
                    message: "Họ tên cần ít nhất 2 ký tự.",
                  },
                  maxLength: {
                    value: 100,
                    message: "Họ tên tối đa 100 ký tự.",
                  },
                })}
              />
              {errors.name && (
                <span
                  id={`${formId}-name-error`}
                  role="alert"
                  className="error-text"
                >
                  {errors.name.message}
                </span>
              )}
            </label>
          )}
          <label htmlFor={`${formId}-email`}>
            <span id={`${formId}-email-label`}>Email</span>
            <input
              id={`${formId}-email`}
              aria-labelledby={`${formId}-email-label`}
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={!!errors.email}
              aria-describedby={
                errors.email ? `${formId}-email-error` : undefined
              }
              {...form.register("email", {
                required: "Nhập email.",
                setValueAs: (value: string) => value.trim(),
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: "Nhập email hợp lệ, ví dụ ten@example.com.",
                },
              })}
            />
            {errors.email && (
              <span
                id={`${formId}-email-error`}
                role="alert"
                className="error-text"
              >
                {errors.email.message}
              </span>
            )}
          </label>
          <label htmlFor={`${formId}-password`}>
            <span id={`${formId}-password-label`}>Mật khẩu</span>
            <input
              id={`${formId}-password`}
              aria-labelledby={`${formId}-password-label`}
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              aria-invalid={!!errors.password}
              aria-describedby={
                [
                  register ? `${formId}-password-hint` : "",
                  errors.password ? `${formId}-password-error` : "",
                ]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              {...form.register("password", {
                required: "Nhập mật khẩu.",
                ...(register
                  ? {
                      minLength: {
                        value: 10,
                        message: "Mật khẩu cần ít nhất 10 ký tự.",
                      },
                      maxLength: {
                        value: 128,
                        message: "Mật khẩu tối đa 128 ký tự.",
                      },
                    }
                  : {}),
              })}
            />
            {register && (
              <small id={`${formId}-password-hint`}>Từ 10 đến 128 ký tự.</small>
            )}
            {errors.password && (
              <span
                id={`${formId}-password-error`}
                role="alert"
                className="error-text"
              >
                {errors.password.message}
              </span>
            )}
          </label>
          {error && (
            <p ref={errorRef} tabIndex={-1} role="alert" className="error-text">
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

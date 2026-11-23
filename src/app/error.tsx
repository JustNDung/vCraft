"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="container empty">
      <h1>Chưa thể tải nội dung</h1>
      <p>
        Kiểm tra kết nối rồi thử lại. Nếu đang chạy cục bộ, hãy kiểm tra
        PostgreSQL.
      </p>
      <button onClick={reset}>Thử lại</button>
    </div>
  );
}

import Link from "next/link";
export default function NotFound() {
  return (
    <div className="container empty">
      <h1>Chưa tìm thấy trang này</h1>
      <p>Nội dung chưa được công bố hoặc đường dẫn không còn phù hợp.</p>
      <Link className="button" href="/">
        Về trang chủ
      </Link>
    </div>
  );
}

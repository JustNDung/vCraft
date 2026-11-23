import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import {
  Home,
  Catalog,
  ProductDetail,
  WorkshopDirectory,
  WorkshopDetail,
  MapPage,
  Provenance,
  News,
} from "@/components/public-pages";
import { AuthForm } from "@/components/auth-form";
import { Workspace } from "@/components/workspace";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { path = [] } = await params;
  const query = await searchParams;
  const [root, slug] = path;
  if (
    (["san-pham", "xuong", "truy-xuat", "tin-tuc"].includes(root) &&
      path.length > 2) ||
    (["ban-do", "dang-nhap", "dang-ky", "nguon-anh"].includes(root) &&
      path.length > 1)
  )
    notFound();
  if (!root) return <Home />;
  if (root === "san-pham")
    return slug ? <ProductDetail slug={slug} /> : <Catalog params={query} />;
  if (root === "xuong")
    return slug ? <WorkshopDetail slug={slug} /> : <WorkshopDirectory />;
  if (root === "ban-do") return <MapPage />;
  if (root === "truy-xuat" && slug) return <Provenance code={slug} />;
  if (root === "tin-tuc") return <News slug={slug} />;
  if (["dang-nhap", "dang-ky"].includes(root))
    return <AuthForm register={root === "dang-ky"} />;
  if (root === "nguon-anh")
    return (
      <div className="container section narrow">
        <h1>Nguồn ảnh & dữ liệu minh họa</h1>
        <p>
          Ảnh minh họa nghề gốm; không đại diện cho danh tính hay sản phẩm của
          các hộ hư cấu.
        </p>
        <ul>
          <li>Hang Thu / Pexels: bộ sưu tập bình gốm, ảnh 32877675.</li>
          <li>Yan Krukau / Pexels: bàn xoay, ảnh 6611455.</li>
          <li>Vitaly Gariev / Pexels: xưởng Việt Nam, ảnh 36713995.</li>
          <li>Pexels: ảnh 16776450 và 4706139.</li>
          <li>Jason Leung / Unsplash: bình gốm, GztJAW5Qzis.</li>
        </ul>
        <p>
          Ảnh được tải, nén WebP và hiển thị theo{" "}
          <a href="https://www.pexels.com/license/">giấy phép Pexels</a> hoặc{" "}
          <a href="https://unsplash.com/license">Unsplash</a>. Nguồn đầy đủ nằm
          trong ASSETS.md của mã nguồn.
        </p>
      </div>
    );
  if (
    ["tai-khoan", "nghe-nhan", "quan-tri", "dang-ky-nghe-nhan"].includes(root)
  ) {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session)
      redirect(
        `/dang-nhap?next=${encodeURIComponent("/" + path.join("/") + (Object.keys(query).length ? "?" + new URLSearchParams(query as Record<string, string>) : ""))}`,
      );
    const actualRole = (await import("@/lib/db")).db;
    const account = await actualRole.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });
    if (root === "tai-khoan" && !slug && account?.role !== "BUYER")
      redirect(account?.role === "ADMIN" ? "/quan-tri" : "/nghe-nhan");
    return <Workspace path={path} query={query} />;
  }
  notFound();
}

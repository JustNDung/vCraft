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
import { ImageCredits } from "@/components/image-credits";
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
  if (root === "ban-do") return <MapPage workshopId={query.workshop} />;
  if (root === "truy-xuat" && slug) return <Provenance code={slug} />;
  if (root === "tin-tuc") return <News slug={slug} />;
  if (["dang-nhap", "dang-ky"].includes(root))
    return <AuthForm register={root === "dang-ky"} />;
  if (root === "nguon-anh") return <ImageCredits />;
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

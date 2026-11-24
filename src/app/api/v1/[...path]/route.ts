import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppError, check } from "@/lib/errors";
import { ZodError, z } from "zod";
import { Actor } from "@/services/policy";
import * as quotes from "@/services/quotes";
import * as content from "@/services/content";
import * as queries from "@/services/queries";
import { workspaceList } from "@/services/workspace-lists";
import { upload, readableMedia } from "@/services/media";
import { storage } from "@/storage/local";
import QRCode from "qrcode";
export const runtime = "nodejs";
const limits = new Map<string, { count: number; until: number }>();
async function handle(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  try {
    const { path } = await params;
    const [resource, id, action] = path;
    const mutation = !["GET", "HEAD"].includes(req.method);
    if (mutation) {
      check(
        req.headers.get("origin") ===
          new URL(process.env.APP_URL || "http://localhost:3000").origin,
        "Nguồn yêu cầu không hợp lệ.",
        403,
      );
    }
    const session = await auth.api.getSession({ headers: req.headers });
    const user: Actor | null = session
      ? await db.user.findUnique({
          where: { id: session.user.id },
          select: { id: true, role: true },
        })
      : null;
    if (resource === "catalog" && !mutation)
      return NextResponse.json({
        data: await queries.catalog(req.nextUrl.searchParams),
      });
    if (resource === "batch" && !mutation)
      return NextResponse.json({ data: await queries.publicBatch(id) });
    if (resource === "media" && !mutation) {
      const asset = await readableMedia(id, user);
      const bytes = await storage.get(
        req.nextUrl.searchParams.has("thumb") ? asset.thumbnailKey : asset.key,
      );
      return new NextResponse(new Uint8Array(bytes), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": asset.private
            ? "private, no-store"
            : "public, max-age=3600",
        },
      });
    }
    if (resource === "qr" && !mutation) {
      const b = await db.productionBatch.findUnique({
        where: { id },
        include: { workshop: true },
      });
      check(
        b &&
          (b.published ||
            user?.id === b.workshop.ownerId ||
            user?.role === "ADMIN"),
        "Không tìm thấy lô.",
        404,
      );
      const url = `${process.env.APP_URL || "http://localhost:3000"}/truy-xuat/${b.publicCode}`;
      const bytes = await QRCode.toBuffer(url, {
        width: 512,
        margin: 3,
        errorCorrectionLevel: "M",
      });
      return new NextResponse(new Uint8Array(bytes), {
        headers: {
          "Content-Type": "image/png",
          ...(req.nextUrl.searchParams.has("download")
            ? {
                "Content-Disposition": `attachment; filename="vcraft-${b.publicCode}.png"`,
              }
            : {}),
        },
      });
    }
    check(user, "Vui lòng đăng nhập để tiếp tục.", 401);
    if (mutation) {
      const now = Date.now();
      if (limits.size > 10000)
        for (const [k, v] of limits) if (v.until < now) limits.delete(k);
      const l = limits.get(user.id);
      if (!l || l.until < now)
        limits.set(user.id, { count: 1, until: now + 60000 });
      else {
        check(
          l.count++ < 90,
          "Bạn thao tác quá nhanh. Thử lại sau một phút.",
          429,
        );
      }
    }
    let result: unknown;
    if (!mutation) {
      if (resource === "workspace") result = await queries.workspace(user);
      else if (resource === "workspace-list")
        result = await workspaceList(user, req.nextUrl.searchParams);
      else if (resource === "quotes" && id)
        result = await queries.quoteDetail(user, id);
      else throw new AppError(404, "Không tìm thấy dữ liệu.");
    } else if (resource === "uploads") {
      check(
        Number(req.headers.get("content-length") || 0) < 70 * 1024 * 1024,
        "Tệp quá lớn.",
        413,
      );
      result = await upload(user, await req.formData());
    } else {
      const body = req.method === "DELETE" ? {} : await req.json();
      if (resource === "quotes") {
        if (action === "submit") result = await quotes.submitQuote(user, id);
        else if (action === "bid") result = await quotes.bid(user, id, body);
        else if (action === "accept")
          result = await quotes.accept(user, id, body);
        else if (action === "cancel")
          result = await quotes.cancelQuote(user, id);
        else if (action === "route")
          result = await quotes.routeRequest(
            user,
            id,
            z
              .object({ workshopIds: z.array(z.string()).min(1).max(100) })
              .parse(body).workshopIds,
          );
        else if (action === "proposal")
          result = await quotes.propose(user, id, body.selections);
        else if (req.method === "DELETE")
          result = await quotes.cancelQuote(user, id, true);
        else result = await quotes.saveQuote(user, body, id);
      } else if (resource === "allocations")
        result = await quotes.transitionAllocation(user, id, action);
      else if (resource === "workshop")
        result = await content.saveWorkshop(user, body);
      else if (resource === "applications")
        result = await content.reviewWorkshop(user, id, body);
      else if (resource === "products")
        result = await content.saveProduct(user, body, id);
      else if (resource === "batches")
        result =
          action === "milestones"
            ? await content.saveMilestone(user, id, body, body.id)
            : await content.saveBatch(user, body, id);
      else if (resource === "news")
        result = await content.saveNews(user, body, id);
      else if (resource === "categories")
        result = await content.saveCategory(user, body, id);
      else if (resource === "certificates")
        result = await content.saveCertificate(user, body, id);
      else if (resource === "profile") {
        const d = z
          .object({
            name: z.string().trim().min(2).max(100),
            organization: z.string().max(200),
            phone: z.string().max(30),
          })
          .parse(body);
        result = await db.user.update({
          where: { id: user.id },
          data: d,
          select: { id: true, name: true },
        });
      } else if (resource === "notifications") {
        result = await db.notification.updateMany({
          where: { userId: user.id, ...(id ? { id } : {}) },
          data: { readAt: new Date() },
        });
      } else throw new AppError(404, "Không tìm thấy thao tác.");
    }
    return NextResponse.json({ data: result });
  } catch (e) {
    if (e instanceof ZodError)
      return NextResponse.json(
        {
          error: {
            message: "Kiểm tra lại các trường thông tin.",
            fields: e.flatten().fieldErrors,
          },
        },
        { status: 422 },
      );
    if (e instanceof AppError)
      return NextResponse.json(
        { error: { message: e.message } },
        { status: e.status },
      );
    console.error(e);
    return NextResponse.json(
      { error: { message: "Không thể hoàn tất thao tác. Vui lòng thử lại." } },
      { status: 500 },
    );
  }
}
export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;

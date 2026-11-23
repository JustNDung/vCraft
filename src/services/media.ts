import sharp from "sharp";
import { db } from "@/lib/db";
import { check } from "@/lib/errors";
import { storage } from "@/storage/local";
import { Actor } from "./policy";
export async function upload(user: Actor, form: FormData) {
  const files = form.getAll("files") as File[];
  const isPrivate = form.get("private") === "true";
  check(
    files.length > 0 &&
      files.length <= Number(process.env.UPLOAD_MAX_FILES || 8),
    "Chọn từ 1 đến 8 ảnh.",
  );
  const written: string[] = [];
  const results = [];
  try {
    for (const f of files) {
      check(
        f instanceof File &&
          f.size > 0 &&
          f.size <= Number(process.env.UPLOAD_MAX_MB || 8) * 1024 * 1024,
        "Ảnh vượt dung lượng cho phép (8 MB).",
        413,
      );
      const raw = Buffer.from(await f.arrayBuffer());
      let meta;
      try {
        meta = await sharp(raw, { limitInputPixels: 40000000 }).metadata();
      } catch {
        check(false, "Không đọc được nội dung ảnh.", 415);
      }
      check(
        meta && ["jpeg", "png", "webp"].includes(meta.format),
        "Chỉ chấp nhận nội dung JPEG, PNG, WebP.",
        415,
      );
      const id = crypto.randomUUID();
      const key = `${id}.webp`,
        thumbnailKey = `${id}-thumb.webp`;
      const image = await sharp(raw, { limitInputPixels: 40000000 })
        .rotate()
        .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer({ resolveWithObject: true });
      await storage.put(key, image.data);
      written.push(key);
      await storage.put(
        thumbnailKey,
        await sharp(image.data)
          .resize(480, 480, { fit: "inside", withoutEnlargement: true })
          .webp({ quality: 78 })
          .toBuffer(),
      );
      written.push(thumbnailKey);
      results.push({
        ownerId: user.id,
        key,
        thumbnailKey,
        width: image.info.width,
        height: image.info.height,
        mime: "image/webp",
        private: isPrivate,
      });
    }
    return await db.$transaction(
      results.map((data) => db.mediaAsset.create({ data })),
    );
  } catch (e) {
    await Promise.all(written.map((k) => storage.remove(k)));
    throw e;
  }
}
export async function readableMedia(id: string, user: Actor | null) {
  const asset = await db.mediaAsset.findUnique({
    where: { id },
    include: {
      documents: { include: { application: { include: { workshop: true } } } },
      references: {
        include: {
          quote: { include: { invitations: { include: { workshop: true } } } },
        },
      },
      products: { include: { product: { include: { workshop: true } } } },
      workshops: { include: { workshop: true } },
      milestones: { include: { milestone: { include: { batch: true } } } },
      news: true,
      certificates: { include: { workshop: true } },
    },
  });
  check(asset, "Không tìm thấy ảnh.", 404);
  if (user && (asset.ownerId === user.id || user.role === "ADMIN"))
    return asset;
  if (asset.private) {
    check(
      user &&
        asset.references.some(
          (r) =>
            r.quote.buyerId === user.id ||
            r.quote.invitations.some((i) => i.workshop.ownerId === user.id),
        ),
      "Bạn không có quyền xem tài liệu.",
      403,
    );
  } else
    check(
      asset.products.some(
        (m) =>
          m.product.published &&
          !m.product.archived &&
          m.product.workshop.status === "APPROVED",
      ) ||
        asset.workshops.some((m) => m.workshop.status === "APPROVED") ||
        asset.milestones.some((m) => m.milestone.batch.published) ||
        asset.news.some((n) => n.published && !n.archived) ||
        asset.certificates.some((c) => c.workshop.status === "APPROVED"),
      "Ảnh chưa công bố.",
      404,
    );
  return asset;
}

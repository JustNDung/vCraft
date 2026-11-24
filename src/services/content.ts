import { db } from "@/lib/db";
import { check } from "@/lib/errors";
import {
  batchSchema,
  milestoneSchema,
  productSchema,
  workshopSchema,
  newsSchema,
} from "@/lib/schemas";
import { slugify } from "@/lib/format";
import { Actor, role, artisan, ownedMedia } from "./policy";
import { serial } from "@/persistence/transactions";
import { audit, notify } from "./quotes";
import { z } from "zod";
export async function saveWorkshop(user: Actor, input: unknown) {
  role(user, "BUYER", "ARTISAN");
  const { mediaIds, documentIds, categoryIds, openingHours, ...d } =
    workshopSchema.parse(input);
  await ownedMedia(user, mediaIds);
  await ownedMedia(user, documentIds, true);
  check(
    new Set(openingHours.map((h) => h.weekday)).size === openingHours.length,
    "Mỗi ngày chỉ có một khung giờ.",
  );
  return serial(async (tx) => {
    const old = await tx.workshop.findUnique({ where: { ownerId: user.id } });
    if (!old && user.role === "BUYER")
      check(
        !(await tx.quoteRequest.count({ where: { buyerId: user.id } })),
        "Tài khoản đang có lịch sử mua hàng. Dùng email khác để đăng ký xưởng.",
        409,
      );
    check(
      !old || old.status !== "SUSPENDED",
      "Xưởng đang tạm ngừng; liên hệ quản trị viên.",
      403,
    );
    const w = old
      ? await tx.workshop.update({
          where: { id: old.id },
          data: {
            ...d,
            status: old.status === "REJECTED" ? "PENDING" : old.status,
          },
        })
      : await tx.workshop.create({
          data: {
            ...d,
            slug: `${slugify(d.name)}-${crypto.randomUUID().slice(0, 6)}`,
            ownerId: user.id,
          },
        });
    await tx.user.update({ where: { id: user.id }, data: { role: "ARTISAN" } });
    await tx.workshopSpecialty.deleteMany({ where: { workshopId: w.id } });
    await tx.workshopSpecialty.createMany({
      data: categoryIds.map((categoryId) => ({ categoryId, workshopId: w.id })),
    });
    await tx.workshopOpeningHours.deleteMany({ where: { workshopId: w.id } });
    await tx.workshopOpeningHours.createMany({
      data: openingHours.map((h) => ({ ...h, workshopId: w.id })),
    });
    await tx.workshopMedia.deleteMany({ where: { workshopId: w.id } });
    await tx.workshopMedia.createMany({
      data: mediaIds.map((assetId, position) => ({
        assetId,
        position,
        workshopId: w.id,
      })),
    });
    const app = await tx.workshopApplication.upsert({
      where: { workshopId: w.id },
      create: { workshopId: w.id },
      update: { submittedAt: new Date() },
    });
    await tx.applicationDocument.deleteMany({
      where: { applicationId: app.id },
    });
    await tx.applicationDocument.createMany({
      data: documentIds.map((assetId) => ({ assetId, applicationId: app.id })),
    });
    await audit(tx, user, "workshop", w.id, "Lưu hồ sơ");
    return w;
  });
}
export async function reviewWorkshop(user: Actor, id: string, input: unknown) {
  role(user, "ADMIN");
  const d = z
    .object({
      status: z.enum(["APPROVED", "REJECTED", "SUSPENDED"]),
      notes: z.string().trim().min(5).max(2000),
    })
    .parse(input);
  return serial(async (tx) => {
    const w = await tx.workshop.findUnique({ where: { id } });
    check(w, "Không tìm thấy xưởng.", 404);
    const allowed: Record<string, string[]> = {
      PENDING: ["APPROVED", "REJECTED"],
      APPROVED: ["SUSPENDED"],
      SUSPENDED: ["APPROVED"],
      REJECTED: [],
    };
    check(
      allowed[w.status].includes(d.status),
      "Trạng thái hồ sơ không cho phép quyết định này.",
      409,
    );
    await tx.workshop.update({ where: { id }, data: { status: d.status } });
    await tx.workshopApplication.update({
      where: { workshopId: id },
      data: { notes: d.notes, reviewedAt: new Date() },
    });
    await notify(tx, w.ownerId, `Hồ sơ xưởng: ${d.notes}`, "/nghe-nhan");
    await audit(tx, user, "workshop", id, d.status, { notes: d.notes });
    return { id };
  });
}
export async function saveProduct(user: Actor, input: unknown, id?: string) {
  const w = await artisan(user);
  const { mediaIds, ...d } = productSchema.parse(input);
  await ownedMedia(user, mediaIds);
  check(
    await db.category.count({ where: { id: d.categoryId, active: true } }),
    "Danh mục không hoạt động.",
  );
  return serial(async (tx) => {
    const fresh = await tx.workshop.findUniqueOrThrow({ where: { id: w.id } });
    check(fresh.status === "APPROVED", "Xưởng chưa được duyệt.", 403);
    if (id)
      check(
        await tx.product.count({ where: { id, workshopId: w.id } }),
        "Không có quyền sửa sản phẩm.",
        403,
      );
    const p = id
      ? await tx.product.update({ where: { id }, data: d })
      : await tx.product.create({
          data: {
            ...d,
            workshopId: w.id,
            slug: `${slugify(d.name)}-${crypto.randomUUID().slice(0, 6)}`,
          },
        });
    await tx.productMedia.deleteMany({ where: { productId: p.id } });
    await tx.productMedia.createMany({
      data: mediaIds.map((assetId, position) => ({
        assetId,
        position,
        productId: p.id,
      })),
    });
    await audit(tx, user, "product", p.id, "Lưu sản phẩm");
    return p;
  });
}
export async function saveBatch(user: Actor, input: unknown, id?: string) {
  const w = await artisan(user, false);
  const d = batchSchema.parse(input);
  check(d.startedAt <= new Date(), "Ngày bắt đầu không được ở tương lai.");
  if (d.completedAt)
    check(
      d.completedAt >= d.startedAt && d.completedAt <= new Date(),
      "Ngày hoàn thành không hợp lệ.",
    );
  return serial(async (tx) => {
    const old = id
      ? await tx.productionBatch.findUnique({ where: { id } })
      : null;
    if (id) check(old?.workshopId === w.id, "Không có quyền sửa lô.", 403);
    check(
      !old || old.productId === d.productId,
      "Không đổi sản phẩm của lô đã tạo.",
    );
    check(
      !old || old.allocationId === (d.allocationId || null),
      "Không chuyển lô sang phân bổ khác.",
    );
    const product = await tx.product.findUnique({ where: { id: d.productId } });
    check(product?.workshopId === w.id, "Sản phẩm không thuộc xưởng.", 403);
    const fresh = await tx.workshop.findUniqueOrThrow({ where: { id: w.id } });
    check(
      fresh.status === "APPROVED" ||
        (fresh.status === "SUSPENDED" && !!d.allocationId && !d.published),
      "Xưởng chỉ được xử lý lô nháp cho cam kết cũ khi tạm ngừng.",
      403,
    );
    if (d.allocationId) {
      await tx.$queryRaw`SELECT id FROM "FulfillmentAllocation" WHERE id=${d.allocationId} FOR UPDATE`;
      const a = await tx.fulfillmentAllocation.findUnique({
        where: { id: d.allocationId },
      });
      check(
        a?.workshopId === w.id && a.status === "IN_PRODUCTION",
        "Phân bổ cần thuộc xưởng và đang sản xuất.",
      );
      const request = await tx.quoteRequest.findUniqueOrThrow({
        where: { id: a.quoteId },
        select: { categoryId: true },
      });
      check(
        product.categoryId === request.categoryId,
        "Sản phẩm của lô phải cùng danh mục với đơn hàng.",
      );
      const total = await tx.productionBatch.aggregate({
        where: { allocationId: a.id, id: { not: id || "" } },
        _sum: { quantity: true },
      });
      check(
        (total._sum.quantity || 0) + d.quantity <= a.quantity,
        "Số lượng lô vượt phân bổ.",
      );
    }
    if (old) {
      const ms = await tx.productionMilestone.findMany({
        where: { batchId: old.id },
      });
      check(
        ms.every(
          (m) =>
            m.occurredAt >= d.startedAt &&
            (!d.completedAt || m.occurredAt <= d.completedAt),
        ),
        "Ngày lô không bao phủ các mốc đã ghi.",
      );
      if (old.published) check(d.published, "Không được ẩn lô đã công bố.");
    }
    const b = old
      ? await tx.productionBatch.update({
          where: { id: old.id },
          data: { ...d, allocationId: d.allocationId || null },
        })
      : await tx.productionBatch.create({
          data: {
            ...d,
            allocationId: d.allocationId || null,
            workshopId: w.id,
          },
        });
    await audit(
      tx,
      user,
      "batch",
      b.id,
      old?.published ? "Hiệu chỉnh lô công bố" : "Lưu lô",
      {
        before: old ? JSON.parse(JSON.stringify(old)) : null,
        after: JSON.parse(JSON.stringify(b)),
      },
    );
    return b;
  });
}
export async function saveMilestone(
  user: Actor,
  batchId: string,
  input: unknown,
  id?: string,
) {
  const w = await artisan(user, false);
  const { mediaIds, ...d } = milestoneSchema.parse(input);
  await ownedMedia(user, mediaIds);
  return serial(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "ProductionBatch" WHERE id=${batchId} FOR UPDATE`;
    const b = await tx.productionBatch.findUnique({
      where: { id: batchId },
      include: { milestones: true },
    });
    check(b?.workshopId === w.id, "Không tìm thấy lô.", 404);
    const fresh = await tx.workshop.findUniqueOrThrow({ where: { id: w.id } });
    check(
      fresh.status === "APPROVED" ||
        (fresh.status === "SUSPENDED" && b.allocationId && !b.published),
      "Không thể công bố nội dung khi xưởng tạm ngừng.",
      403,
    );
    check(
      d.occurredAt >= b.startedAt &&
        d.occurredAt <= new Date() &&
        (!b.completedAt || d.occurredAt <= b.completedAt),
      "Ngày mốc không nằm trong thời gian sản xuất.",
    );
    const other = b.milestones.filter((m) => m.id !== id);
    check(
      other.every(
        (m) =>
          m.position !== d.position &&
          (m.position < d.position
            ? m.occurredAt <= d.occurredAt
            : m.occurredAt >= d.occurredAt),
      ),
      "Thứ tự và thời gian các mốc phải nhất quán.",
    );
    if (id)
      check(
        b.milestones.some((m) => m.id === id),
        "Không tìm thấy mốc.",
        404,
      );
    const old = b.milestones.find((m) => m.id === id);
    const m = id
      ? await tx.productionMilestone.update({ where: { id }, data: d })
      : await tx.productionMilestone.create({
          data: { ...d, batchId, creatorId: user.id },
        });
    await tx.milestoneMedia.deleteMany({ where: { milestoneId: m.id } });
    await tx.milestoneMedia.createMany({
      data: mediaIds.map((assetId, position) => ({
        assetId,
        position,
        milestoneId: m.id,
      })),
    });
    await audit(
      tx,
      user,
      "batch",
      batchId,
      b.published ? "Hiệu chỉnh thông tin công bố" : "Ghi mốc",
      {
        before: old ? JSON.parse(JSON.stringify(old)) : null,
        after: JSON.parse(JSON.stringify(m)),
        mediaIds,
      },
    );
    return m;
  });
}
export async function saveNews(user: Actor, input: unknown, id?: string) {
  role(user, "ADMIN");
  const d = newsSchema.parse(input);
  if (d.coverId) await ownedMedia(user, [d.coverId]);
  return serial(async (tx) => {
    const old = id ? await tx.newsPost.findUnique({ where: { id } }) : null;
    if (id) check(old, "Không tìm thấy tin.", 404);
    const data = {
      ...d,
      coverId: d.coverId || null,
      publishedAt: old?.publishedAt ?? (d.published ? new Date() : null),
    };
    const n = id
      ? await tx.newsPost.update({ where: { id }, data })
      : await tx.newsPost.create({ data });
    await audit(tx, user, "news", n.id, "Lưu tin");
    return n;
  });
}
export async function saveCategory(user: Actor, input: unknown, id?: string) {
  role(user, "ADMIN");
  const d = z
    .object({
      name: z.string().trim().min(2).max(100),
      active: z.boolean().default(true),
    })
    .parse(input);
  return serial(async (tx) => {
    const c = id
      ? await tx.category.update({ where: { id }, data: d })
      : await tx.category.create({ data: { ...d, slug: slugify(d.name) } });
    await audit(tx, user, "category", c.id, "Lưu danh mục");
    return c;
  });
}

export async function saveCertificate(
  user: Actor,
  input: unknown,
  id?: string,
) {
  const workshop = await artisan(user);
  const values = z
    .object({
      title: z.string().trim().min(3).max(200),
      issuer: z.string().trim().min(2).max(200),
      issuedAt: z.coerce.date().max(new Date()),
      mediaIds: z.array(z.string()).length(1, "Chọn đúng một ảnh chứng nhận."),
    })
    .parse(input);
  await ownedMedia(user, values.mediaIds);
  return serial(async (tx) => {
    const fresh = await tx.workshop.findUniqueOrThrow({
      where: { id: workshop.id },
    });
    check(
      fresh.status === "APPROVED",
      "Xưởng cần được duyệt để công bố chứng nhận.",
      403,
    );
    if (id)
      check(
        await tx.workshopCertificate.count({
          where: { id, workshopId: workshop.id },
        }),
        "Không tìm thấy chứng nhận.",
        404,
      );
    const data = {
      title: values.title,
      issuer: values.issuer,
      issuedAt: values.issuedAt,
      assetId: values.mediaIds[0],
    };
    const certificate = id
      ? await tx.workshopCertificate.update({ where: { id }, data })
      : await tx.workshopCertificate.create({
          data: { ...data, workshopId: workshop.id },
        });
    await audit(
      tx,
      user,
      "certificate",
      certificate.id,
      "Lưu chứng nhận công khai",
    );
    return certificate;
  });
}

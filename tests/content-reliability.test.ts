import "dotenv/config";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { db } from "../src/lib/db";
import {
  saveBatch,
  saveCertificate,
  saveMilestone,
  saveNews,
  saveProduct,
} from "../src/services/content";
import type { Actor } from "../src/services/policy";

const admin: Actor = { id: "demo-admin", role: "ADMIN" };
const maker: Actor = { id: "demo-artisan1", role: "ARTISAN" };
const newsIds: string[] = [];
const batchIds: string[] = [];
const productIds: string[] = [];
const certificateIds: string[] = [];
const prefix = "RELIABILITY-" + crypto.randomUUID();
const day = (offset: number) => new Date(Date.now() + offset * 86400000);
const news = (suffix: string, published: boolean) => ({
  title: `Tin kiểm thử ${suffix}`,
  slug: `${prefix}-${suffix}`.toLowerCase(),
  category: "Hoạt động làng nghề",
  excerpt: "Nội dung minh họa để kiểm tra lịch sử xuất bản.",
  body: "Nội dung kiểm thử được lưu riêng, không đưa vào dữ liệu trình diễn chính.",
  published,
});
beforeAll(() => {
  if (
    !new URL(process.env.DATABASE_URL!).searchParams
      .get("schema")
      ?.startsWith("vcraft_test_")
  )
    throw new Error(
      "Content reliability tests require an isolated test schema.",
    );
});
afterEach(async () => {
  vi.restoreAllMocks();
  await db.workshop.update({
    where: { id: "workshop-0" },
    data: { status: "APPROVED" },
  });
});
afterAll(async () => {
  for (const id of batchIds) {
    await db.milestoneMedia.deleteMany({
      where: { milestone: { batchId: id } },
    });
    await db.productionMilestone.deleteMany({ where: { batchId: id } });
  }
  await db.productionBatch.deleteMany({ where: { id: { in: batchIds } } });
  await db.productMedia.deleteMany({
    where: { productId: { in: productIds } },
  });
  await db.product.deleteMany({ where: { id: { in: productIds } } });
  await db.workshopCertificate.deleteMany({
    where: { id: { in: certificateIds } },
  });
  await db.newsPost.deleteMany({ where: { id: { in: newsIds } } });
  await db.auditLog.deleteMany({
    where: {
      entityId: {
        in: [...batchIds, ...productIds, ...certificateIds, ...newsIds],
      },
    },
  });
  await db.$disconnect();
});

// Keep real Prisma reads/writes. Only move the actual administrative status change
// into the gap after the service's initial policy check and before its transaction.
function suspendBeforeWrite() {
  const original = db.$transaction.bind(db);
  vi.spyOn(db, "$transaction").mockImplementationOnce((async (
    ...args: any[]
  ) => {
    await db.workshop.update({
      where: { id: "workshop-0" },
      data: { status: "SUSPENDED" },
    });
    return (original as any)(...args);
  }) as any);
}

describe("Content publication reliability", () => {
  it("sets the first publication date and preserves it across edits, hiding and republication", async () => {
    const draft = await saveNews(admin, news("lifecycle", false));
    newsIds.push(draft.id);
    expect(draft.publishedAt).toBeNull();
    const first = await saveNews(admin, news("lifecycle", true), draft.id);
    expect(first.publishedAt).toBeInstanceOf(Date);
    const originalDate = new Date("2026-01-02T03:04:00Z");
    await db.newsPost.update({
      where: { id: draft.id },
      data: { publishedAt: originalDate, updatedAt: originalDate },
    });
    const edit = await saveNews(
      admin,
      { ...news("lifecycle", true), title: "Tiêu đề đã được cập nhật" },
      draft.id,
    );
    expect(edit.publishedAt).toEqual(originalDate);
    expect(edit.updatedAt.getTime()).toBeGreaterThan(originalDate.getTime());
    const hidden = await saveNews(admin, news("lifecycle", false), draft.id);
    expect(hidden.publishedAt).toEqual(originalDate);
    const republished = await saveNews(
      admin,
      news("lifecycle", true),
      draft.id,
    );
    expect(republished.publishedAt).toEqual(originalDate);
    expect(
      await db.auditLog.count({
        where: { entity: "news", entityId: draft.id },
      }),
    ).toBe(5);
  });
  it("dates a directly published article and still restricts publication to administrators", async () => {
    const before = Date.now();
    const created = await saveNews(admin, news("published", true));
    newsIds.push(created.id);
    expect(created.publishedAt!.getTime()).toBeGreaterThanOrEqual(before);
    expect(created.publishedAt!.getTime()).toBeLessThanOrEqual(Date.now());
    await expect(
      saveNews(maker, news("forbidden", true)),
    ).rejects.toMatchObject({ status: 403 });
  });
  it("rejects milestone publication when approval changes before the write transaction", async () => {
    const batch = await db.productionBatch.findUniqueOrThrow({
      where: { id: "batch-0" },
    });
    const count = await db.productionMilestone.count({
      where: { batchId: batch.id },
    });
    const audits = await db.auditLog.count({
      where: { entity: "batch", entityId: batch.id },
    });
    suspendBeforeWrite();
    await expect(
      saveMilestone(maker, batch.id, {
        title: "Kiểm tra bổ sung",
        description: "Thử ghi nội dung khi quyền vừa thay đổi.",
        occurredAt: batch.completedAt!,
        position: 8,
      }),
    ).rejects.toMatchObject({ status: 403 });
    expect(
      await db.productionMilestone.count({ where: { batchId: batch.id } }),
    ).toBe(count);
    expect(
      await db.auditLog.count({
        where: { entity: "batch", entityId: batch.id },
      }),
    ).toBe(audits);
  });
  it("rejects certificate publication when approval changes before the write transaction", async () => {
    const count = await db.workshopCertificate.count({
      where: { workshopId: "workshop-0" },
    });
    suspendBeforeWrite();
    await expect(
      saveCertificate(maker, {
        title: "Chứng nhận minh họa kiểm thử",
        issuer: "Đơn vị giả lập",
        issuedAt: day(-1),
        mediaIds: ["media-0-cup"],
      }),
    ).rejects.toMatchObject({ status: 403 });
    expect(
      await db.workshopCertificate.count({
        where: { workshopId: "workshop-0" },
      }),
    ).toBe(count);
  });
  it("keeps existing product and batch transaction guards when approval changes", async () => {
    const productCount = await db.product.count({
      where: { workshopId: "workshop-0" },
    });
    suspendBeforeWrite();
    await expect(
      saveProduct(maker, {
        name: "Cốc kiểm thử quyền",
        categoryId: "cat-0",
        description: "Mẫu cốc dùng kiểm tra quyền thay đổi trước giao dịch.",
        materials: "Đất gốm",
        dimensions: "300 ml",
        glaze: "Men sáng",
        care: "Rửa nhẹ",
        leadDays: 10,
        published: true,
      }),
    ).rejects.toMatchObject({ status: 403 });
    expect(
      await db.product.count({ where: { workshopId: "workshop-0" } }),
    ).toBe(productCount);
    vi.restoreAllMocks();
    await db.workshop.update({
      where: { id: "workshop-0" },
      data: { status: "APPROVED" },
    });
    const batchCount = await db.productionBatch.count({
      where: { workshopId: "workshop-0" },
    });
    suspendBeforeWrite();
    await expect(
      saveBatch(maker, {
        productId: "product-0",
        internalCode: prefix,
        quantity: 1,
        startedAt: day(-1),
        published: true,
      }),
    ).rejects.toMatchObject({ status: 403 });
    expect(
      await db.productionBatch.count({ where: { workshopId: "workshop-0" } }),
    ).toBe(batchCount);
  });
  it("allows suspended artisans to record draft progress for an existing commitment", async () => {
    const draft = await saveBatch(maker, {
      productId: "product-0",
      allocationId: "allocation-demo-production-0",
      internalCode: prefix,
      quantity: 1,
      startedAt: day(-2),
      published: false,
    });
    batchIds.push(draft.id);
    await db.workshop.update({
      where: { id: "workshop-0" },
      data: { status: "SUSPENDED" },
    });
    const milestone = await saveMilestone(maker, draft.id, {
      title: "Tiến độ cam kết cũ",
      description: "Ghi tiếp tiến độ nháp cho đơn hàng đã được phân bổ.",
      occurredAt: day(-1),
      position: 1,
    });
    expect(milestone.batchId).toBe(draft.id);
    await expect(
      saveBatch(maker, { ...draft, published: true }, draft.id),
    ).rejects.toMatchObject({ status: 403 });
    expect(
      (await db.productionBatch.findUniqueOrThrow({ where: { id: draft.id } }))
        .published,
    ).toBe(false);
  });
});

import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { db } from "../src/lib/db";
import { describeMedia } from "../src/content/media-descriptions";

const exec = promisify(execFile);
const customId = "exhibition-test-" + crypto.randomUUID();
afterAll(async () => {
  await db.productMedia.deleteMany({ where: { assetId: customId } });
  await db.mediaAsset.deleteMany({ where: { id: customId } });
  await db.product.deleteMany({ where: { id: customId } });
  await db.$disconnect();
});

describe("Curated demonstration exhibition", () => {
  it("offers eighteen distinct covers and useful object/process galleries", async () => {
    const products = await db.product.findMany({
      where: {
        id: { in: Array.from({ length: 18 }, (_, i) => `product-${i}`) },
      },
      include: { media: { orderBy: { position: "asc" } } },
    });
    expect(products).toHaveLength(18);
    expect(
      new Set(
        products.map((p) => p.media[0].assetId.replace(/^media-\d+-/, "")),
      ).size,
    ).toBe(18);
    for (const product of products) {
      expect(product.media).toHaveLength(3);
      for (const entry of product.media)
        expect(describeMedia(entry.assetId, "fallback").source).toMatch(
          /^https:\/\/(www\.pexels\.com|unsplash\.com)\//,
        );
    }
    expect(new Set(products.map((p) => p.description)).size).toBe(18);
  });
  it("gives each household a distinct story and uses stage-appropriate evidence", async () => {
    const workshops = await db.workshop.findMany({
      where: { demo: true },
      include: { media: true },
    });
    expect(new Set(workshops.map((w) => w.story)).size).toBe(6);
    expect(
      workshops.every((w) => w.media.length >= 3 && w.story.includes("\n\n")),
    ).toBe(true);
    const stages = await db.productionMilestone.findMany({
      where: { batchId: "batch-0" },
      include: { media: true },
      orderBy: { position: "asc" },
    });
    expect(stages).toHaveLength(7);
    expect(stages[0].media).toHaveLength(0);
    expect(stages[1].media[0].assetId).toContain("process-forming");
    expect(stages[2].media[0].assetId).toContain("process-drying");
    expect(stages[4].media[0].assetId).toContain("process-kiln");
    expect(describeMedia(stages[4].media[0].assetId, "").caption).toMatch(
      /chuẩn bị|xếp|nạp/i,
    );
    expect(stages[5].media).toHaveLength(0);
    expect(stages[6].media).toHaveLength(0);
  });
  it("refreshes only authored demo content, preserves work and records published corrections once", async () => {
    if (
      !new URL(process.env.DATABASE_URL!).searchParams
        .get("schema")
        ?.startsWith("vcraft_test_")
    )
      throw new Error("Refresh regression requires an isolated test schema.");
    await db.mediaAsset.create({
      data: {
        id: customId,
        ownerId: "demo-artisan1",
        key: "exhibition-test.webp",
        thumbnailKey: "exhibition-test-thumb.webp",
        width: 1,
        height: 1,
        mime: "image/webp",
      },
    });
    await db.productMedia.create({
      data: { productId: "product-0", assetId: customId, position: 9 },
    });
    await db.product.create({
      data: {
        id: customId,
        slug: customId,
        workshopId: "workshop-0",
        categoryId: "cat-0",
        name: "Nội dung do nghệ nhân tự tạo",
        description: "Giữ nguyên mô tả do người dùng viết.",
        materials: "Đất",
        dimensions: "300 ml",
        glaze: "Men sáng",
        care: "Rửa nhẹ",
        leadDays: 10,
      },
    });
    const batch = await db.productionBatch.findUniqueOrThrow({
      where: { id: "batch-0" },
    });
    const commitments = await db.fulfillmentAllocation.findMany({
      orderBy: { id: "asc" },
    });
    await db.productionMilestone.update({
      where: { id: "milestone-0-0" },
      data: { description: "Nội dung minh họa cũ chưa chính xác." },
    });
    await db.milestoneMedia.create({
      data: {
        milestoneId: "milestone-0-0",
        assetId: "media-0-clay",
        position: 0,
      },
    });
    const runRefresh = () =>
      exec(
        process.execPath,
        [
          "node_modules/tsx/dist/cli.mjs",
          "prisma/seed.ts",
          "--refresh-exhibition",
        ],
        { env: { ...process.env, DEMO_SEED: "true" }, timeout: 90000 },
      );
    await runRefresh();
    expect(
      await db.productionBatch.findUniqueOrThrow({ where: { id: batch.id } }),
    ).toEqual(batch);
    expect(
      await db.fulfillmentAllocation.findMany({ orderBy: { id: "asc" } }),
    ).toEqual(commitments);
    expect(
      (await db.product.findUniqueOrThrow({ where: { id: customId } }))
        .description,
    ).toBe("Giữ nguyên mô tả do người dùng viết.");
    expect(await db.productMedia.count({ where: { assetId: customId } })).toBe(
      1,
    );
    expect(
      await db.milestoneMedia.count({
        where: { milestoneId: "milestone-0-0" },
      }),
    ).toBe(0);
    const corrections = await db.auditLog.findMany({
      where: {
        entityId: "milestone-0-0",
        action: "Hiệu chỉnh nội dung minh họa",
      },
    });
    expect(corrections).toHaveLength(1);
    expect(JSON.stringify(corrections[0].details)).toContain("media-0-clay");
    await runRefresh();
    expect(
      await db.auditLog.count({
        where: {
          entityId: "milestone-0-0",
          action: "Hiệu chỉnh nội dung minh họa",
        },
      }),
    ).toBe(1);
  }, 120000);
});

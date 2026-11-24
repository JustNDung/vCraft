import "dotenv/config";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { db } from "../src/lib/db";
import * as quotes from "../src/services/quotes";
import * as content from "../src/services/content";
import { publicBatch, workspace } from "../src/services/queries";
import { quoteSchema } from "../src/lib/schemas";
import { upload, readableMedia } from "../src/services/media";
import { isOpen } from "../src/lib/format";
import type { Actor } from "../src/services/policy";
const buyer: Actor = { id: "demo-buyer", role: "BUYER" },
  other: Actor = { id: "demo-buyer2", role: "BUYER" },
  admin: Actor = { id: "demo-admin", role: "ADMIN" };
const artisan = (n = 1): Actor => ({ id: `demo-artisan${n}`, role: "ARTISAN" });
const day = (n: number) => new Date(Date.now() + n * 86400000);
const ids: string[] = [];
async function draft() {
  const q = await quotes.saveQuote(buyer, {
    title: "TEST — Cốc hội nghị",
    categoryId: "cat-0",
    quantity: 100,
    unit: "chiếc",
    specifications: "Cốc sứ 300 ml in logo một màu, đóng hộp riêng.",
    deliveryDate: day(30),
    biddingDeadline: day(7),
    destination: "Hà Nội — dữ liệu kiểm thử",
    contactName: "Người mua kiểm thử",
    contactPhone: "0900000000",
  });
  ids.push(q.id);
  return q;
}
async function bidding() {
  const q = await draft();
  await quotes.submitQuote(buyer, q.id);
  const a = await quotes.bid(artisan(), q.id, {
    quantity: 60,
    unitPrice: 70000,
    completionDate: day(20),
    notes: "Duyệt mẫu.",
  });
  const b = await quotes.bid(artisan(2), q.id, {
    quantity: 50,
    unitPrice: 80000,
    completionDate: day(21),
    notes: "Giao một lần.",
  });
  const fresh = await db.quoteRequest.findUniqueOrThrow({
    where: { id: q.id },
  });
  return { q: fresh, a, b };
}
const plan = (a: any, b: any) => [
  { bidId: a.id, quantity: 60, version: a.version },
  { bidId: b.id, quantity: 40, version: b.version },
];
const acceptance = (q: any, a: any, b: any) => ({
  selections: plan(a, b),
  version: q.version,
  idempotencyKey: crypto.randomUUID(),
  confirmed: true,
});
beforeAll(async () => {
  expect(await db.user.count({ where: { id: buyer.id } })).toBe(1);
});
afterAll(async () => {
  for (const id of ids) {
    const batches = await db.productionBatch.findMany({
      where: { allocation: { quoteId: id } },
    });
    for (const b of batches) {
      await db.milestoneMedia.deleteMany({
        where: { milestone: { batchId: b.id } },
      });
      await db.productionMilestone.deleteMany({ where: { batchId: b.id } });
      await db.productionBatch.delete({ where: { id: b.id } });
    }
    await db.fulfillmentAllocation.deleteMany({ where: { quoteId: id } });
    await db.bid.deleteMany({ where: { quoteId: id } });
    await db.quoteInvitation.deleteMany({ where: { quoteId: id } });
    await db.quoteRequest.delete({ where: { id } });
  }
  await db.notification.deleteMany({
    where: {
      OR: [
        { href: { in: ids.map((id) => `/tai-khoan/yeu-cau-bao-gia/${id}`) } },
        { message: { contains: "TEST —" } },
      ],
    },
  });
  await db.auditLog.deleteMany({ where: { entityId: { in: ids } } });
  await db.$disconnect();
});
describe("Server permissions and request state machine", () => {
  it("interprets quotation cutoffs as Vietnam time and attaches cross-field errors", () => {
    const local = day(7).toISOString().slice(0, 16);
    const values = {
      title: "Cốc gốm hội nghị",
      categoryId: "cat-0",
      quantity: 100,
      unit: "chiếc",
      specifications: "Cốc gốm 300 ml, in logo xanh, đóng hộp riêng.",
      biddingDeadline: local,
      deliveryDate: day(30),
      destination: "Hà Nội — kiểm thử",
      contactName: "Người mua",
      contactPhone: "0900000000",
    };
    expect(quoteSchema.parse(values).biddingDeadline.toISOString()).toBe(
      new Date(local + "+07:00").toISOString(),
    );
    const invalid = quoteSchema.safeParse({
      ...values,
      biddingDeadline: day(-1),
      deliveryDate: day(-2),
      budgetMin: 100,
      budgetMax: 0,
    });
    expect(invalid.success).toBe(false);
    if (!invalid.success)
      expect(Object.keys(invalid.error.flatten().fieldErrors)).toEqual(
        expect.arrayContaining([
          "biddingDeadline",
          "deliveryDate",
          "budgetMax",
        ]),
      );
  });
  it("limits a pending artisan workspace to application information", async () => {
    const result = await workspace(artisan(6));
    expect("workshop" in result && result.workshop?.status).toBe("PENDING");
    for (const key of ["products", "batches", "invitations", "allocations"])
      expect((result as any)[key]).toEqual([]);
  });
  it("returns field-specific errors for stale quotation references", async () => {
    const q = await draft();
    for (const [field, value] of [
      ["categoryId", "missing-category"],
      ["productId", "missing-product"],
      ["preferredWorkshopId", "missing-workshop"],
    ]) {
      await expect(
        quotes.saveQuote(buyer, { ...q, [field]: value }, q.id),
      ).rejects.toMatchObject({
        issues: [expect.objectContaining({ path: [field] })],
      });
    }
  });
  it("rejects non-buyers and cross-owner edits", async () => {
    await expect(quotes.saveQuote(artisan(), {})).rejects.toMatchObject({
      status: 403,
    });
    const q = await draft();
    await expect(quotes.submitQuote(other, q.id)).rejects.toMatchObject({
      status: 404,
    });
  });
  it("matches approved specialties and prevents duplicate invitations", async () => {
    const q = await draft();
    await quotes.submitQuote(buyer, q.id);
    const count = await db.quoteInvitation.count({ where: { quoteId: q.id } });
    expect(count).toBeGreaterThanOrEqual(5);
    await quotes.submitQuote(buyer, q.id);
    expect(await db.quoteInvitation.count({ where: { quoteId: q.id } })).toBe(
      count,
    );
    expect(
      await db.quoteInvitation.count({
        where: { quoteId: q.id, workshopId: "workshop-5" },
      }),
    ).toBe(0);
  });
  it("rejects pending artisans and uninvited bids", async () => {
    const q = await draft();
    await expect(quotes.bid(artisan(6), q.id, {})).rejects.toMatchObject({
      status: 403,
    });
    await expect(
      quotes.bid(artisan(), q.id, {
        quantity: 10,
        unitPrice: 10,
        completionDate: day(1),
      }),
    ).rejects.toMatchObject({ status: 403 });
  });
  it("validates bid price, quantity and delivery date", async () => {
    const q = await draft();
    await quotes.submitQuote(buyer, q.id);
    await expect(
      quotes.bid(artisan(), q.id, {
        quantity: 0,
        unitPrice: -1,
        completionDate: day(10),
      }),
    ).rejects.toBeDefined();
    await expect(
      quotes.bid(artisan(), q.id, {
        quantity: 20,
        unitPrice: 100,
        completionDate: day(40),
      }),
    ).rejects.toMatchObject({ status: 400 });
  });
  it("requires exact allocation and leaves no partial writes", async () => {
    const { q, a, b } = await bidding();
    const data = acceptance(q, a, b);
    data.selections[1].quantity = 30;
    await expect(quotes.accept(buyer, q.id, data)).rejects.toMatchObject({
      status: 400,
    });
    expect(
      await db.fulfillmentAllocation.count({ where: { quoteId: q.id } }),
    ).toBe(0);
    expect(
      (await db.quoteRequest.findUniqueOrThrow({ where: { id: q.id } })).status,
    ).toBe("BIDDING");
  });
  it("rejects duplicate and over-offer allocations", async () => {
    const { q, a, b } = await bidding();
    const data = acceptance(q, a, b);
    data.selections = [{ bidId: a.id, quantity: 100, version: 0 }];
    await expect(quotes.accept(buyer, q.id, data)).rejects.toMatchObject({
      status: 400,
    });
    data.selections = [
      { bidId: a.id, quantity: 50, version: 0 },
      { bidId: a.id, quantity: 50, version: 0 },
    ];
    await expect(quotes.accept(buyer, q.id, data)).rejects.toMatchObject({
      status: 400,
    });
  });
  it("accepts atomically, snapshots prices, rejects changes, supports same-key retry", async () => {
    const { q, a, b } = await bidding();
    const data = acceptance(q, a, b);
    await quotes.accept(buyer, q.id, data);
    await quotes.accept(buyer, q.id, data);
    const allocations = await db.fulfillmentAllocation.findMany({
      where: { quoteId: q.id },
    });
    expect(allocations).toHaveLength(2);
    expect(allocations.reduce((s, a) => s + a.quantity, 0)).toBe(100);
    expect(allocations.find((x) => x.bidId === a.id)?.unitPrice).toBe(70000);
    await expect(
      quotes.bid(artisan(), q.id, {
        quantity: 60,
        unitPrice: 1,
        completionDate: day(20),
        version: a.version,
      }),
    ).rejects.toMatchObject({ status: 409 });
    await expect(quotes.cancelQuote(buyer, q.id)).rejects.toMatchObject({
      status: 409,
    });
  });
  it("allows exactly one concurrent acceptance", async () => {
    const { q, a, b } = await bidding();
    const result = await Promise.allSettled([
      quotes.accept(buyer, q.id, acceptance(q, a, b)),
      quotes.accept(buyer, q.id, acceptance(q, a, b)),
    ]);
    expect(result.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(
      await db.fulfillmentAllocation.count({ where: { quoteId: q.id } }),
    ).toBe(2);
  });
  it("serializes bid revision versus acceptance with no stale commitment", async () => {
    const { q, a, b } = await bidding();
    const result = await Promise.allSettled([
      quotes.bid(artisan(), q.id, {
        quantity: 60,
        unitPrice: 99000,
        completionDate: day(20),
        version: a.version,
      }),
      quotes.accept(buyer, q.id, acceptance(q, a, b)),
    ]);
    expect(result.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    const alloc = await db.fulfillmentAllocation.findFirst({
      where: { quoteId: q.id, bidId: a.id },
    });
    if (alloc) expect(alloc.unitPrice).toBe(70000);
    else
      expect(
        (await db.bid.findUniqueOrThrow({ where: { id: a.id } })).unitPrice,
      ).toBe(99000);
  });
  it("rejects a stale version and expired deadline", async () => {
    const { q, a, b } = await bidding();
    await expect(
      quotes.accept(buyer, q.id, { ...acceptance(q, a, b), version: 0 }),
    ).rejects.toMatchObject({ status: 409 });
    await db.quoteRequest.update({
      where: { id: q.id },
      data: { biddingDeadline: day(-1) },
    });
    await expect(
      quotes.accept(buyer, q.id, acceptance(q, a, b)),
    ).rejects.toMatchObject({ status: 409 });
  });
  it("admin proposal creates no allocations or price commitment", async () => {
    const { q, a, b } = await bidding();
    await quotes.propose(admin, q.id, plan(a, b));
    expect(
      await db.fulfillmentAllocation.count({ where: { quoteId: q.id } }),
    ).toBe(0);
    await expect(
      quotes.accept(admin, q.id, acceptance(q, a, b)),
    ).rejects.toMatchObject({ status: 403 });
  });
  it("enforces production, dispatch, ownership and all-received delivery", async () => {
    const { q, a, b } = await bidding();
    await quotes.accept(buyer, q.id, acceptance(q, a, b));
    const allocations = await db.fulfillmentAllocation.findMany({
      where: { quoteId: q.id },
      orderBy: { workshopId: "asc" },
    });
    await expect(
      quotes.transitionAllocation(buyer, allocations[0].id, "start"),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      quotes.transitionAllocation(artisan(2), allocations[0].id, "start"),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      quotes.transitionAllocation(buyer, allocations[0].id, "receive"),
    ).rejects.toMatchObject({ status: 409 });
    for (let i = 0; i < 2; i++) {
      const user = artisan(i + 1),
        allocation = allocations[i];
      await quotes.transitionAllocation(user, allocation.id, "start");
      await expect(
        quotes.transitionAllocation(user, allocation.id, "dispatch"),
      ).rejects.toMatchObject({ status: 400 });
      const batch = await content.saveBatch(user, {
        productId: i === 0 ? "product-0" : "product-16",
        allocationId: allocation.id,
        internalCode: `TEST-${crypto.randomUUID()}`,
        quantity: allocation.quantity,
        startedAt: day(-2),
        completedAt: day(-1),
        published: true,
      });
      await content.saveMilestone(user, batch.id, {
        title: "Hoàn thiện và đóng gói",
        description: "Kiểm tra đủ số lượng và hoàn thiện đóng hộp.",
        occurredAt: day(-1.5),
        position: 1,
      });
      await quotes.transitionAllocation(user, allocation.id, "dispatch");
      await expect(
        quotes.transitionAllocation(other, allocation.id, "receive"),
      ).rejects.toMatchObject({ status: 403 });
      await quotes.transitionAllocation(buyer, allocation.id, "receive");
      expect(
        (await db.quoteRequest.findUniqueOrThrow({ where: { id: q.id } }))
          .status,
      ).toBe(i === 0 ? "IN_PRODUCTION" : "DELIVERED");
    }
  });
});
describe("Provenance, uploads, opening hours", () => {
  it("exposes published batches without buyer/private fields", async () => {
    const b = await publicBatch("bat-trang-demo-1");
    expect(b.product.name).toBeDefined();
    expect(b).not.toHaveProperty("allocationId");
    expect(b).not.toHaveProperty("internalCode");
  });
  it("rejects draft and unknown batch codes", async () => {
    await expect(publicBatch("bat-trang-demo-4")).rejects.toMatchObject({
      status: 404,
    });
    await expect(publicBatch("not-a-batch")).rejects.toMatchObject({
      status: 404,
    });
  });
  it("rejects invalid image content and excess files", async () => {
    const f = new FormData();
    f.append(
      "files",
      new File(["not an image"], "fake.png", { type: "image/png" }),
    );
    await expect(upload(buyer, f)).rejects.toMatchObject({ status: 415 });
    const many = new FormData();
    for (let i = 0; i < 9; i++) many.append("files", new File(["x"], "x.png"));
    await expect(upload(buyer, many)).rejects.toMatchObject({ status: 400 });
  });
  it("requires owner or participant permission for private images", async () => {
    const asset = await db.mediaAsset.create({
      data: {
        ownerId: buyer.id,
        key: `test-${crypto.randomUUID()}.webp`,
        thumbnailKey: "unused.webp",
        width: 1,
        height: 1,
        mime: "image/webp",
        private: true,
      },
    });
    try {
      await expect(readableMedia(asset.id, null)).rejects.toMatchObject({
        status: 403,
      });
      await expect(readableMedia(asset.id, other)).rejects.toMatchObject({
        status: 403,
      });
      expect((await readableMedia(asset.id, buyer)).id).toBe(asset.id);
    } finally {
      await db.mediaAsset.delete({ where: { id: asset.id } });
    }
  });
  it("computes opening hours in Vietnam and respects closure override", () => {
    const w = {
      manuallyClosed: false,
      openingHours: [{ weekday: 1, openMinute: 480, closeMinute: 1020 }],
    };
    expect(isOpen(w, new Date("2026-11-23T02:00:00Z"))).toBe(true);
    expect(isOpen(w, new Date("2026-11-23T11:00:00Z"))).toBe(false);
    expect(
      isOpen({ ...w, manuallyClosed: true }, new Date("2026-11-23T02:00:00Z")),
    ).toBe(false);
  });
});

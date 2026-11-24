import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "../src/lib/db";
import { workspaceList } from "../src/services/workspace-lists";
import { catalog, workspace } from "../src/services/queries";
import type { Actor } from "../src/services/policy";

const buyer: Actor = { id: "demo-buyer", role: "BUYER" };
const other: Actor = { id: "demo-buyer2", role: "BUYER" };
const admin: Actor = { id: "demo-admin", role: "ADMIN" };
const maker: Actor = { id: "demo-artisan1", role: "ARTISAN" };
const prefix = "LISTTEST-" + crypto.randomUUID();
const requestIds = Array.from({ length: 106 }, (_, i) => `${prefix}-${i}`);
const notificationIds = Array.from(
  { length: 55 },
  (_, i) => `${prefix}-notice-${i}`,
);
const batchIds = Array.from({ length: 105 }, (_, i) => `${prefix}-batch-${i}`);
const params = (resource: string, extra: Record<string, string> = {}) =>
  new URLSearchParams({ resource, ...extra });
const day = (n: number) => new Date(Date.now() + n * 86400000);

beforeAll(async () => {
  await db.quoteRequest.createMany({
    data: requestIds.map((id, i) => ({
      id,
      buyerId: i === 105 ? other.id : buyer.id,
      title: `${prefix} yêu cầu ${String(i).padStart(3, "0")}`,
      categoryId: "cat-0",
      specifications: "Cốc gốm 300 ml, kiểm thử danh sách có phân trang.",
      quantity: 100,
      unit: "chiếc",
      destination: "Hà Nội — kiểm thử",
      contactName: "Người mua kiểm thử",
      contactPhone: "0900000000",
      biddingDeadline: day(i === 2 ? -1 : 7),
      deliveryDate: day(30),
      status: i === 0 ? "DRAFT" : "SENT",
      createdAt: new Date(Date.now() + i * 1000),
    })),
  });
  await db.quoteInvitation.createMany({
    data: [1, 2].map((i) => ({
      quoteId: requestIds[i],
      workshopId: "workshop-0",
      basis: "Kiểm thử phân trang và hạn báo giá.",
    })),
  });
  await db.notification.createMany({
    data: notificationIds.map((id, i) => ({
      id,
      userId: buyer.id,
      message: `${prefix} thông báo ${i}`,
      href: "/tai-khoan",
      readAt: i < 2 ? new Date() : null,
    })),
  });
  await db.productionBatch.createMany({
    data: batchIds.map((id, i) => ({
      id,
      workshopId: "workshop-0",
      productId: "product-0",
      internalCode: `${prefix}-${i}`,
      publicCode: `${prefix}-public-${i}`,
      quantity: 1,
      startedAt: day(-1),
      published: false,
      createdAt: new Date(Date.now() - i * 1000),
    })),
  });
});
afterAll(async () => {
  await db.productionBatch.deleteMany({ where: { id: { in: batchIds } } });
  await db.notification.deleteMany({ where: { id: { in: notificationIds } } });
  await db.quoteInvitation.deleteMany({
    where: { quoteId: { in: requestIds } },
  });
  await db.quoteRequest.deleteMany({ where: { id: { in: requestIds } } });
  await db.$disconnect();
});

describe("Workspace server pagination and access", () => {
  it("clamps a shared catalog URL to an available page after filtering", async () => {
    const result = await catalog(
      new URLSearchParams({
        page: "9999",
        category: "cat-0",
        workshop: "workshop-0",
      }),
    );
    expect(result.total).toBeGreaterThan(0);
    expect(result.page).toBe(Math.max(1, Math.ceil(result.total / 12)));
    expect(result.items.length).toBeGreaterThan(0);
  });
  it("reaches records beyond the former 100-row cap with deterministic ordering and bounded pages", async () => {
    const first = await workspaceList(
      buyer,
      params("requests", { search: prefix, sort: "oldest" }),
    );
    const last = await workspaceList(
      buyer,
      params("requests", { search: prefix, sort: "oldest", page: "9999" }),
    );
    expect(first).toMatchObject({
      total: 105,
      page: 1,
      pageSize: 10,
      pages: 11,
    });
    expect(first.items).toHaveLength(10);
    expect(first.items[0].id).toBe(requestIds[0]);
    expect(last).toMatchObject({ page: 11, total: 105 });
    expect(last.items).toHaveLength(5);
    expect(last.items[4].id).toBe(requestIds[104]);
    expect(
      (
        await workspaceList(
          buyer,
          params("requests", { search: prefix, page: "NaN" }),
        )
      ).page,
    ).toBe(1);
  });
  it("keeps ownership and status constraints when searching or requesting admin drafts", async () => {
    const own = await workspaceList(
      other,
      params("requests", { search: prefix }),
    );
    expect(own.total).toBe(1);
    expect(own.items[0].id).toBe(requestIds[105]);
    expect(
      (
        await workspaceList(
          admin,
          params("requests", { search: prefix, status: "DRAFT" }),
        )
      ).total,
    ).toBe(0);
    expect(
      (await workspaceList(admin, params("requests", { search: prefix })))
        .total,
    ).toBe(105);
    await expect(
      workspaceList(buyer, params("workshops")),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      workspaceList(buyer, params("requests", { status: "APPROVED" })),
    ).rejects.toMatchObject({ status: 400 });
  });
  it("defaults invitations to actionable deadlines and restricts pending artisans", async () => {
    const open = await workspaceList(
      maker,
      params("invitations", { search: prefix }),
    );
    const closed = await workspaceList(
      maker,
      params("invitations", { search: prefix, status: "closed" }),
    );
    expect(open.total).toBe(1);
    expect(open.items[0]).toHaveProperty("quoteId", requestIds[1]);
    expect(closed.total).toBe(1);
    expect(closed.items[0]).toHaveProperty("quoteId", requestIds[2]);
    await expect(
      workspaceList(
        { id: "demo-artisan6", role: "ARTISAN" },
        params("invitations"),
      ),
    ).rejects.toMatchObject({ status: 403 });
  });
  it("opens older batch details by id without exposing another workshop", async () => {
    const batch = await workspaceList(
      maker,
      params("batches", { id: batchIds[104] }),
    );
    expect(batch.items).toHaveLength(1);
    expect(batch.items[0].id).toBe(batchIds[104]);
    expect(
      (
        await workspaceList(
          { id: "demo-artisan2", role: "ARTISAN" },
          params("batches", { id: batchIds[104] }),
        )
      ).total,
    ).toBe(0);
  });
  it("pages notification history and reports database-wide overview counts", async () => {
    const unread = await workspaceList(
      buyer,
      params("notifications", { search: prefix, status: "unread", page: "6" }),
    );
    expect(unread).toMatchObject({ total: 53, page: 6, pages: 6 });
    expect(unread.items).toHaveLength(3);
    const view = await workspace(buyer);
    expect("overview" in view && view.overview?.requests).toBe(
      await db.quoteRequest.count({ where: { buyerId: buyer.id } }),
    );
    expect(view.unreadNotifications).toBe(
      await db.notification.count({
        where: { userId: buyer.id, readAt: null },
      }),
    );
    const adminView = await workspace(admin);
    expect("stats" in adminView && adminView.stats?.pendingWorkshops).toBe(
      await db.workshop.count({ where: { status: "PENDING" } }),
    );
    const pending = await workspaceList(admin, params("workshops"));
    expect(pending.items.every((w: any) => w.status === "PENDING")).toBe(true);
  });
  it("finds actionable admin routing work outside the newest 100 requests", async () => {
    await db.quoteRequest.update({
      where: { id: requestIds[1] },
      data: { createdAt: new Date("2020-01-01"), biddingDeadline: day(1) },
    });
    const view = await workspace(admin);
    expect(
      "routingRequestsPreview" in view &&
        view.routingRequestsPreview.some((q) => q.id === requestIds[1]),
    ).toBe(true);
  });
});

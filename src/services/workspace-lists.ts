import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { check } from "@/lib/errors";
import { Actor, artisan, role } from "./policy";

const media = {
  include: { asset: { select: { id: true, width: true, height: true } } },
  orderBy: { position: "asc" as const },
};
const quoteStatuses = [
  "DRAFT",
  "SENT",
  "BIDDING",
  "ACCEPTED",
  "IN_PRODUCTION",
  "DELIVERED",
  "CANCELLED",
];
const workshopStatuses = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"];
const allocationStatuses = [
  "ALLOCATED",
  "IN_PRODUCTION",
  "DISPATCHED",
  "DELIVERED",
];
const pageSize = 10;

function choice(value: string | null, values: string[], fallback = "all") {
  const normalized = value || fallback;
  check(values.includes(normalized), "Bộ lọc không hợp lệ.");
  return normalized;
}

async function paginate<T>(
  params: URLSearchParams,
  count: () => Promise<number>,
  find: (skip: number, take: number) => Promise<T[]>,
) {
  const input = Number(params.get("page") || 1);
  const requested = Number.isSafeInteger(input) && input > 0 ? input : 1;
  const total = await count();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requested, pages);
  const items = await find((page - 1) * pageSize, pageSize);
  return { items, total, page, pageSize, pages };
}

export async function workspaceList(user: Actor, params: URLSearchParams) {
  const resource = params.get("resource");
  const search = (params.get("search") || "").trim().slice(0, 200);
  const contains = { contains: search, mode: "insensitive" as const };
  const sort = choice(
    params.get("sort"),
    ["newest", "oldest", "deadline"],
    resource === "invitations" ? "deadline" : "newest",
  );
  const direction = sort === "oldest" ? ("asc" as const) : ("desc" as const);
  const statusParam = params.get("status");
  if (resource === "notifications") {
    const status = choice(statusParam, ["all", "unread", "read"]);
    const where: Prisma.NotificationWhereInput = {
      userId: user.id,
      ...(status === "unread"
        ? { readAt: null }
        : status === "read"
          ? { readAt: { not: null } }
          : {}),
      ...(search ? { message: contains } : {}),
    };
    return paginate(
      params,
      () => db.notification.count({ where }),
      (skip, take) =>
        db.notification.findMany({
          where,
          skip,
          take,
          orderBy: [{ createdAt: direction }, { id: direction }],
        }),
    );
  }
  if (resource === "requests") {
    role(user, "BUYER", "ADMIN");
    const status = choice(statusParam, ["all", ...quoteStatuses]);
    const where: Prisma.QuoteRequestWhereInput = {
      AND: [
        user.role === "BUYER"
          ? { buyerId: user.id }
          : { status: { not: "DRAFT" } },
        status !== "all" ? { status: status as any } : {},
        search
          ? {
              OR: [
                { title: contains },
                { specifications: contains },
                { destination: contains },
              ],
            }
          : {},
      ],
    };
    return paginate(
      params,
      () => db.quoteRequest.count({ where }),
      (skip, take) =>
        db.quoteRequest.findMany({
          where,
          skip,
          take,
          include: { _count: { select: { bids: true, allocations: true } } },
          orderBy:
            sort === "deadline"
              ? [{ biddingDeadline: "asc" }, { id: "asc" }]
              : [{ createdAt: direction }, { id: direction }],
        }),
    );
  }
  if (
    ["invitations", "allocations", "products", "batches"].includes(
      resource || "",
    )
  ) {
    const workshop = await artisan(user, false);
    check(
      !["PENDING", "REJECTED"].includes(workshop.status),
      "Chức năng mở sau khi hồ sơ xưởng được duyệt.",
      403,
    );
    if (resource === "invitations") {
      const status = choice(statusParam, ["open", "closed", "all"], "open");
      const open: Prisma.QuoteRequestWhereInput = {
        status: { in: ["SENT", "BIDDING"] },
        biddingDeadline: { gt: new Date() },
      };
      const where: Prisma.QuoteInvitationWhereInput = {
        workshopId: workshop.id,
        quote: {
          AND: [
            status === "open"
              ? workshop.status === "APPROVED"
                ? open
                : { id: "" }
              : status === "closed"
                ? { NOT: open }
                : {},
            search
              ? { OR: [{ title: contains }, { specifications: contains }] }
              : {},
          ],
        },
      };
      const result = await paginate(
        params,
        () => db.quoteInvitation.count({ where }),
        (skip, take) =>
          db.quoteInvitation.findMany({
            where,
            skip,
            take,
            include: {
              quote: {
                include: {
                  category: true,
                  product: {
                    select: { id: true, name: true, workshopId: true },
                  },
                  media,
                  bids: { where: { workshopId: workshop.id } },
                },
              },
            },
            orderBy:
              sort === "deadline"
                ? [{ quote: { biddingDeadline: "asc" } }, { id: "asc" }]
                : [{ createdAt: direction }, { id: direction }],
          }),
      );
      const preferred = await db.workshop.findMany({
        where: {
          id: {
            in: result.items.flatMap((i) =>
              i.quote.preferredWorkshopId ? [i.quote.preferredWorkshopId] : [],
            ),
          },
        },
        select: { id: true, name: true },
      });
      return {
        ...result,
        items: result.items.map((i) => ({
          ...i,
          quote: {
            ...i.quote,
            preferredWorkshopName: preferred.find(
              (w) => w.id === i.quote.preferredWorkshopId,
            )?.name,
          },
        })),
      };
    }
    if (resource === "allocations") {
      const status = choice(statusParam, [
        "all",
        "active",
        ...allocationStatuses,
      ]);
      const where: Prisma.FulfillmentAllocationWhereInput = {
        workshopId: workshop.id,
        ...(status === "active"
          ? { status: { not: "DELIVERED" } }
          : status !== "all"
            ? { status: status as any }
            : {}),
        ...(search ? { quote: { title: contains } } : {}),
      };
      return paginate(
        params,
        () => db.fulfillmentAllocation.count({ where }),
        (skip, take) =>
          db.fulfillmentAllocation.findMany({
            where,
            skip,
            take,
            include: { quote: true, batches: true },
            orderBy:
              sort === "deadline"
                ? [{ completionDate: "asc" }, { id: "asc" }]
                : [{ createdAt: direction }, { id: direction }],
          }),
      );
    }
    if (resource === "products") {
      const status = choice(statusParam, [
        "all",
        "published",
        "draft",
        "archived",
      ]);
      const where: Prisma.ProductWhereInput = {
        workshopId: workshop.id,
        ...(status === "published"
          ? { published: true, archived: false }
          : status === "draft"
            ? { published: false, archived: false }
            : status === "archived"
              ? { archived: true }
              : {}),
        ...(search
          ? { OR: [{ name: contains }, { description: contains }] }
          : {}),
      };
      return paginate(
        params,
        () => db.product.count({ where }),
        (skip, take) =>
          db.product.findMany({
            where,
            skip,
            take,
            include: { media, category: true },
            orderBy: [{ createdAt: direction }, { id: direction }],
          }),
      );
    }
    const status = choice(statusParam, ["all", "published", "draft"]);
    const where: Prisma.ProductionBatchWhereInput = {
      workshopId: workshop.id,
      ...(params.get("id") ? { id: params.get("id")! } : {}),
      ...(status !== "all" ? { published: status === "published" } : {}),
      ...(search
        ? {
            OR: [
              { internalCode: contains },
              { publicCode: contains },
              { product: { name: contains } },
            ],
          }
        : {}),
    };
    return paginate(
      params,
      () => db.productionBatch.count({ where }),
      (skip, take) =>
        db.productionBatch.findMany({
          where,
          skip,
          take,
          include: {
            product: true,
            allocation: { include: { quote: true } },
            milestones: { include: { media }, orderBy: { position: "asc" } },
          },
          orderBy: [{ createdAt: direction }, { id: direction }],
        }),
    );
  }
  role(user, "ADMIN");
  if (resource === "workshops") {
    const status = choice(statusParam, ["all", ...workshopStatuses], "PENDING");
    const where: Prisma.WorkshopWhereInput = {
      ...(status !== "all" ? { status: status as any } : {}),
      ...(search
        ? {
            OR: [
              { name: contains },
              { artisan: contains },
              { address: contains },
              { owner: { email: contains } },
            ],
          }
        : {}),
    };
    return paginate(
      params,
      () => db.workshop.count({ where }),
      (skip, take) =>
        db.workshop.findMany({
          where,
          skip,
          take,
          include: {
            media,
            specialties: { include: { category: true } },
            openingHours: true,
            certificates: { include: { asset: true } },
            owner: { select: { name: true, email: true } },
            application: {
              include: { documents: { include: { asset: true } } },
            },
          },
          orderBy: [{ createdAt: direction }, { id: direction }],
        }),
    );
  }
  if (resource === "news") {
    const status = choice(statusParam, [
      "all",
      "published",
      "draft",
      "archived",
    ]);
    const where: Prisma.NewsPostWhereInput = {
      ...(status === "published"
        ? { published: true, archived: false }
        : status === "draft"
          ? { published: false, archived: false }
          : status === "archived"
            ? { archived: true }
            : {}),
      ...(search
        ? {
            OR: [
              { title: contains },
              { category: contains },
              { excerpt: contains },
            ],
          }
        : {}),
    };
    return paginate(
      params,
      () => db.newsPost.count({ where }),
      (skip, take) =>
        db.newsPost.findMany({
          where,
          skip,
          take,
          orderBy: [{ createdAt: direction }, { id: direction }],
        }),
    );
  }
  if (resource === "audits") {
    choice(statusParam, ["all"]);
    const where: Prisma.AuditLogWhereInput = search
      ? {
          OR: [
            { entity: contains },
            { action: contains },
            { entityId: contains },
            { actor: { name: contains } },
          ],
        }
      : {};
    return paginate(
      params,
      () => db.auditLog.count({ where }),
      (skip, take) =>
        db.auditLog.findMany({
          where,
          skip,
          take,
          include: { actor: { select: { name: true } } },
          orderBy: [{ createdAt: direction }, { id: direction }],
        }),
    );
  }
  check(false, "Không tìm thấy danh sách.", 404);
}

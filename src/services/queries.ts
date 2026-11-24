import { db } from "@/lib/db";
import { Actor } from "./policy";
import { check } from "@/lib/errors";
import { Prisma } from "@prisma/client";
const media = {
  include: { asset: { select: { id: true, width: true, height: true } } },
  orderBy: { position: "asc" as const },
};
export const productInclude = {
  media,
  category: true,
  workshop: { select: { name: true, slug: true } },
  batches: {
    where: { published: true },
    select: {
      id: true,
      publicCode: true,
      quantity: true,
      startedAt: true,
      internalCode: true,
    },
  },
};
export const workshopInclude = {
  media,
  specialties: { include: { category: true } },
  openingHours: true,
  certificates: { include: { asset: true } },
};
export async function publicHome() {
  const [products, workshops, news] = await Promise.all([
    db.product.findMany({
      where: {
        published: true,
        archived: false,
        workshop: { status: "APPROVED" },
      },
      include: productInclude,
      take: 4,
      orderBy: { createdAt: "asc" },
    }),
    db.workshop.findMany({
      where: { status: "APPROVED" },
      include: workshopInclude,
      take: 3,
    }),
    db.newsPost.findMany({
      where: { published: true, archived: false },
      include: { cover: true },
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
      take: 3,
    }),
  ]);
  return { products, workshops, news };
}
export async function catalogOptions() {
  const [categories, workshops] = await Promise.all([
    db.category.findMany({ where: { active: true } }),
    db.workshop.findMany({
      where: { status: "APPROVED" },
      select: { id: true, name: true },
    }),
  ]);
  return { categories, workshops };
}
export async function publicWorkshops() {
  return db.workshop.findMany({
    where: { status: "APPROVED" },
    include: workshopInclude,
    take: 100,
    orderBy: { name: "asc" },
  });
}
export async function publicProduct(slug: string) {
  return db.product.findFirst({
    where: {
      slug,
      published: true,
      archived: false,
      workshop: { status: "APPROVED" },
    },
    include: productInclude,
  });
}
export async function publicWorkshop(slug: string) {
  return db.workshop.findFirst({
    where: { slug, status: "APPROVED" },
    include: {
      ...workshopInclude,
      products: {
        where: { published: true, archived: false },
        include: productInclude,
        take: 50,
      },
    },
  });
}
export async function publicNews(slug?: string) {
  return db.newsPost.findMany({
    where: { published: true, archived: false, ...(slug ? { slug } : {}) },
    include: { cover: true },
    orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
    take: 60,
  });
}
export async function catalog(params: URLSearchParams) {
  const requestedPage = Math.max(
    1,
    Math.min(10000, Math.floor(Number(params.get("page"))) || 1),
  );
  const term = (params.get("q") || "").slice(0, 200);
  const where: Prisma.ProductWhereInput = {
    published: true,
    archived: false,
    workshop: { status: "APPROVED" },
    ...(params.get("category") ? { categoryId: params.get("category")! } : {}),
    ...(params.get("workshop") ? { workshopId: params.get("workshop")! } : {}),
    ...(Number(params.get("maxPrice")) > 0
      ? {
          referencePrice: {
            lte: Math.min(
              2147483647,
              Math.floor(Number(params.get("maxPrice"))),
            ),
          },
        }
      : {}),
    ...(term
      ? {
          OR: [
            { name: { contains: term, mode: "insensitive" } },
            { description: { contains: term, mode: "insensitive" } },
            {
              workshop: {
                name: { contains: term, mode: "insensitive" },
                status: "APPROVED",
              },
            },
          ],
        }
      : {}),
  };
  const orderBy: Prisma.ProductOrderByWithRelationInput =
    params.get("sort") === "price"
      ? { referencePrice: "asc" }
      : params.get("sort") === "name"
        ? { name: "asc" }
        : { createdAt: "desc" };
  const total = await db.product.count({ where });
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(total / 12)));
  const items = await db.product.findMany({
    where,
    include: productInclude,
    take: 12,
    skip: (page - 1) * 12,
    orderBy: [orderBy, { id: "asc" }],
  });
  return { items, total, page };
}
export async function publicBatch(code: string) {
  const b = await db.productionBatch.findUnique({
    where: { publicCode: code },
    include: {
      product: { include: { media } },
      workshop: { select: { name: true, slug: true, story: true, demo: true } },
      milestones: { orderBy: { position: "asc" }, include: { media } },
    },
  });
  check(
    b?.published,
    "Lô chưa được công bố hoặc đường dẫn không tồn tại.",
    404,
  );
  const { allocationId, internalCode, ...publicData } = b;
  return publicData;
}
export async function quoteDetail(user: Actor, id: string) {
  const q = await db.quoteRequest.findUnique({
    where: { id },
    include: {
      category: true,
      product: { select: { id: true, name: true, workshopId: true } },
      media,
      invitations: {
        include: {
          workshop: {
            select: { id: true, name: true, ownerId: true, status: true },
          },
        },
      },
      bids: {
        include: {
          workshop: { select: { id: true, name: true, status: true } },
        },
      },
      allocations: {
        include: {
          workshop: {
            select: { id: true, name: true, ownerId: true, status: true },
          },
          batches: {
            select: {
              id: true,
              publicCode: true,
              published: true,
              quantity: true,
            },
          },
        },
      },
    },
  });
  check(
    q &&
      ((user.role === "ADMIN" && q.status !== "DRAFT") ||
        q.buyerId === user.id ||
        q.invitations.some((i) => i.workshop.ownerId === user.id)),
    "Không tìm thấy yêu cầu.",
    404,
  );
  const preferredWorkshop = q.preferredWorkshopId
    ? await db.workshop.findUnique({
        where: { id: q.preferredWorkshopId },
        select: { name: true },
      })
    : null;
  if (user.role === "ARTISAN") {
    const w = await db.workshop.findUnique({ where: { ownerId: user.id } });
    return {
      ...q,
      preferredWorkshopName: preferredWorkshop?.name,
      bids: q.bids.filter((b) => b.workshopId === w?.id),
      allocations: q.allocations.filter((a) => a.workshopId === w?.id),
      invitations: q.invitations.filter((i) => i.workshopId === w?.id),
      proposal: null,
    };
  }
  return { ...q, preferredWorkshopName: preferredWorkshop?.name };
}
export async function workspace(user: Actor) {
  const [me, categories, notifications, unreadNotifications] =
    await Promise.all([
      db.user.findUniqueOrThrow({
        where: { id: user.id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          organization: true,
          phone: true,
        },
      }),
      db.category.findMany({ orderBy: { name: "asc" } }),
      db.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      db.notification.count({ where: { userId: user.id, readAt: null } }),
    ]);
  const shared = { me, categories, notifications, unreadNotifications };
  if (user.role === "BUYER") {
    const requests = await db.quoteRequest.findMany({
      where: { buyerId: user.id },
      include: { _count: { select: { bids: true, allocations: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    const [referenceProducts, approvedWorkshops] = await Promise.all([
      db.product.findMany({
        where: {
          published: true,
          archived: false,
          workshop: { status: "APPROVED" },
        },
        select: { id: true, name: true, categoryId: true, workshopId: true },
        take: 200,
      }),
      db.workshop.findMany({
        where: { status: "APPROVED" },
        select: {
          id: true,
          name: true,
          specialties: { select: { categoryId: true } },
        },
        take: 200,
      }),
    ]);
    const active = ["SENT", "BIDDING", "ACCEPTED", "IN_PRODUCTION"] as const;
    const [requestTotal, activeRequests, deliveredRequests, requestsPreview] =
      await Promise.all([
        db.quoteRequest.count({ where: { buyerId: user.id } }),
        db.quoteRequest.count({
          where: { buyerId: user.id, status: { in: [...active] } },
        }),
        db.quoteRequest.count({
          where: { buyerId: user.id, status: "DELIVERED" },
        }),
        db.quoteRequest.findMany({
          where: { buyerId: user.id, status: { in: [...active] } },
          include: { _count: { select: { bids: true, allocations: true } } },
          orderBy: [{ deliveryDate: "asc" }, { id: "asc" }],
          take: 3,
        }),
      ]);
    return {
      ...shared,
      requests,
      referenceProducts,
      approvedWorkshops,
      overview: {
        requests: requestTotal,
        activeRequests,
        deliveredRequests,
        requestsPreview,
      },
    };
  }
  if (user.role === "ARTISAN") {
    const workshop = await db.workshop.findUnique({
      where: { ownerId: user.id },
      include: {
        ...workshopInclude,
        application: { include: { documents: { include: { asset: true } } } },
      },
    });
    if (!workshop) return { ...shared, workshop: null };
    if (["PENDING", "REJECTED"].includes(workshop.status))
      return {
        ...shared,
        workshop,
        products: [],
        batches: [],
        invitations: [],
        allocations: [],
        overview: {
          openInvitations: 0,
          activeAllocations: 0,
          publishedBatches: 0,
          invitationsPreview: [],
          allocationsPreview: [],
        },
      };
    const [products, batches, invitations, allocations] = await Promise.all([
      db.product.findMany({
        where: { workshopId: workshop.id },
        include: { media, category: true },
        take: 100,
      }),
      db.productionBatch.findMany({
        where: { workshopId: workshop.id },
        include: {
          product: true,
          milestones: { include: { media }, orderBy: { position: "asc" } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      db.quoteInvitation.findMany({
        where: { workshopId: workshop.id },
        include: {
          quote: {
            include: {
              category: true,
              product: { select: { id: true, name: true, workshopId: true } },
              media,
              bids: { where: { workshopId: workshop.id } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      db.fulfillmentAllocation.findMany({
        where: { workshopId: workshop.id },
        include: { quote: true, batches: true },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);
    const preferred = await db.workshop.findMany({
      where: {
        id: {
          in: invitations.flatMap((i) =>
            i.quote.preferredWorkshopId ? [i.quote.preferredWorkshopId] : [],
          ),
        },
      },
      select: { id: true, name: true },
    });
    const open: Prisma.QuoteInvitationWhereInput = {
      workshopId: workshop.id,
      quote:
        workshop.status === "APPROVED"
          ? {
              status: { in: ["SENT", "BIDDING"] },
              biddingDeadline: { gt: new Date() },
            }
          : { id: "" },
    };
    const [
      openInvitations,
      activeAllocations,
      publishedBatches,
      invitationsPreview,
      allocationsPreview,
    ] = await Promise.all([
      db.quoteInvitation.count({ where: open }),
      db.fulfillmentAllocation.count({
        where: { workshopId: workshop.id, status: { not: "DELIVERED" } },
      }),
      db.productionBatch.count({
        where: { workshopId: workshop.id, published: true },
      }),
      db.quoteInvitation.findMany({
        where: open,
        include: { quote: true },
        orderBy: [{ quote: { biddingDeadline: "asc" } }, { id: "asc" }],
        take: 3,
      }),
      db.fulfillmentAllocation.findMany({
        where: { workshopId: workshop.id, status: { not: "DELIVERED" } },
        include: { quote: true, batches: true },
        orderBy: [{ completionDate: "asc" }, { id: "asc" }],
        take: 3,
      }),
    ]);
    return {
      ...shared,
      workshop,
      products,
      batches,
      invitations: invitations.map((i) => ({
        ...i,
        quote: {
          ...i.quote,
          preferredWorkshopName: preferred.find(
            (w) => w.id === i.quote.preferredWorkshopId,
          )?.name,
        },
      })),
      allocations,
      overview: {
        openInvitations,
        activeAllocations,
        publishedBatches,
        invitationsPreview,
        allocationsPreview,
      },
    };
  }
  const [
    workshops,
    requests,
    news,
    audits,
    productCount,
    requestCount,
    userCount,
    pendingWorkshops,
    routingRequestsPreview,
  ] = await Promise.all([
    db.workshop.findMany({
      include: {
        ...workshopInclude,
        owner: { select: { name: true, email: true } },
        application: { include: { documents: { include: { asset: true } } } },
      },
      take: 100,
      orderBy: { createdAt: "desc" },
    }),
    db.quoteRequest.findMany({
      where: { status: { not: "DRAFT" } },
      include: {
        _count: {
          select: { bids: true, invitations: true, allocations: true },
        },
      },
      take: 100,
      orderBy: { createdAt: "desc" },
    }),
    db.newsPost.findMany({ take: 100, orderBy: { createdAt: "desc" } }),
    db.auditLog.findMany({
      include: { actor: { select: { name: true } } },
      take: 100,
      orderBy: { createdAt: "desc" },
    }),
    db.product.count(),
    db.quoteRequest.count(),
    db.user.count(),
    db.workshop.count({ where: { status: "PENDING" } }),
    db.quoteRequest.findMany({
      where: {
        status: { in: ["SENT", "BIDDING"] },
        biddingDeadline: { gt: new Date() },
        bids: { none: {} },
      },
      include: {
        _count: {
          select: { bids: true, invitations: true, allocations: true },
        },
      },
      orderBy: [{ biddingDeadline: "asc" }, { id: "asc" }],
      take: 3,
    }),
  ]);
  return {
    ...shared,
    workshops,
    requests,
    news,
    audits,
    routingRequestsPreview,
    stats: {
      products: productCount,
      requests: requestCount,
      users: userCount,
      pendingWorkshops,
    },
  };
}

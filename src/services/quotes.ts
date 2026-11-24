import { db } from "@/lib/db";
import { check } from "@/lib/errors";
import {
  acceptSchema,
  bidSchema,
  quoteSchema,
  selectionSchema,
} from "@/lib/schemas";
import { Actor, role, artisan, ownedMedia } from "./policy";
import { serial, lockQuote, Tx } from "@/persistence/transactions";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
function fieldCheck(condition: unknown, field: string, message: string) {
  if (!condition)
    throw new ZodError([{ code: "custom", path: [field], message }]);
}
export async function audit(
  tx: Tx,
  user: Actor,
  entity: string,
  entityId: string,
  action: string,
  details: Prisma.InputJsonValue = {},
) {
  await tx.auditLog.create({
    data: { actorId: user.id, entity, entityId, action, details },
  });
}
export async function notify(
  tx: Tx,
  userId: string,
  message: string,
  href: string,
) {
  await tx.notification.create({ data: { userId, message, href } });
}
const href = (id: string) => `/tai-khoan/yeu-cau-bao-gia/${id}`;
function validateDates(d: {
  biddingDeadline: Date;
  deliveryDate: Date;
  budgetMin?: number | null;
  budgetMax?: number | null;
}) {
  check(d.biddingDeadline > new Date(), "Hạn báo giá phải ở tương lai.");
  check(d.deliveryDate > d.biddingDeadline, "Ngày giao phải sau hạn báo giá.");
  check(
    !d.budgetMin || !d.budgetMax || d.budgetMin <= d.budgetMax,
    "Ngân sách tối đa phải lớn hơn tối thiểu.",
  );
}
export async function saveQuote(user: Actor, input: unknown, id?: string) {
  role(user, "BUYER");
  const { mediaIds, ...d } = quoteSchema.parse(input);
  validateDates(d);
  await ownedMedia(user, mediaIds, true);
  fieldCheck(
    await db.category.count({ where: { id: d.categoryId, active: true } }),
    "categoryId",
    "Danh mục không còn hoạt động.",
  );
  if (d.preferredWorkshopId)
    fieldCheck(
      await db.workshop.count({
        where: {
          id: d.preferredWorkshopId,
          status: "APPROVED",
          specialties: { some: { categoryId: d.categoryId } },
        },
      }),
      "preferredWorkshopId",
      "Xưởng không còn nhận yêu cầu trong loại sản phẩm này. Hãy chọn lại hoặc bỏ lựa chọn.",
    );
  if (d.productId)
    fieldCheck(
      await db.product.count({
        where: {
          id: d.productId,
          categoryId: d.categoryId,
          published: true,
          archived: false,
          workshop: { status: "APPROVED" },
        },
      }),
      "productId",
      "Sản phẩm không còn phù hợp hoặc đã ngừng công bố. Hãy chọn lại hoặc bỏ lựa chọn.",
    );
  return serial(async (tx) => {
    if (id) {
      await lockQuote(tx, id);
      const q = await tx.quoteRequest.findUnique({ where: { id } });
      check(q && q.buyerId === user.id, "Không tìm thấy yêu cầu.", 404);
      check(q.status === "DRAFT", "Chỉ được sửa bản nháp.", 409);
    }
    const data = {
      ...d,
      productId: d.productId || null,
      preferredWorkshopId: d.preferredWorkshopId || null,
    };
    const q = id
      ? await tx.quoteRequest.update({
          where: { id },
          data: { ...data, version: { increment: 1 } },
        })
      : await tx.quoteRequest.create({ data: { ...data, buyerId: user.id } });
    await tx.quoteMedia.deleteMany({ where: { quoteId: q.id } });
    await tx.quoteMedia.createMany({
      data: mediaIds.map((assetId, position) => ({
        quoteId: q.id,
        assetId,
        position,
      })),
    });
    return { ...q, mediaIds };
  });
}
export async function submitQuote(user: Actor, id: string) {
  role(user, "BUYER");
  return serial(async (tx) => {
    await lockQuote(tx, id);
    const q = await tx.quoteRequest.findUnique({ where: { id } });
    check(q && q.buyerId === user.id, "Không tìm thấy yêu cầu.", 404);
    if (["SENT", "BIDDING"].includes(q.status)) return q;
    check(q.status === "DRAFT", "Yêu cầu không còn là bản nháp.", 409);
    validateDates(q);
    const workshops = await tx.workshop.findMany({
      where: {
        status: "APPROVED",
        capacity: { gt: 0 },
        specialties: { some: { categoryId: q.categoryId } },
      },
      take: 100,
    });
    for (const w of workshops) {
      await tx.quoteInvitation.upsert({
        where: { quoteId_workshopId: { quoteId: id, workshopId: w.id } },
        create: {
          quoteId: id,
          workshopId: w.id,
          basis:
            w.id === q.preferredWorkshopId
              ? "Người mua đã chọn xưởng này. Chuyên môn phù hợp với yêu cầu."
              : "Cùng chuyên môn sản phẩm; công suất khai báo cần được xác nhận trong báo giá.",
        },
        update: {},
      });
      await notify(
        tx,
        w.ownerId,
        `Lời mời báo giá: ${q.title}`,
        "/nghe-nhan/bao-gia",
      );
    }
    await audit(tx, user, "quote", id, "Gửi yêu cầu", {
      matches: workshops.length,
    });
    return tx.quoteRequest.update({
      where: { id },
      data: { status: "SENT", version: { increment: 1 } },
    });
  });
}
export async function cancelQuote(user: Actor, id: string, remove = false) {
  role(user, "BUYER");
  return serial(async (tx) => {
    await lockQuote(tx, id);
    const q = await tx.quoteRequest.findUnique({ where: { id } });
    check(q && q.buyerId === user.id, "Không tìm thấy yêu cầu.", 404);
    check(
      ["DRAFT", "SENT", "BIDDING"].includes(q.status),
      "Không thể hủy sau khi đã chốt phân bổ.",
      409,
    );
    if (remove) {
      check(q.status === "DRAFT", "Chỉ được xóa bản nháp.");
      await tx.quoteRequest.delete({ where: { id } });
    } else
      await tx.quoteRequest.update({
        where: { id },
        data: { status: "CANCELLED", version: { increment: 1 } },
      });
    await audit(tx, user, "quote", id, remove ? "Xóa nháp" : "Hủy yêu cầu");
    return { id };
  });
}
export async function bid(user: Actor, id: string, input: unknown) {
  const w = await artisan(user);
  const d = bidSchema.parse(input);
  return serial(async (tx) => {
    await lockQuote(tx, id);
    const q = await tx.quoteRequest.findUnique({
      where: { id },
      include: { invitations: { where: { workshopId: w.id } } },
    });
    check(
      q && q.invitations.length,
      "Bạn không được mời vào yêu cầu này.",
      403,
    );
    const fresh = await tx.workshop.findUnique({ where: { id: w.id } });
    check(fresh?.status === "APPROVED", "Xưởng đang bị hạn chế.", 403);
    check(
      ["SENT", "BIDDING"].includes(q.status) && q.biddingDeadline > new Date(),
      "Đã đóng nhận báo giá.",
      409,
    );
    check(
      d.completionDate <= q.deliveryDate && d.completionDate > new Date(),
      "Ngày hoàn thành phải ở tương lai và không trễ ngày giao.",
    );
    const old = await tx.bid.findUnique({
      where: { quoteId_workshopId: { quoteId: id, workshopId: w.id } },
    });
    if (old)
      check(
        d.version === old.version,
        "Báo giá đã thay đổi. Vui lòng tải lại.",
        409,
      );
    const { version, ...terms } = d;
    const b = await tx.bid.upsert({
      where: { quoteId_workshopId: { quoteId: id, workshopId: w.id } },
      create: { ...terms, quoteId: id, workshopId: w.id },
      update: { ...terms, version: { increment: 1 } },
    });
    await tx.quoteRequest.update({
      where: { id },
      data: {
        status: "BIDDING",
        version: { increment: 1 },
        proposal: Prisma.DbNull,
      },
    });
    await notify(tx, q.buyerId, `Có báo giá mới từ ${w.name}`, href(id));
    await audit(tx, user, "bid", b.id, old ? "Sửa báo giá" : "Gửi báo giá");
    return b;
  });
}
export type AllocationSelection = {
  bidId: string;
  quantity: number;
  version: number;
};
export function validatePlan(
  quantity: number,
  selections: AllocationSelection[],
  bids: {
    id: string;
    quantity: number;
    version: number;
    completionDate: Date;
    workshop: { status: string };
  }[],
  deliveryDate: Date,
) {
  check(
    new Set(selections.map((s) => s.bidId)).size === selections.length,
    "Không được chọn trùng báo giá.",
  );
  check(
    selections.reduce((n, s) => n + s.quantity, 0) === quantity,
    "Tổng phân bổ phải đúng số lượng yêu cầu.",
  );
  for (const s of selections) {
    const b = bids.find((b) => b.id === s.bidId);
    check(b, "Báo giá không thuộc yêu cầu.");
    check(
      Number.isInteger(s.quantity) &&
        s.quantity > 0 &&
        s.quantity <= b.quantity,
      "Số lượng phân bổ vượt mức chào hoặc không hợp lệ.",
    );
    check(
      b.version === s.version,
      "Báo giá đã thay đổi. Vui lòng xem lại giá.",
      409,
    );
    check(
      b.workshop.status === "APPROVED" && b.completionDate <= deliveryDate,
      "Xưởng hoặc thời hạn báo giá không còn phù hợp.",
      409,
    );
  }
}
export async function accept(user: Actor, id: string, input: unknown) {
  role(user, "BUYER");
  const d = acceptSchema.parse(input);
  return serial(async (tx) => {
    await lockQuote(tx, id);
    const q = await tx.quoteRequest.findUnique({
      where: { id },
      include: { bids: { include: { workshop: true } }, allocations: true },
    });
    check(q && q.buyerId === user.id, "Không tìm thấy yêu cầu.", 404);
    const committed = () =>
      tx.quoteRequest.findUniqueOrThrow({
        where: { id },
        include: {
          allocations: {
            include: {
              workshop: {
                select: { id: true, name: true, status: true, ownerId: true },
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
    if (q.acceptanceKey === d.idempotencyKey) return committed();
    check(
      q.status === "BIDDING" && q.version === d.version,
      "Yêu cầu đã thay đổi hoặc đã được chốt.",
      409,
    );
    check(
      q.biddingDeadline > new Date(),
      "Đã hết hạn nhận báo giá; tạo yêu cầu mới để thương lượng lại.",
      409,
    );
    validatePlan(q.quantity, d.selections, q.bids, q.deliveryDate);
    for (const s of d.selections) {
      const b = q.bids.find((b) => b.id === s.bidId)!;
      await tx.fulfillmentAllocation.create({
        data: {
          quoteId: id,
          workshopId: b.workshopId,
          bidId: b.id,
          quantity: s.quantity,
          unitPrice: b.unitPrice,
          completionDate: b.completionDate,
          conditions: b.notes,
        },
      });
      await notify(
        tx,
        b.workshop.ownerId,
        `Được phân bổ ${s.quantity} ${q.unit}: ${q.title}`,
        "/nghe-nhan/don-duoc-phan-bo",
      );
    }
    await audit(tx, user, "quote", id, "Chốt phân bổ", {
      selections: d.selections,
    });
    await tx.quoteRequest.update({
      where: { id },
      data: {
        status: "ACCEPTED",
        acceptanceKey: d.idempotencyKey,
        version: { increment: 1 },
      },
    });
    return committed();
  });
}
export async function transitionAllocation(
  user: Actor,
  id: string,
  action: string,
) {
  return serial(async (tx) => {
    const initial = await tx.fulfillmentAllocation.findUnique({
      where: { id },
    });
    check(initial, "Không tìm thấy phân bổ.", 404);
    await lockQuote(tx, initial.quoteId);
    const a = await tx.fulfillmentAllocation.findUniqueOrThrow({
      where: { id },
      include: { quote: true, workshop: true },
    });
    if (action === "receive") {
      role(user, "BUYER");
      check(a.quote.buyerId === user.id, "Không có quyền xác nhận.", 403);
      check(a.status === "DISPATCHED", "Xưởng chưa gửi hàng.", 409);
      await tx.fulfillmentAllocation.update({
        where: { id },
        data: { status: "DELIVERED" },
      });
      const remaining = await tx.fulfillmentAllocation.count({
        where: { quoteId: a.quoteId, status: { not: "DELIVERED" } },
      });
      if (!remaining)
        await tx.quoteRequest.update({
          where: { id: a.quoteId },
          data: { status: "DELIVERED", version: { increment: 1 } },
        });
      await notify(
        tx,
        a.workshop.ownerId,
        "Người mua đã xác nhận nhận hàng.",
        "/nghe-nhan/don-duoc-phan-bo",
      );
    } else {
      role(user, "ARTISAN");
      check(
        a.workshop.ownerId === user.id,
        "Không có quyền cập nhật phân bổ.",
        403,
      );
      check(["start", "dispatch"].includes(action), "Thao tác không hợp lệ.");
      check(
        a.status === (action === "start" ? "ALLOCATED" : "IN_PRODUCTION"),
        "Trạng thái không cho phép thao tác này.",
        409,
      );
      if (action === "dispatch") {
        const batches = await tx.productionBatch.findMany({
          where: { allocationId: id },
        });
        check(
          batches.length &&
            batches.every((b) => b.completedAt) &&
            batches.reduce((n, b) => n + b.quantity, 0) === a.quantity,
          "Cần các lô đã hoàn thành và đủ số lượng trước khi gửi.",
        );
      }
      await tx.fulfillmentAllocation.update({
        where: { id },
        data: { status: action === "start" ? "IN_PRODUCTION" : "DISPATCHED" },
      });
      if (action === "start")
        await tx.quoteRequest.update({
          where: { id: a.quoteId },
          data: { status: "IN_PRODUCTION", version: { increment: 1 } },
        });
      await notify(
        tx,
        a.quote.buyerId,
        `${a.workshop.name} ${action === "start" ? "đã bắt đầu sản xuất" : "đã gửi hàng"}.`,
        href(a.quoteId),
      );
    }
    await audit(tx, user, "allocation", id, action);
    return { id };
  });
}
export async function routeRequest(
  user: Actor,
  id: string,
  workshopIds: string[],
) {
  role(user, "ADMIN");
  return serial(async (tx) => {
    await lockQuote(tx, id);
    const q = await tx.quoteRequest.findUnique({ where: { id } });
    check(
      q &&
        ["SENT", "BIDDING"].includes(q.status) &&
        q.biddingDeadline > new Date(),
      "Yêu cầu đã đóng.",
      409,
    );
    const ws = await tx.workshop.findMany({
      where: {
        id: { in: workshopIds },
        status: "APPROVED",
        specialties: { some: { categoryId: q.categoryId } },
      },
    });
    check(ws.length === new Set(workshopIds).size, "Có xưởng không phù hợp.");
    for (const w of ws) {
      const r = await tx.quoteInvitation.createMany({
        data: [
          {
            quoteId: id,
            workshopId: w.id,
            basis: "Quản trị viên điều phối theo chuyên môn phù hợp.",
          },
        ],
        skipDuplicates: true,
      });
      if (r.count)
        await notify(
          tx,
          w.ownerId,
          `Lời mời được điều phối: ${q.title}`,
          "/nghe-nhan/bao-gia",
        );
    }
    await audit(tx, user, "quote", id, "Điều phối lời mời", { workshopIds });
    return { id };
  });
}
export async function propose(user: Actor, id: string, input: unknown) {
  role(user, "ADMIN");
  const selections = selectionSchema.parse(input);
  return serial(async (tx) => {
    await lockQuote(tx, id);
    const q = await tx.quoteRequest.findUnique({
      where: { id },
      include: { bids: { include: { workshop: true } } },
    });
    check(
      q && q.status === "BIDDING" && q.biddingDeadline > new Date(),
      "Yêu cầu đã đóng.",
      409,
    );
    validatePlan(q.quantity, selections, q.bids, q.deliveryDate);
    await tx.quoteRequest.update({
      where: { id },
      data: { proposal: selections },
    });
    await audit(tx, user, "quote", id, "Đề xuất phân bổ", { selections });
    await notify(
      tx,
      q.buyerId,
      "Có phương án phân bổ để bạn xem xét. Chưa phát sinh cam kết.",
      href(id),
    );
    return { id };
  });
}

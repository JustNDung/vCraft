import { z } from "zod";
z.config(z.locales.vi());
const text = (min = 1, max = 500) =>
  z
    .string()
    .trim()
    .min(min, `Nhập ít nhất ${min} ký tự.`)
    .max(max, `Tối đa ${max} ký tự.`);
const qty = z.coerce
  .number()
  .int("Nhập số nguyên.")
  .min(1, "Số lượng phải lớn hơn 0.")
  .max(1000000, "Tối đa 1.000.000.");
const price = z.coerce
  .number()
  .int()
  .min(1, "Giá phải lớn hơn 0.")
  .max(1000000000);
export const mediaIds = z.array(z.string()).max(8, "Tối đa 8 ảnh.").default([]);
export const quoteSchema = z
  .object({
    title: text(5, 200),
    categoryId: z.string().trim().min(1, "Chọn loại sản phẩm."),
    productId: z.string().nullish(),
    preferredWorkshopId: z.string().nullish(),
    specifications: text(15, 10000),
    quantity: qty,
    unit: text(1, 30),
    deliveryDate: z.coerce.date(),
    biddingDeadline: z.preprocess(
      (value) =>
        typeof value === "string" &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
          ? value + "+07:00"
          : value,
      z.coerce.date(),
    ),
    destination: text(5, 500),
    customization: z.string().max(2000).default(""),
    budgetMin: z.coerce.number().int().min(0).max(2147483647).nullish(),
    budgetMax: z.coerce.number().int().min(0).max(2147483647).nullish(),
    contactName: text(2, 100),
    contactPhone: text(8, 30),
    mediaIds,
  })
  .superRefine((d, ctx) => {
    if (d.biddingDeadline <= new Date())
      ctx.addIssue({
        code: "custom",
        path: ["biddingDeadline"],
        message: "Chọn hạn báo giá ở tương lai (giờ Việt Nam).",
      });
    if (d.deliveryDate <= d.biddingDeadline)
      ctx.addIssue({
        code: "custom",
        path: ["deliveryDate"],
        message: "Ngày giao phải sau hạn nhận báo giá.",
      });
    if (d.budgetMin != null && d.budgetMax != null && d.budgetMin > d.budgetMax)
      ctx.addIssue({
        code: "custom",
        path: ["budgetMax"],
        message: "Ngân sách tối đa phải bằng hoặc lớn hơn tối thiểu.",
      });
  });
export const bidSchema = z.object({
  quantity: qty,
  unitPrice: price,
  completionDate: z.coerce.date(),
  notes: z.string().max(3000).default(""),
  version: z.number().int().min(0).optional(),
});
export const selectionSchema = z
  .array(
    z.object({
      bidId: text(),
      quantity: qty,
      version: z.number().int().min(0),
    }),
  )
  .min(1)
  .max(50);
export const acceptSchema = z.object({
  selections: selectionSchema,
  version: z.number().int().min(0),
  idempotencyKey: z.string().min(16).max(100),
  confirmed: z.literal(true, { error: "Vui lòng xác nhận các cam kết." }),
});
export const productSchema = z.object({
  name: text(3, 200),
  categoryId: text(),
  description: text(20, 10000),
  materials: text(),
  dimensions: text(),
  glaze: text(),
  care: text(),
  leadDays: z.coerce.number().int().min(1).max(365),
  referencePrice: z.coerce
    .number()
    .int()
    .min(0)
    .max(1000000000)
    .nullable()
    .optional(),
  published: z.boolean().default(false),
  archived: z.boolean().default(false),
  mediaIds,
});
export const workshopSchema = z.object({
  name: text(3, 200),
  artisan: text(2, 150),
  story: text(30, 10000),
  address: text(5, 500),
  phone: text(8, 30),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  capacity: qty,
  visitAvailable: z.boolean().default(false),
  experienceAvailable: z.boolean().default(false),
  manuallyClosed: z.boolean().default(false),
  categoryIds: z.array(z.string()).min(1),
  mediaIds,
  documentIds: mediaIds,
  openingHours: z
    .array(
      z
        .object({
          weekday: z.number().int().min(0).max(6),
          openMinute: z.number().int().min(0).max(1439),
          closeMinute: z.number().int().min(1).max(1440),
        })
        .refine(
          (h) => h.openMinute < h.closeMinute,
          "Giờ đóng cửa phải sau giờ mở.",
        ),
    )
    .max(7),
});
export const batchSchema = z.object({
  productId: text(),
  allocationId: z.string().nullish(),
  internalCode: text(2, 100),
  quantity: qty,
  startedAt: z.coerce.date(),
  completedAt: z.coerce.date().nullish(),
  published: z.boolean().default(false),
});
export const milestoneSchema = z.object({
  title: text(3, 200),
  description: text(10, 5000),
  occurredAt: z.coerce.date(),
  position: z.coerce.number().int().min(1).max(100),
  mediaIds,
});
export const newsSchema = z.object({
  title: text(5, 200),
  slug: text(3, 200).regex(
    /^[a-z0-9-]+$/,
    "Đường dẫn chỉ dùng chữ thường, số và dấu gạch nối.",
  ),
  category: text(2, 100),
  excerpt: text(10, 500),
  body: text(30, 30000),
  coverId: z.string().nullish(),
  published: z.boolean(),
  archived: z.boolean().default(false),
  pinned: z.boolean().default(false),
});

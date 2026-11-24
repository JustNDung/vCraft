export const money = (n: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(n);
export function vietnamInputDateTime(value: string | Date) {
  return new Date(new Date(value).getTime() + 7 * 3600000)
    .toISOString()
    .slice(0, 16);
}
export const date = (d: string | Date) =>
  new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(d));
export const dateTime = (d: string | Date) =>
  new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(d)) + " (giờ Việt Nam)";
export const labels: Record<string, string> = {
  DRAFT: "Bản nháp",
  SENT: "Đã gửi",
  BIDDING: "Đang nhận báo giá",
  ACCEPTED: "Đã chốt phân bổ",
  IN_PRODUCTION: "Đang sản xuất",
  DISPATCHED: "Đã gửi hàng",
  DELIVERED: "Đã nhận đủ",
  CANCELLED: "Đã hủy",
  ALLOCATED: "Đã phân công",
  PENDING: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Cần bổ sung",
  SUSPENDED: "Tạm ngừng",
};
export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export function isOpen(
  w: {
    manuallyClosed: boolean;
    openingHours: {
      weekday: number;
      openMinute: number;
      closeMinute: number;
    }[];
  },
  now = new Date(),
) {
  if (w.manuallyClosed) return false;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const val = (t: string) => parts.find((p) => p.type === t)?.value || "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
    val("weekday"),
  );
  const minute = Number(val("hour")) * 60 + Number(val("minute"));
  return w.openingHours.some(
    (h) =>
      h.weekday === day && minute >= h.openMinute && minute < h.closeMinute,
  );
}

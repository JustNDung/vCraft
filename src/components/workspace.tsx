"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Bell,
  LayoutDashboard,
  LogOut,
  Package,
  FileText,
  Users,
  Settings,
  CheckCircle2,
  Printer,
} from "lucide-react";
import { api, Action, DataForm, Field, Confirm, useAction } from "./forms";
import { authClient } from "./auth-form";
import { Badge, Empty, PageTitle } from "./ui";
import { date, money, vietnamInputDateTime } from "@/lib/format";
import { VillageMap } from "./map";
const opts = (a: any[]) =>
  a.map((x) => ({ value: x.id, label: x.name || x.title || x.internalCode }));
const media = (a: any[]) => a?.map((m) => m.assetId) || [];
const inputDate = (d: string | Date) => new Date(d).toISOString().slice(0, 10);
const plus = (days: number) =>
  inputDate(new Date(Date.now() + days * 86400000));
const text = (name: string, label: string, wide = false): Field => ({
  name,
  label,
  required: true,
  wide,
});
const area = (name: string, label: string): Field => ({
  ...text(name, label, true),
  type: "textarea",
});
const num = (name: string, label: string): Field => ({
  ...text(name, label),
  type: "number",
  min: 1,
});
const select = (name: string, label: string, items: any[]): Field => ({
  ...text(name, label),
  type: "select",
  options: opts(items),
});
const uploadField: Field = {
  name: "mediaIds",
  label: "Bộ ảnh (ảnh đầu tiên là ảnh bìa)",
  type: "upload",
  wide: true,
};
const buyerNav = [
  ["", "Tổng quan"],
  ["/yeu-cau-bao-gia", "Yêu cầu báo giá"],
];
const artisanNav = [
  ["", "Tổng quan"],
  ["/ho-so-xuong", "Hồ sơ xưởng"],
  ["/san-pham", "Sản phẩm"],
  ["/lo-san-xuat", "Lô sản xuất"],
  ["/bao-gia", "Lời mời báo giá"],
  ["/don-duoc-phan-bo", "Đơn được phân bổ"],
];
const adminNav = [
  ["", "Tổng quan"],
  ["/nghe-nhan", "Duyệt nghệ nhân"],
  ["/danh-muc", "Danh mục"],
  ["/tin-tuc", "Tin cộng đồng"],
  ["/yeu-cau-bao-gia", "Điều phối yêu cầu"],
  ["/nhat-ky", "Nhật ký hệ thống"],
];
export function Workspace({
  path,
  query,
}: {
  path: string[];
  query: Record<string, string | undefined>;
}) {
  const cache = useQueryClient();
  const q = useQuery({
    queryKey: ["workspace"],
    queryFn: () => api("workspace"),
  });
  const router = useRouter();
  const [notifications, setNotifications] = useState(false);
  if (q.isPending)
    return (
      <div className="container loading" role="status">
        Đang tải không gian làm việc…
      </div>
    );
  if (q.isError)
    return (
      <div className="container empty">
        <h1>Chưa tải được dữ liệu</h1>
        <p>{q.error.message}</p>
        <button onClick={() => q.refetch()}>Thử lại</button>
      </div>
    );
  const d = q.data;
  const role = d.me.role;
  const base =
    role === "ADMIN"
      ? "/quan-tri"
      : role === "ARTISAN"
        ? "/nghe-nhan"
        : "/tai-khoan";
  const nav =
    role === "ADMIN" ? adminNav : role === "ARTISAN" ? artisanNav : buyerNav;
  const section = path[1] || "";
  const application = path[0] === "dang-ky-nghe-nhan";
  const mismatch = !application && path[0] !== base.slice(1);
  const unread = d.notifications.filter((n: any) => !n.readAt).length;
  return (
    <div className="workspace">
      <aside className="workspace-sidebar">
        <p className="workspace-role">
          {role === "ADMIN"
            ? "Quản trị làng nghề"
            : role === "ARTISAN"
              ? "Không gian nghệ nhân"
              : "Không gian người mua"}
        </p>
        <strong>{d.me.name}</strong>
        <nav aria-label="Không gian làm việc">
          {nav.map(([url, name], i) => (
            <Link
              key={url}
              href={base + url}
              aria-current={section === url.slice(1) ? "page" : undefined}
            >
              {i === 0 ? (
                <LayoutDashboard size={18} />
              ) : i === 1 ? (
                <FileText size={18} />
              ) : (
                <Package size={18} />
              )}{" "}
              {name}
            </Link>
          ))}
        </nav>
        <button
          className="text-button"
          onClick={() => setNotifications(!notifications)}
        >
          <Bell size={18} />
          Thông báo{" "}
          {unread > 0 && <span className="unread-count">{unread}</span>}
        </button>
        <button
          className="text-button"
          onClick={async () => {
            await authClient.signOut();
            cache.clear();
            router.push("/dang-nhap");
            router.refresh();
          }}
        >
          <LogOut size={18} />
          Đăng xuất
        </button>
        <Link href="/" className="subtle">
          Về làng gốm
        </Link>
      </aside>
      <div className="workspace-main">
        {notifications ? (
          <>
            <PageTitle title="Thông báo" />
            <Action path="notifications">Đánh dấu tất cả đã đọc</Action>
            <div className="notification-list">
              {d.notifications.map((n: any) => (
                <article key={n.id} className={n.readAt ? "" : "unread"}>
                  <Link href={n.href} onClick={() => setNotifications(false)}>
                    {n.message}
                  </Link>
                  <small>{date(n.createdAt)}</small>
                  {!n.readAt && (
                    <Action path={`notifications/${n.id}`} variant="secondary">
                      Đã đọc
                    </Action>
                  )}
                </article>
              ))}
              {!d.notifications.length && <Empty>Chưa có thông báo mới.</Empty>}
            </div>
          </>
        ) : mismatch ? (
          <>
            <PageTitle title="Đến không gian của bạn" />
            <Link className="button" href={base}>
              Mở không gian{" "}
              {role === "ARTISAN"
                ? "nghệ nhân"
                : role === "ADMIN"
                  ? "quản trị"
                  : "người mua"}
            </Link>
          </>
        ) : application ? (
          <WorkshopEditor d={d} />
        ) : role === "BUYER" ? (
          <Buyer d={d} path={path} query={query} />
        ) : role === "ARTISAN" ? (
          <Artisan d={d} path={path} />
        ) : (
          <Admin d={d} path={path} />
        )}
      </div>
    </div>
  );
}
function Overview({ d }: { d: any }) {
  const r = d.requests || [];
  return (
    <>
      <PageTitle
        title={`Chào ${d.me.name}`}
        description="Những cuộc gặp gỡ và cam kết của bạn, cùng một nơi."
      />
      <div className="stat-grid">
        <div>
          <FileText />
          <strong>{r.length}</strong>
          <span>Yêu cầu của bạn</span>
        </div>
        <div>
          <Package />
          <strong>
            {
              r.filter((x: any) =>
                ["ACCEPTED", "IN_PRODUCTION"].includes(x.status),
              ).length
            }
          </strong>
          <span>Đang phối hợp sản xuất</span>
        </div>
        <div>
          <CheckCircle2 />
          <strong>
            {r.filter((x: any) => x.status === "DELIVERED").length}
          </strong>
          <span>Đã nhận đủ hàng</span>
        </div>
      </div>
      <section className="panel">
        <div className="section-heading">
          <h2>Yêu cầu đang thực hiện</h2>
          <Link className="underlined" href="/tai-khoan/yeu-cau-bao-gia">
            Xem tất cả yêu cầu
          </Link>
        </div>
        <RequestList
          requests={r
            .filter((request: any) =>
              ["ACCEPTED", "IN_PRODUCTION", "BIDDING", "SENT"].includes(
                request.status,
              ),
            )
            .slice(0, 3)}
        />
      </section>
      <section className="panel">
        <div className="section-heading">
          <h2>Bắt đầu một đơn hàng</h2>
          <Link className="button" href="/tai-khoan/yeu-cau-bao-gia/moi">
            Tạo yêu cầu báo giá
          </Link>
        </div>
        <p>
          Chia sẻ số lượng, thiết kế và thời hạn. So sánh báo giá của các xưởng,
          rồi chọn một hoặc nhiều xưởng cùng làm.
        </p>
      </section>
      <section className="panel">
        <details>
          <summary>Thông tin tài khoản</summary>
          <DataForm
            endpoint="profile"
            initial={d.me}
            fields={[
              text("name", "Họ tên"),
              { name: "organization", label: "Tổ chức / doanh nghiệp" },
              { name: "phone", label: "Số điện thoại" },
            ]}
          />
        </details>
      </section>
    </>
  );
}
function Buyer({
  d,
  path,
  query,
}: {
  d: any;
  path: string[];
  query: Record<string, string | undefined>;
}) {
  if (!path[1]) return <Overview d={d} />;
  if (path[2] === "moi") return <QuoteEditor d={d} query={query} />;
  if (path[2]) return <QuoteDetail id={path[2]} d={d} />;
  return (
    <>
      <PageTitle
        title="Yêu cầu báo giá"
        description="Từ một ý tưởng đến những cam kết rõ ràng."
      >
        <Link className="button" href="/tai-khoan/yeu-cau-bao-gia/moi">
          Tạo yêu cầu mới
        </Link>
      </PageTitle>
      <RequestList requests={d.requests} />
    </>
  );
}
function RequestList({
  requests,
  admin = false,
}: {
  requests: any[];
  admin?: boolean;
}) {
  return requests.length ? (
    <div className="request-list">
      {requests.map((q) => (
        <Link
          className="request-row"
          key={q.id}
          href={`${admin ? "/quan-tri" : "/tai-khoan"}/yeu-cau-bao-gia/${q.id}`}
        >
          <div>
            <Badge status={q.status} />
            <h3>{q.title}</h3>
            <p>
              {q.quantity.toLocaleString("vi-VN")} {q.unit} · Giao trước{" "}
              {date(q.deliveryDate)}
            </p>
          </div>
          <div>
            <strong>{q._count?.bids || 0}</strong>
            <small>báo giá</small>
          </div>
        </Link>
      ))}
    </div>
  ) : (
    <Empty>Chưa có yêu cầu nào. Hãy bắt đầu từ một ý tưởng.</Empty>
  );
}
function QuoteEditor({
  d,
  query = {},
  existing,
}: {
  d: any;
  query?: Record<string, string | undefined>;
  existing?: any;
}) {
  const router = useRouter();
  const [summary, setSummary] = useState<any>(null);
  const [draft, setDraft] = useState<any>(existing);
  existing = draft;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const initial = existing
    ? {
        ...existing,
        deliveryDate: inputDate(existing.deliveryDate),
        biddingDeadline: inputDate(existing.biddingDeadline),
        referenceIds: media(existing.media),
      }
    : {
        title: "",
        categoryId: query.category || "",
        productId: query.product || null,
        preferredWorkshopId: query.workshop || null,
        unit: "chiếc",
        quantity: 500,
        deliveryDate: plus(30),
        biddingDeadline: plus(7),
        contactName: d.me.name,
        contactPhone: d.me.phone,
        referenceIds: [],
      };
  const fields: Field[] = [
    text("title", "Tên yêu cầu", true),
    select(
      "categoryId",
      "Loại sản phẩm",
      d.categories.filter((c: any) => c.active),
    ),
    {
      ...select("productId", "Sản phẩm tham chiếu", d.referenceProducts),
      required: false,
    },
    {
      ...select("preferredWorkshopId", "Xưởng ưu tiên", d.approvedWorkshops),
      required: false,
    },
    num("quantity", "Tổng số lượng"),
    text("unit", "Đơn vị"),
    area("specifications", "Quy cách, chất liệu, kích thước"),
    {
      name: "customization",
      label: "Yêu cầu tùy chỉnh / in logo",
      type: "textarea",
      wide: true,
    },
    { ...text("deliveryDate", "Ngày cần giao"), type: "date" },
    { ...text("biddingDeadline", "Hạn nhận báo giá"), type: "date" },
    text("destination", "Địa điểm giao hàng", true),
    {
      name: "budgetMin",
      label: "Ngân sách tối thiểu (VND)",
      type: "number",
      min: 0,
    },
    {
      name: "budgetMax",
      label: "Ngân sách tối đa (VND)",
      type: "number",
      min: 0,
    },
    text("contactName", "Người liên hệ"),
    text("contactPhone", "Số điện thoại"),
    {
      name: "referenceIds",
      label: "Ảnh tham chiếu riêng tư",
      type: "upload",
      wide: true,
    },
  ];
  return (
    <>
      <PageTitle
        title={
          existing ? "Chỉnh sửa yêu cầu" : "Kể cho xưởng về ý tưởng của bạn"
        }
        description="Lưu nháp để xem lại thông tin trước khi gửi đến các xưởng."
      />
      <div className="step-labels">
        <span>1. Mô tả yêu cầu</span>
        <span>2. Xem lại & gửi</span>
        <span>3. So sánh báo giá</span>
      </div>
      {summary ? (
        <section className="panel">
          <h2>Xem lại yêu cầu</h2>
          <h3>{summary.title}</h3>
          <p>
            {summary.quantity} {summary.unit} · {summary.destination}
          </p>
          <p>{summary.specifications}</p>
          <p>
            Hạn báo giá: {date(summary.biddingDeadline)} · Ngày giao:{" "}
            {date(summary.deliveryDate)}
          </p>
          <p className="notice">
            Các xưởng đã duyệt và cùng chuyên môn sẽ nhận lời mời. Công suất chỉ
            mang tính tham khảo cho đến khi có báo giá.
          </p>
          <div className="button-row">
            <button className="secondary" onClick={() => setSummary(null)}>
              Tiếp tục sửa
            </button>
            <button
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await api(`quotes/${summary.id}/submit`, {});
                  router.push(`/tai-khoan/yeu-cau-bao-gia/${summary.id}`);
                } catch (e: any) {
                  setError(e.message);
                } finally {
                  setSaving(false);
                }
              }}
            >
              {saving ? "Đang gửi…" : "Gửi đến các xưởng phù hợp"}
            </button>
            <Link href={`/tai-khoan/yeu-cau-bao-gia/${summary.id}`}>
              Giữ bản nháp
            </Link>
          </div>
          {error && <p className="error-text">{error}</p>}
        </section>
      ) : (
        <section className="panel">
          <DataForm
            endpoint={`quotes${existing ? "/" + existing.id : ""}`}
            initial={initial}
            fields={fields}
            label="Lưu nháp & xem lại"
            transform={(v) => ({
              ...v,
              mediaIds: v.referenceIds,
              productId: v.productId || null,
              preferredWorkshopId: v.preferredWorkshopId || null,
            })}
            onDone={(v) => {
              setDraft({
                ...v,
                media:
                  v.mediaIds?.map((assetId: string) => ({ assetId })) || [],
              });
              setSummary(v);
            }}
          />
        </section>
      )}
    </>
  );
}
function QuoteDetail({ id, d }: { id: string; d: any }) {
  const q = useQuery({
    queryKey: ["quote", id],
    queryFn: () => api(`quotes/${id}`),
  });
  const [editing, setEditing] = useState(false);
  if (q.isPending) return <p role="status">Đang tải yêu cầu…</p>;
  if (q.isError) return <p role="alert">{q.error.message}</p>;
  const data = q.data;
  const admin = d.me.role === "ADMIN";
  return (
    <>
      <PageTitle title={data.title}>
        <Badge status={data.status} />
      </PageTitle>
      <div className="quote-facts">
        <span>
          <strong>{data.quantity.toLocaleString("vi-VN")}</strong> {data.unit}
        </span>
        <span>
          Giao trước <strong>{date(data.deliveryDate)}</strong>
        </span>
        <span>
          Nhận báo giá đến <strong>{date(data.biddingDeadline)}</strong>
        </span>
      </div>
      <section className="panel">
        <h2>Thông tin đặt hàng</h2>
        <p>{data.specifications}</p>
        <p>{data.customization}</p>
        <p>Giao đến: {data.destination}</p>
        <p>
          Liên hệ: {data.contactName} · {data.contactPhone}
        </p>
        {(data.budgetMin || data.budgetMax) && (
          <p>
            Ngân sách: {money(data.budgetMin || 0)} –{" "}
            {money(data.budgetMax || 0)}
          </p>
        )}
        <div className="evidence-grid">
          {data.media.map((m: any) => (
            <a
              key={m.assetId}
              href={`/api/v1/media/${m.assetId}`}
              target="_blank"
            >
              <img
                src={`/api/v1/media/${m.assetId}?thumb`}
                alt="Ảnh tham chiếu của người mua"
              />
            </a>
          ))}
        </div>
      </section>
      {data.status === "DRAFT" && !admin && (
        <section className="panel">
          <div className="button-row">
            <button className="secondary" onClick={() => setEditing(!editing)}>
              Chỉnh sửa bản nháp
            </button>
            <Action path={`quotes/${id}/submit`}>Gửi yêu cầu</Action>
            <DeleteDraft id={id} />
          </div>
          {editing && <QuoteEditor d={d} existing={data} />}
        </section>
      )}
      {["SENT", "BIDDING"].includes(data.status) && (
        <>
          <section className="panel">
            <h2>Các xưởng được kết nối</h2>
            {data.invitations.length ? (
              <ul>
                {data.invitations.map((i: any) => (
                  <li key={i.id}>
                    {i.workshop.name} — {i.basis}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="notice">
                Chưa tìm được xưởng phù hợp. Yêu cầu đã được ghi nhận để quản
                trị viên điều phối thêm.
              </p>
            )}
            {!admin && <CancelRequest id={id} />}
          </section>
          <BidComparison q={data} admin={admin} />
          {admin && (
            <section className="panel">
              <h2>Mời thêm xưởng phù hợp</h2>
              <DataForm
                endpoint={`quotes/${id}/route`}
                initial={{ workshopId: "" }}
                fields={[
                  select(
                    "workshopId",
                    "Xưởng",
                    d.workshops.filter(
                      (w: any) =>
                        w.status === "APPROVED" &&
                        w.specialties.some(
                          (s: any) => s.categoryId === data.categoryId,
                        ),
                    ),
                  ),
                ]}
                transform={(v) => ({ workshopIds: [v.workshopId] })}
                label="Gửi lời mời"
              />
            </section>
          )}
        </>
      )}
      {data.allocations.length > 0 && (
        <section className="panel">
          <h2>Theo dõi từng xưởng</h2>
          {data.allocations.map((a: any) => (
            <Allocation
              key={a.id}
              a={{ ...a, quote: data }}
              buyer={!admin}
              readOnly={admin}
            />
          ))}
        </section>
      )}
    </>
  );
}
function DeleteDraft({ id }: { id: string }) {
  const m = useAction();
  const router = useRouter();
  return (
    <Confirm
      trigger="Xóa bản nháp"
      title="Xóa yêu cầu nháp?"
      pending={m.isPending}
      onConfirm={async () => {
        await m.mutateAsync({ path: `quotes/${id}`, method: "DELETE" });
        router.push("/tai-khoan/yeu-cau-bao-gia");
      }}
    >
      <p>Bản nháp này sẽ bị xóa. Chưa có cam kết thương mại nào.</p>
    </Confirm>
  );
}
function CancelRequest({ id }: { id: string }) {
  const m = useAction();
  return (
    <Confirm
      trigger="Hủy yêu cầu"
      title="Dừng nhận báo giá?"
      pending={m.isPending}
      onConfirm={() => m.mutateAsync({ path: `quotes/${id}/cancel` })}
    >
      <p>
        Các báo giá được giữ trong lịch sử. Yêu cầu sẽ đóng và không thể chốt
        đơn.
      </p>
    </Confirm>
  );
}
function BidComparison({ q, admin = false }: { q: any; admin?: boolean }) {
  const [selected, setSelected] = useState<Record<string, number>>({});
  const m = useAction();
  const total = Object.values(selected).reduce((a, b) => a + b, 0);
  const price = q.bids.reduce(
    (n: number, b: any) => n + (selected[b.id] || 0) * b.unitPrice,
    0,
  );
  const selections = q.bids
    .filter((b: any) => (selected[b.id] || 0) > 0)
    .map((b: any) => ({
      bidId: b.id,
      quantity: selected[b.id],
      version: b.version,
    }));
  return (
    <section className="panel">
      <div className="section-heading">
        <h2>So sánh báo giá</h2>
        <span>Giá cố định trên mỗi đơn vị trong số lượng chào.</span>
      </div>
      {q.proposal && (
        <div className="notice">
          <p>
            Quản trị viên đã đề xuất một phương án. Bạn vẫn là người quyết định
            cuối cùng.
          </p>
          <button
            className="secondary"
            onClick={() =>
              setSelected(
                Object.fromEntries(
                  q.proposal.map((s: any) => [s.bidId, s.quantity]),
                ),
              )
            }
          >
            Xem phương án đề xuất
          </button>
        </div>
      )}
      {q.bids.length ? (
        <>
          <div className="bid-table">
            <div className="bid-head">
              <span>Xưởng</span>
              <span>Số lượng chào</span>
              <span>Đơn giá</span>
              <span>Ước tính</span>
              <span>Hoàn thành</span>
              <span>Chọn phân bổ</span>
            </div>
            {q.bids.map((b: any) => (
              <div className="bid-row" key={b.id}>
                <div>
                  <strong>{b.workshop.name}</strong>
                  <p>{b.notes || "Không có điều kiện bổ sung."}</p>
                  {b.workshop.status !== "APPROVED" && (
                    <Badge status={b.workshop.status} />
                  )}
                </div>
                <div data-label="Số lượng chào">
                  {b.quantity.toLocaleString("vi-VN")}
                </div>
                <div data-label="Đơn giá">{money(b.unitPrice)}</div>
                <div data-label="Ước tính">
                  {money(b.quantity * b.unitPrice)}
                </div>
                <div data-label="Hoàn thành">{date(b.completionDate)}</div>
                <label>
                  Phân bổ
                  <input
                    aria-label={`Phân bổ cho ${b.workshop.name}`}
                    type="number"
                    min="0"
                    max={b.quantity}
                    value={selected[b.id] || 0}
                    disabled={b.workshop.status !== "APPROVED"}
                    onChange={(e) =>
                      setSelected({
                        ...selected,
                        [b.id]: Number(e.target.value),
                      })
                    }
                  />
                </label>
              </div>
            ))}
          </div>
          <div className="allocation-summary">
            <p>
              Đã chọn{" "}
              <strong>
                {total.toLocaleString("vi-VN")} /{" "}
                {q.quantity.toLocaleString("vi-VN")}
              </strong>
              <small>
                Còn lại: {(q.quantity - total).toLocaleString("vi-VN")} {q.unit}
              </small>
            </p>
            <p>
              Tổng giá trị<strong>{money(price)}</strong>
            </p>
          </div>
          {total !== q.quantity && (
            <p className="field-hint">
              Phân bổ cần đủ đúng {q.quantity.toLocaleString("vi-VN")} {q.unit}{" "}
              trước khi xác nhận.
            </p>
          )}
          {admin ? (
            <Action path={`quotes/${q.id}/proposal`} body={{ selections }}>
              Gửi đề xuất cho người mua
            </Action>
          ) : (
            <Confirm
              trigger="Xem & chốt phân bổ"
              title="Xác nhận cam kết đặt hàng"
              pending={m.isPending}
              onConfirm={() =>
                m.mutateAsync({
                  path: `quotes/${q.id}/accept`,
                  body: {
                    selections,
                    version: q.version,
                    idempotencyKey: crypto.randomUUID(),
                    confirmed: true,
                  },
                })
              }
            >
              <p>
                Bạn xác nhận đặt {total.toLocaleString("vi-VN")} {q.unit}, tổng{" "}
                {money(price)}.
              </p>
              <ul>
                {q.bids
                  .filter((b: any) => selected[b.id] > 0)
                  .map((b: any) => (
                    <li key={b.id}>
                      {b.workshop.name}: {selected[b.id]} {q.unit},{" "}
                      {money(b.unitPrice)}/đơn vị, xong trước{" "}
                      {date(b.completionDate)}. {b.notes}
                    </li>
                  ))}
              </ul>
              <p>
                Giá và điều kiện được lưu cố định. Không thể tự hủy sau khi xác
                nhận.
              </p>
            </Confirm>
          )}
        </>
      ) : (
        <Empty>
          Chưa có báo giá. Các xưởng được mời sẽ gửi phương án tại đây.
        </Empty>
      )}
    </section>
  );
}
function Artisan({ d, path }: { d: any; path: string[] }) {
  const s = path[1];
  if (s === "ho-so-xuong" || !d.workshop) return <WorkshopEditor d={d} />;
  const w = d.workshop;
  if (!s)
    return (
      <>
        <PageTitle
          title={`Chào xưởng ${w.name}`}
          description="Giữ nhịp sản xuất, lưu lại câu chuyện của từng lô."
        >
          <Badge status={w.status} />
        </PageTitle>
        {w.status !== "APPROVED" && (
          <p className="notice">
            {w.application?.notes || "Hồ sơ đang chờ quản trị viên xem xét."}{" "}
            Bạn có thể cập nhật hồ sơ; chỉ xưởng đã duyệt được nhận đơn mới và
            công bố nội dung.
          </p>
        )}
        <div className="stat-grid">
          <div>
            <FileText />
            <strong>
              {
                d.invitations.filter((i: any) =>
                  ["SENT", "BIDDING"].includes(i.quote.status),
                ).length
              }
            </strong>
            <span>Lời mời đang mở</span>
          </div>
          <div>
            <Package />
            <strong>
              {
                d.allocations.filter((a: any) => a.status !== "DELIVERED")
                  .length
              }
            </strong>
            <span>Cam kết đang thực hiện</span>
          </div>
          <div>
            <CheckCircle2 />
            <strong>{d.batches.filter((b: any) => b.published).length}</strong>
            <span>Lô đã công bố</span>
          </div>
        </div>
        <section className="panel">
          <h2>Những cam kết sắp tới</h2>
          {d.allocations
            .filter((a: any) => a.status !== "DELIVERED")
            .map((a: any) => (
              <Allocation key={a.id} a={a} />
            ))}
          {!d.allocations.length && (
            <Empty>Chưa có phân bổ. Hãy kiểm tra lời mời báo giá.</Empty>
          )}
        </section>
      </>
    );
  if (s === "don-duoc-phan-bo")
    return (
      <>
        <PageTitle
          title="Đơn được phân bổ"
          description="Cam kết đã chốt được giữ nguyên giá, số lượng và thời hạn."
        />
        {d.allocations.map((a: any) => (
          <Allocation key={a.id} a={a} />
        ))}
        {!d.allocations.length && <Empty>Chưa có đơn được phân bổ.</Empty>}
      </>
    );
  if (s === "bao-gia")
    return (
      <>
        <PageTitle
          title="Lời mời báo giá"
          description="Công suất khai báo là tham khảo. Hãy xác nhận số lượng có thể thực hiện trong báo giá."
        />
        {d.invitations.map((i: any) => (
          <section className="panel" key={i.id}>
            <Badge status={i.quote.status} />
            <h2>{i.quote.title}</h2>
            <p>{i.quote.specifications}</p>
            <p>
              {i.quote.quantity} {i.quote.unit} · Giao trước{" "}
              {date(i.quote.deliveryDate)} · Hạn báo giá{" "}
              {date(i.quote.biddingDeadline)}
            </p>
            <p>{i.basis}</p>
            <p>
              Liên hệ: {i.quote.contactName} · {i.quote.contactPhone} ·{" "}
              {i.quote.destination}
            </p>
            {["SENT", "BIDDING"].includes(i.quote.status) &&
            new Date(i.quote.biddingDeadline) > new Date() &&
            w.status === "APPROVED" ? (
              <details>
                <summary>
                  {i.quote.bids[0] ? "Sửa báo giá đã gửi" : "Gửi báo giá"}
                </summary>
                <BidForm q={i.quote} />
              </details>
            ) : (
              <p>Yêu cầu hiện không nhận báo giá từ xưởng.</p>
            )}
          </section>
        ))}
        {!d.invitations.length && (
          <Empty>
            Chưa có lời mời. Kiểm tra chuyên môn và hồ sơ xưởng của bạn.
          </Empty>
        )}
      </>
    );
  if (w.status !== "APPROVED" && s === "san-pham")
    return (
      <Empty>Chức năng quản lý sản phẩm mở sau khi hồ sơ được duyệt.</Empty>
    );
  if (s === "san-pham") return <Products d={d} />;
  if (s === "lo-san-xuat") return <Batches d={d} id={path[2]} />;
  return <Empty>Không tìm thấy chức năng.</Empty>;
}
function BidForm({ q }: { q: any }) {
  const old = q.bids[0];
  return (
    <>
      <p className="notice">
        Đơn giá cố định áp dụng cho mọi số lượng được chọn đến mức bạn chào.
        Điều kiện được khóa khi người mua chốt.
      </p>
      <DataForm
        key={old?.updatedAt || q.id}
        endpoint={`quotes/${q.id}/bid`}
        initial={
          old
            ? { ...old, completionDate: inputDate(old.completionDate) }
            : {
                quantity: q.quantity,
                unitPrice: 75000,
                completionDate: inputDate(q.deliveryDate),
                notes: "",
              }
        }
        fields={[
          num("quantity", "Số lượng có thể đáp ứng"),
          num("unitPrice", "Đơn giá (VND)"),
          { ...text("completionDate", "Ngày hoàn thành"), type: "date" },
          {
            name: "notes",
            label: "Điều kiện và ghi chú",
            type: "textarea",
            wide: true,
          },
        ]}
        transform={(v) => ({ ...v, version: old?.version })}
        label={old ? "Cập nhật báo giá" : "Gửi báo giá"}
      />
    </>
  );
}
function Allocation({
  a,
  buyer = false,
  readOnly = false,
}: {
  a: any;
  buyer?: boolean;
  readOnly?: boolean;
}) {
  return (
    <article className="allocation-card">
      <div className="section-heading">
        <div>
          <h3>{a.workshop?.name || a.quote.title}</h3>
          <p>
            {a.quantity.toLocaleString("vi-VN")} {a.quote.unit} ·{" "}
            {money(a.unitPrice)}/đơn vị · Tổng {money(a.quantity * a.unitPrice)}
          </p>
        </div>
        <Badge status={a.status} />
      </div>
      <p>
        Hoàn thành trước {date(a.completionDate)} ·{" "}
        {a.conditions || "Không có điều kiện bổ sung."}
      </p>
      {a.workshop?.status === "SUSPENDED" && (
        <p className="notice">
          Xưởng tạm ngừng nhận đơn mới. Cam kết này vẫn được lưu và theo dõi.
        </p>
      )}
      <div className="button-row">
        {buyer && a.status === "DISPATCHED" && (
          <Action path={`allocations/${a.id}/receive`}>
            Xác nhận đã nhận hàng
          </Action>
        )}
        {!readOnly && !buyer && a.status === "ALLOCATED" && (
          <Action path={`allocations/${a.id}/start`}>Bắt đầu sản xuất</Action>
        )}
        {!readOnly && !buyer && a.status === "IN_PRODUCTION" && (
          <>
            <Link className="button secondary" href="/nghe-nhan/lo-san-xuat">
              Ghi lô sản xuất
            </Link>
            <Action path={`allocations/${a.id}/dispatch`}>
              Đánh dấu đã gửi hàng
            </Action>
          </>
        )}
      </div>
      <div className="batch-links">
        {a.batches?.map((b: any) =>
          b.published ? (
            <Link key={b.id} href={`/truy-xuat/${b.publicCode}`}>
              Xem lô {b.quantity} sản phẩm
            </Link>
          ) : (
            <span key={b.id}>Lô {b.quantity} sản phẩm — chưa công bố</span>
          ),
        )}
      </div>
    </article>
  );
}
function WorkshopEditor({ d }: { d: any }) {
  const w = d.workshop;
  const [coords, setCoords] = useState({
    latitude: w?.latitude || 20.976,
    longitude: w?.longitude || 105.914,
  });
  const [cats, setCats] = useState<string[]>(
    w?.specialties.map((s: any) => s.categoryId) || [],
  );
  const [hours, setHours] = useState<any[]>(
    w?.openingHours ||
      Array.from({ length: 7 }, (_, weekday) => ({
        weekday,
        openMinute: 480,
        closeMinute: 1020,
      })),
  );
  const fields = [
    text("name", "Tên xưởng"),
    text("artisan", "Tên nghệ nhân"),
    area("story", "Câu chuyện gia đình / xưởng"),
    text("address", "Địa chỉ"),
    text("phone", "Số điện thoại"),
    num("capacity", "Công suất tham khảo / tháng"),
    { name: "visitAvailable", label: "Đón khách tham quan", type: "checkbox" },
    {
      name: "experienceAvailable",
      label: "Có trải nghiệm làm gốm",
      type: "checkbox",
    },
    {
      name: "manuallyClosed",
      label: "Tạm đóng cửa đón khách",
      type: "checkbox",
    },
    uploadField,
    {
      name: "documentIds",
      label: "Tài liệu xác minh riêng tư (ảnh)",
      type: "upload",
      wide: true,
    },
  ];
  return (
    <>
      <PageTitle
        title={w ? "Hồ sơ xưởng của bạn" : "Đăng ký xưởng nghệ nhân"}
        description="Kể câu chuyện của xưởng và cung cấp thông tin để quản trị viên xét duyệt."
      />
      {w && (
        <p>
          <Badge status={w.status} /> {w.application?.notes}
        </p>
      )}
      <section className="panel">
        <DataForm
          endpoint="workshop"
          fields={fields}
          initial={{
            ...w,
            capacity: w?.capacity || 1000,
            mediaIds: media(w?.media),
            documentIds:
              w?.application?.documents.map((x: any) => x.assetId) || [],
          }}
          transform={(v) => ({
            ...v,
            ...coords,
            categoryIds: cats,
            openingHours: hours.map(({ weekday, openMinute, closeMinute }) => ({
              weekday,
              openMinute,
              closeMinute,
            })),
          })}
          label={
            w?.status === "REJECTED"
              ? "Bổ sung & gửi duyệt lại"
              : "Lưu hồ sơ xưởng"
          }
        >
          <fieldset>
            <legend>Chuyên môn sản phẩm *</legend>
            <div className="check-grid">
              {d.categories
                .filter((c: any) => c.active)
                .map((c: any) => (
                  <label key={c.id}>
                    <input
                      type="checkbox"
                      checked={cats.includes(c.id)}
                      onChange={(e) =>
                        setCats(
                          e.target.checked
                            ? [...cats, c.id]
                            : cats.filter((id) => id !== c.id),
                        )
                      }
                    />
                    {c.name}
                  </label>
                ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Vị trí xưởng</legend>
            <div className="form-grid">
              <label>
                Vĩ độ
                <input
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  value={coords.latitude}
                  onChange={(e) =>
                    setCoords({ ...coords, latitude: Number(e.target.value) })
                  }
                />
              </label>
              <label>
                Kinh độ
                <input
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  value={coords.longitude}
                  onChange={(e) =>
                    setCoords({ ...coords, longitude: Number(e.target.value) })
                  }
                />
              </label>
            </div>
            <VillageMap
              workshops={[]}
              picker={coords}
              onPick={(latitude, longitude) =>
                setCoords({ latitude, longitude })
              }
            />
          </fieldset>
          <fieldset>
            <legend>Giờ mở cửa (giờ Việt Nam)</legend>
            {Array.from({ length: 7 }, (_, day) => {
              const h = hours.find((h) => h.weekday === day);
              return (
                <div className="hours-row" key={day}>
                  <label>
                    <input
                      type="checkbox"
                      checked={!!h}
                      onChange={(e) =>
                        setHours(
                          e.target.checked
                            ? [
                                ...hours,
                                {
                                  weekday: day,
                                  openMinute: 480,
                                  closeMinute: 1020,
                                },
                              ]
                            : hours.filter((h) => h.weekday !== day),
                        )
                      }
                    />
                    {
                      [
                        "Chủ nhật",
                        "Thứ hai",
                        "Thứ ba",
                        "Thứ tư",
                        "Thứ năm",
                        "Thứ sáu",
                        "Thứ bảy",
                      ][day]
                    }
                  </label>
                  {h &&
                    (["openMinute", "closeMinute"] as const).map((key, i) => (
                      <label key={key}>
                        {i ? "Đóng" : "Mở"}
                        <input
                          type="time"
                          value={`${String(Math.floor(h[key] / 60)).padStart(2, "0")}:${String(h[key] % 60).padStart(2, "0")}`}
                          onChange={(e) => {
                            const [hour, min] = e.target.value
                              .split(":")
                              .map(Number);
                            setHours(
                              hours.map((x) =>
                                x.weekday === day
                                  ? { ...x, [key]: hour * 60 + min }
                                  : x,
                              ),
                            );
                          }}
                        />
                      </label>
                    ))}
                </div>
              );
            })}
          </fieldset>
        </DataForm>
      </section>
      {w?.status === "APPROVED" && <CertificateEditor workshop={w} />}
    </>
  );
}
function CertificateEditor({ workshop }: { workshop: any }) {
  const [editing, setEditing] = useState<any>(null);
  return (
    <section className="panel">
      <h2>Chứng nhận công khai</h2>
      <p>
        Chỉ công khai tài liệu bạn được phép chia sẻ. Kiểm tra tên đơn vị cấp và
        ngày cấp.
      </p>
      {workshop.certificates.map((certificate: any) => (
        <div className="simple-row" key={certificate.id}>
          <a href={`/api/v1/media/${certificate.assetId}`}>
            {certificate.title} · {certificate.issuer} ·{" "}
            {date(certificate.issuedAt)}
          </a>
          <button className="secondary" onClick={() => setEditing(certificate)}>
            Chỉnh sửa
          </button>
        </div>
      ))}
      <details key={editing?.id || "new"} open={!!editing}>
        <summary>
          {editing ? "Sửa thông tin chứng nhận" : "Thêm chứng nhận"}
        </summary>
        <DataForm
          endpoint={`certificates${editing ? "/" + editing.id : ""}`}
          initial={
            editing
              ? {
                  ...editing,
                  issuedAt: inputDate(editing.issuedAt),
                  mediaIds: [editing.assetId],
                }
              : { mediaIds: [] }
          }
          fields={[
            text("title", "Tên chứng nhận"),
            text("issuer", "Đơn vị cấp"),
            { ...text("issuedAt", "Ngày cấp"), type: "date" },
            { ...uploadField, label: "Ảnh chứng nhận công khai (một ảnh)" },
          ]}
          onDone={() => setEditing(null)}
          label="Lưu chứng nhận"
        />
      </details>
    </section>
  );
}
function Products({ d }: { d: any }) {
  const [edit, setEdit] = useState<any>(undefined);
  const fields = [
    text("name", "Tên sản phẩm"),
    select(
      "categoryId",
      "Danh mục",
      d.categories.filter((c: any) => c.active),
    ),
    area("description", "Mô tả & câu chuyện"),
    text("materials", "Chất liệu"),
    text("dimensions", "Kích thước"),
    text("glaze", "Men gốm"),
    text("care", "Hướng dẫn chăm sóc"),
    num("leadDays", "Thời gian sản xuất (ngày)"),
    { name: "referencePrice", label: "Giá tham khảo (VND)", type: "number" },
    uploadField,
    { name: "published", label: "Công bố sản phẩm", type: "checkbox" },
    {
      name: "archived",
      label: "Lưu trữ, ẩn khỏi bộ sưu tập",
      type: "checkbox",
    },
  ];
  return (
    <>
      <PageTitle title="Sản phẩm của xưởng">
        <button onClick={() => setEdit(null)}>Thêm sản phẩm</button>
      </PageTitle>
      {edit !== undefined && (
        <section className="panel">
          <h2>{edit ? "Sửa sản phẩm" : "Tác phẩm mới"}</h2>
          <DataForm
            key={edit?.id || "new"}
            endpoint={`products${edit ? "/" + edit.id : ""}`}
            fields={fields}
            initial={
              edit
                ? { ...edit, mediaIds: media(edit.media) }
                : {
                    leadDays: 20,
                    mediaIds: [],
                    published: false,
                    archived: false,
                  }
            }
            onDone={() => setEdit(undefined)}
            label="Lưu sản phẩm"
          />
          <button className="text-button" onClick={() => setEdit(undefined)}>
            Đóng biểu mẫu
          </button>
        </section>
      )}
      <div className="managed-list">
        {d.products.map((p: any) => (
          <article key={p.id}>
            {p.media[0] && (
              <img
                src={`/api/v1/media/${p.media[0].assetId}?thumb`}
                alt={p.name}
              />
            )}
            <div>
              <h3>{p.name}</h3>
              <p>
                {p.published && !p.archived ? "Đã công bố" : "Chưa công bố"} ·{" "}
                {p.referencePrice ? money(p.referencePrice) : "Chưa có giá"}
              </p>
            </div>
            <button className="secondary" onClick={() => setEdit(p)}>
              Chỉnh sửa
            </button>
          </article>
        ))}
      </div>
    </>
  );
}
function Batches({ d, id }: { d: any; id?: string }) {
  const [edit, setEdit] = useState<any>(undefined);
  const b = d.batches.find((b: any) => b.id === id);
  const fields = [
    select("productId", "Sản phẩm", d.products),
    {
      ...select(
        "allocationId",
        "Gắn với phân bổ (nếu có)",
        d.allocations
          .filter((a: any) => a.status === "IN_PRODUCTION")
          .map((a: any) => ({
            ...a,
            name: `${a.quote.title} (${a.quantity})`,
          })),
      ),
      required: false,
    },
    text("internalCode", "Mã lô nội bộ"),
    num("quantity", "Số lượng"),
    { ...text("startedAt", "Ngày bắt đầu"), type: "date" },
    { name: "completedAt", label: "Ngày hoàn thành (nếu có)", type: "date" },
    { name: "published", label: "Công bố nhật ký truy xuất", type: "checkbox" },
  ];
  if (id && !b) return <Empty>Không tìm thấy lô thuộc xưởng.</Empty>;
  return (
    <>
      <PageTitle
        title={b ? `Lô ${b.internalCode}` : "Nhật ký lô sản xuất"}
        description="Mỗi lô một mã QR. Ghi lại các mốc theo đúng thời gian thực tế."
      >
        <button onClick={() => setEdit(b || null)}>
          {b ? "Cập nhật lô" : "Tạo lô mới"}
        </button>
      </PageTitle>
      {edit !== undefined && (
        <section className="panel">
          <DataForm
            key={edit?.id || "new"}
            endpoint={`batches${edit ? "/" + edit.id : ""}`}
            fields={fields}
            initial={
              edit
                ? {
                    ...edit,
                    startedAt: inputDate(edit.startedAt),
                    completedAt: edit.completedAt
                      ? inputDate(edit.completedAt)
                      : "",
                  }
                : {
                    startedAt: inputDate(new Date()),
                    quantity: 100,
                    published: false,
                  }
            }
            transform={(v) => ({
              ...v,
              allocationId: v.allocationId || null,
              completedAt: v.completedAt || null,
            })}
            onDone={() => setEdit(undefined)}
            label="Lưu lô"
          />
        </section>
      )}
      {b ? (
        <>
          <section className="panel batch-label">
            <div>
              <h2>{b.product.name}</h2>
              <p>
                {b.quantity} sản phẩm · Bắt đầu {date(b.startedAt)}
              </p>
              <p>
                {b.published
                  ? "Đã công bố"
                  : "Bản nháp — liên kết công khai chưa mở"}
              </p>
              <code>{b.publicCode}</code>
              <div className="button-row">
                <a
                  className="button secondary"
                  href={`/api/v1/qr/${b.id}?download`}
                >
                  Tải mã QR
                </a>
                <button className="secondary" onClick={() => window.print()}>
                  <Printer size={16} />
                  In nhãn lô
                </button>
                {b.published && (
                  <Link href={`/truy-xuat/${b.publicCode}`} className="button">
                    Mở trang truy xuất
                  </Link>
                )}
              </div>
            </div>
            <img src={`/api/v1/qr/${b.id}`} alt="Mã QR truy xuất lô" />
          </section>
          <section className="panel">
            <h2>Ghi mốc sản xuất</h2>
            <MilestoneForm batch={b} />
          </section>
          <section className="panel">
            <h2>Các mốc đã ghi</h2>
            {b.milestones.map((m: any) => (
              <details key={m.id}>
                <summary>
                  {m.position}. {m.title} · {date(m.occurredAt)}
                </summary>
                <p>{m.description}</p>
                <MilestoneForm batch={b} existing={m} />
              </details>
            ))}
            {!b.milestones.length && (
              <Empty>
                Chưa ghi mốc nào. Bắt đầu với bước chọn và xử lý đất.
              </Empty>
            )}
          </section>
        </>
      ) : (
        <div className="request-list">
          {d.batches.map((b: any) => (
            <Link
              key={b.id}
              className="request-row"
              href={`/nghe-nhan/lo-san-xuat/${b.id}`}
            >
              <div>
                <h3>
                  {b.internalCode} — {b.product.name}
                </h3>
                <p>
                  {b.quantity} sản phẩm · {b.milestones.length} mốc
                </p>
              </div>
              <span>{b.published ? "Đã công bố" : "Bản nháp"}</span>
            </Link>
          ))}
          {!d.batches.length && (
            <Empty>Tạo lô đầu tiên để bắt đầu nhật ký.</Empty>
          )}
        </div>
      )}
    </>
  );
}
function MilestoneForm({
  batch: b,
  existing: m,
}: {
  batch: any;
  existing?: any;
}) {
  return (
    <DataForm
      key={m?.updatedAt || b.milestones.length}
      endpoint={`batches/${b.id}/milestones`}
      initial={
        m
          ? {
              ...m,
              occurredAt: vietnamInputDateTime(m.occurredAt),
              mediaIds: media(m.media),
            }
          : {
              title: "Chọn và xử lý đất",
              position: b.milestones.length + 1,
              occurredAt: vietnamInputDateTime(new Date()),
              mediaIds: [],
            }
      }
      fields={[
        text("title", "Tên công đoạn"),
        num("position", "Thứ tự công đoạn"),
        {
          ...text("occurredAt", "Ngày và giờ thực hiện (giờ Việt Nam)"),
          type: "datetime-local",
        },
        area("description", "Mô tả quá trình"),
        uploadField,
      ]}
      transform={(v) => ({
        ...v,
        occurredAt: v.occurredAt + "+07:00",
        id: m?.id,
      })}
      label={m ? "Lưu hiệu chỉnh" : "Thêm mốc sản xuất"}
    />
  );
}
function Admin({ d, path }: { d: any; path: string[] }) {
  const s = path[1];
  const [edit, setEdit] = useState<any>(undefined);
  if (s === "yeu-cau-bao-gia" && path[2])
    return <QuoteDetail id={path[2]} d={d} />;
  if (s === "yeu-cau-bao-gia")
    return (
      <>
        <PageTitle
          title="Điều phối yêu cầu"
          description="Mời thêm xưởng, đề xuất phương án; người mua xác nhận cam kết cuối cùng."
        />
        <RequestList requests={d.requests} admin />
      </>
    );
  if (s === "nghe-nhan")
    return (
      <>
        <PageTitle
          title="Hồ sơ nghệ nhân"
          description="Kiểm tra thông tin và tài liệu trước khi quyết định."
        />
        {d.workshops.map((w: any) => (
          <section className="panel" key={w.id}>
            <Badge status={w.status} />
            <h2>{w.name}</h2>
            <p>
              {w.owner.name} · {w.owner.email} · {w.phone}
            </p>
            <p>
              {w.address} ({w.latitude}, {w.longitude})
            </p>
            <p>{w.story}</p>
            <p>
              Chuyên môn:{" "}
              {w.specialties.map((s: any) => s.category.name).join(", ")}
            </p>
            <p>Công suất: {w.capacity} sản phẩm/tháng</p>
            <div className="evidence-grid">
              {w.application?.documents.map((x: any) => (
                <a
                  key={x.assetId}
                  target="_blank"
                  href={`/api/v1/media/${x.assetId}`}
                >
                  <img
                    src={`/api/v1/media/${x.assetId}?thumb`}
                    alt="Tài liệu xác minh riêng tư"
                  />
                </a>
              ))}
            </div>
            {w.application?.notes && <p>Ghi chú: {w.application.notes}</p>}
            {w.status !== "REJECTED" && (
              <DataForm
                endpoint={`applications/${w.id}`}
                fields={[
                  {
                    name: "status",
                    label: "Quyết định",
                    type: "select",
                    required: true,
                    options:
                      w.status === "PENDING"
                        ? [
                            { value: "APPROVED", label: "Duyệt hồ sơ" },
                            {
                              value: "REJECTED",
                              label: "Yêu cầu bổ sung / từ chối",
                            },
                          ]
                        : w.status === "APPROVED"
                          ? [
                              {
                                value: "SUSPENDED",
                                label: "Tạm ngừng tài khoản",
                              },
                            ]
                          : [
                              {
                                value: "APPROVED",
                                label: "Khôi phục hoạt động",
                              },
                            ],
                  },
                  area("notes", "Lý do / ghi chú cho nghệ nhân"),
                ]}
                label="Lưu quyết định"
              />
            )}
          </section>
        ))}
      </>
    );
  if (s === "danh-muc")
    return (
      <>
        <PageTitle title="Danh mục sản phẩm" />
        <section className="panel">
          <h2>{edit ? "Sửa danh mục" : "Thêm danh mục"}</h2>
          <DataForm
            key={edit?.id || "new"}
            endpoint={`categories${edit ? "/" + edit.id : ""}`}
            initial={edit || { active: true }}
            fields={[
              text("name", "Tên danh mục"),
              { name: "active", label: "Đang sử dụng", type: "checkbox" },
            ]}
            onDone={() => setEdit(undefined)}
          />
        </section>
        {d.categories.map((c: any) => (
          <div className="simple-row" key={c.id}>
            <span>
              {c.name} · {c.active ? "Đang sử dụng" : "Đã ẩn"}
            </span>
            <button className="secondary" onClick={() => setEdit(c)}>
              Sửa
            </button>
          </div>
        ))}
      </>
    );
  if (s === "tin-tuc")
    return (
      <>
        <PageTitle title="Tin cộng đồng">
          <button onClick={() => setEdit(null)}>Viết tin mới</button>
        </PageTitle>
        {edit !== undefined && (
          <section className="panel">
            <DataForm
              key={edit?.id || "new"}
              endpoint={`news${edit ? "/" + edit.id : ""}`}
              initial={
                edit
                  ? { ...edit, mediaIds: edit.coverId ? [edit.coverId] : [] }
                  : {
                      category: "Hoạt động làng nghề",
                      published: false,
                      archived: false,
                      pinned: false,
                      mediaIds: [],
                    }
              }
              fields={[
                text("title", "Tiêu đề"),
                text("slug", "Đường dẫn không dấu"),
                {
                  name: "category",
                  label: "Chuyên mục",
                  type: "select",
                  required: true,
                  options: [
                    "Giá nguyên vật liệu",
                    "Lịch cúp điện",
                    "Chính sách hỗ trợ",
                    "Hoạt động làng nghề",
                  ].map((c) => ({ value: c, label: c })),
                },
                area("excerpt", "Tóm tắt"),
                area("body", "Nội dung (## tiêu đề, **chữ đậm**, - danh sách)"),
                uploadField,
                { name: "published", label: "Công bố", type: "checkbox" },
                { name: "pinned", label: "Ghim tin", type: "checkbox" },
                { name: "archived", label: "Lưu trữ", type: "checkbox" },
              ]}
              transform={(v) => ({ ...v, coverId: v.mediaIds[0] || null })}
              onDone={() => setEdit(undefined)}
            />
          </section>
        )}
        {d.news.map((n: any) => (
          <div className="simple-row" key={n.id}>
            <span>
              {n.title} ·{" "}
              {n.archived ? "Lưu trữ" : n.published ? "Đã công bố" : "Nháp"}
            </span>
            <button className="secondary" onClick={() => setEdit(n)}>
              Sửa tin
            </button>
          </div>
        ))}
      </>
    );
  if (s === "nhat-ky")
    return (
      <>
        <PageTitle
          title="Nhật ký hệ thống"
          description="100 hoạt động mới nhất. Các quyết định và hiệu chỉnh được lưu để đối chiếu."
        />
        {d.audits.map((a: any) => (
          <details className="audit-row" key={a.id}>
            <summary>
              {date(a.createdAt)} · {a.actor.name} · {a.action}
            </summary>
            <p>
              {a.entity} / {a.entityId}
            </p>
            <pre>{JSON.stringify(a.details, null, 2)}</pre>
          </details>
        ))}
      </>
    );
  return (
    <>
      <PageTitle
        title="Nhịp hoạt động làng nghề"
        description="Ưu tiên hồ sơ cần duyệt và yêu cầu cần kết nối thêm."
      />
      <div className="stat-grid">
        <div>
          <Users />
          <strong>{d.stats.users}</strong>
          <span>Tài khoản</span>
        </div>
        <div>
          <Package />
          <strong>{d.stats.products}</strong>
          <span>Sản phẩm</span>
        </div>
        <div>
          <FileText />
          <strong>{d.stats.requests}</strong>
          <span>Yêu cầu báo giá</span>
        </div>
      </div>
      <section className="panel">
        <h2>
          {d.workshops.filter((w: any) => w.status === "PENDING").length} hồ sơ
          chờ duyệt
        </h2>
        <Link className="button" href="/quan-tri/nghe-nhan">
          Xem hồ sơ nghệ nhân
        </Link>
      </section>
      <section className="panel">
        <h2>Yêu cầu cần điều phối</h2>
        <RequestList
          requests={d.requests.filter(
            (q: any) =>
              ["SENT", "BIDDING"].includes(q.status) && q._count.bids === 0,
          )}
          admin
        />
      </section>
    </>
  );
}

"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { date, money } from "@/lib/format";
import { api, Confirm, useAction } from "./forms";
import { Badge, Empty } from "./ui";
import {
  allocationFingerprint,
  makeAllocationReview,
  type AllocationReview,
} from "@/lib/quotation-review";

export function BidComparison({
  q,
  admin = false,
}: {
  q: any;
  admin?: boolean;
}) {
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [intentKey, setIntentKey] = useState(() => crypto.randomUUID());
  const [review, setReview] = useState<AllocationReview | null>(null);
  const lastIntent = useRef<AllocationReview | null>(null);
  const [notice, setNotice] = useState("");
  const [authRequired, setAuthRequired] = useState(false);
  const [clock, setClock] = useState(() => Date.now());
  const cache = useQueryClient();
  const formId = useId();
  const action = useAction();
  useEffect(() => {
    const remaining = new Date(q.biddingDeadline).getTime() - Date.now();
    if (remaining <= 0) {
      if (clock < new Date(q.biddingDeadline).getTime()) setClock(Date.now());
      return;
    }
    const timer = setTimeout(
      () => setClock(Date.now()),
      Math.min(remaining + 1, 2147483647),
    );
    return () => clearTimeout(timer);
  }, [q.biddingDeadline, clock]);
  const deadlineOpen = new Date(q.biddingDeadline).getTime() > clock;
  const reviewChanged =
    !!review &&
    review.signature !== allocationFingerprint(q, review.quantities);
  const missingSelections = Object.keys(selected).filter(
    (id) => selected[id] > 0 && !q.bids.some((b: any) => b.id === id),
  );
  const total = Object.values(selected).reduce((a, b) => a + b, 0);
  const price = q.bids.reduce(
    (sum: number, b: any) => sum + (selected[b.id] || 0) * b.unitPrice,
    0,
  );
  function rowError(b: any) {
    const quantity = selected[b.id] || 0;
    if (!Number.isInteger(quantity) || quantity < 0)
      return "Nhập số nguyên từ 0 trở lên.";
    if (quantity > b.quantity)
      return `Xưởng chỉ chào tối đa ${b.quantity.toLocaleString("vi-VN")} ${q.unit}.`;
    if (quantity > 0 && b.workshop.status !== "APPROVED")
      return "Xưởng không còn đủ điều kiện nhận phân bổ mới.";
    if (quantity > 0 && new Date(b.completionDate) > new Date(q.deliveryDate))
      return "Ngày hoàn thành vượt quá ngày cần giao.";
    return "";
  }
  const selections = q.bids
    .filter((b: any) => (selected[b.id] || 0) > 0)
    .map((b: any) => ({
      bidId: b.id,
      quantity: selected[b.id],
      version: b.version,
    }));
  const valid =
    deadlineOpen &&
    total === q.quantity &&
    selections.length > 0 &&
    missingSelections.length === 0 &&
    q.bids.every((b: any) => !rowError(b));
  const remaining = q.quantity - total;
  const hint = !deadlineOpen
    ? "Đã hết hạn nhận báo giá. Yêu cầu không thể chốt phân bổ."
    : remaining > 0
      ? `Cần chọn thêm ${remaining.toLocaleString("vi-VN")} ${q.unit}.`
      : remaining < 0
        ? `Đang vượt ${Math.abs(remaining).toLocaleString("vi-VN")} ${q.unit}. Giảm số lượng đã chọn.`
        : valid
          ? "Đã chọn đủ số lượng. Kiểm tra cam kết trước khi xác nhận."
          : "Sửa số lượng hoặc điều kiện của xưởng được đánh dấu trước khi tiếp tục.";
  return (
    <section
      className="panel comparison-panel"
      aria-labelledby={`${formId}-title`}
    >
      <div className="section-heading">
        <h2 id={`${formId}-title`}>So sánh báo giá</h2>
        <span>Giá cố định trên mỗi đơn vị trong số lượng chào.</span>
      </div>
      {action.isPending && (
        <p role="status" className="notice">
          Đang xác nhận với máy chủ. Vui lòng chờ kết quả.
        </p>
      )}
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {missingSelections.length > 0 && (
        <div className="notice" role="alert">
          <p>
            Một báo giá đã chọn không còn trong danh sách. Kiểm tra lại số lượng
            trước khi tiếp tục.
          </p>
          <button
            className="secondary"
            onClick={() =>
              setSelected(
                Object.fromEntries(
                  Object.entries(selected).filter(
                    ([id]) => !missingSelections.includes(id),
                  ),
                ),
              )
            }
          >
            Bỏ lựa chọn không còn khả dụng
          </button>
        </div>
      )}
      {q.proposal && (
        <div className="notice">
          <p>
            Quản trị viên đã đề xuất một phương án. Người mua quyết định cam kết
            cuối cùng.
          </p>
          <button
            className="secondary"
            onClick={() => {
              setSelected(
                Object.fromEntries(
                  q.proposal.map((s: any) => [s.bidId, s.quantity]),
                ),
              );
              setIntentKey(crypto.randomUUID());
            }}
          >
            Xem phương án đề xuất
          </button>
        </div>
      )}
      {q.bids.length ? (
        <>
          <div
            className="allocation-dock"
            aria-live="polite"
            aria-atomic="true"
          >
            <div className="allocation-summary">
              <p>
                Đã chọn ({q.unit})
                <strong>
                  {total.toLocaleString("vi-VN")} /{" "}
                  {q.quantity.toLocaleString("vi-VN")}
                </strong>
              </p>
              <p>
                Tổng giá trị<strong>{money(price)}</strong>
              </p>
            </div>
            <p
              id={`${formId}-hint`}
              className={remaining < 0 ? "error-text" : "field-hint"}
            >
              {hint}
            </p>
          </div>
          <table
            className="comparison-table"
            aria-label="Báo giá của các xưởng"
          >
            <thead>
              <tr>
                <th scope="col">Xưởng & điều kiện</th>
                <th scope="col">Số lượng chào</th>
                <th scope="col">Đơn giá</th>
                <th scope="col">Ước tính</th>
                <th scope="col">Hoàn thành</th>
                <th scope="col">Chọn phân bổ</th>
              </tr>
            </thead>
            <tbody>
              {q.bids.map((b: any) => {
                const error = rowError(b);
                return (
                  <tr key={b.id}>
                    <th scope="row">
                      <strong>{b.workshop.name}</strong>
                      <p>{b.notes || "Không có điều kiện bổ sung."}</p>
                      {b.workshop.status !== "APPROVED" && (
                        <Badge status={b.workshop.status} />
                      )}
                    </th>
                    <td data-label="Số lượng chào">
                      {b.quantity.toLocaleString("vi-VN")} {q.unit}
                    </td>
                    <td data-label="Đơn giá">{money(b.unitPrice)}</td>
                    <td data-label="Ước tính">
                      {money(b.quantity * b.unitPrice)}
                    </td>
                    <td data-label="Hoàn thành">{date(b.completionDate)}</td>
                    <td className="allocation-input">
                      <label htmlFor={`${formId}-${b.id}`}>
                        Phân bổ cho {b.workshop.name}
                      </label>
                      <input
                        id={`${formId}-${b.id}`}
                        type="number"
                        min={0}
                        max={b.quantity}
                        step={1}
                        value={selected[b.id] || 0}
                        disabled={
                          action.isPending ||
                          !deadlineOpen ||
                          b.workshop.status !== "APPROVED"
                        }
                        aria-invalid={!!error}
                        aria-describedby={
                          error ? `${formId}-${b.id}-error` : `${formId}-hint`
                        }
                        onChange={(e) => {
                          setSelected({
                            ...selected,
                            [b.id]: Number.isFinite(e.target.valueAsNumber)
                              ? e.target.valueAsNumber
                              : 0,
                          });
                          setIntentKey(crypto.randomUUID());
                        }}
                      />
                      {error && (
                        <p
                          id={`${formId}-${b.id}-error`}
                          className="error-text"
                          role="alert"
                        >
                          {error}
                        </p>
                      )}
                      {selected[b.id] > 0 &&
                        b.workshop.status !== "APPROVED" && (
                          <button
                            type="button"
                            className="text-button"
                            disabled={action.isPending}
                            aria-label={`Bỏ phân bổ cho ${b.workshop.name}`}
                            onClick={() => {
                              setSelected({ ...selected, [b.id]: 0 });
                              setIntentKey(crypto.randomUUID());
                            }}
                          >
                            Bỏ lựa chọn
                          </button>
                        )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="comparison-actions">
            {admin ? (
              <>
                <button
                  disabled={!valid || action.isPending}
                  onClick={() =>
                    action.mutate({
                      path: `quotes/${q.id}/proposal`,
                      body: { selections },
                    })
                  }
                >
                  {action.isPending ? "Đang gửi…" : "Gửi đề xuất cho người mua"}
                </button>
                {action.isError && (
                  <p role="alert" className="error-text">
                    {action.error.message}
                  </p>
                )}
                {action.isSuccess && (
                  <p role="status">
                    Đã gửi đề xuất. Người mua quyết định cuối cùng.
                  </p>
                )}
              </>
            ) : (
              <Confirm
                disabled={!valid}
                trigger="Xem & chốt phân bổ"
                title="Xác nhận cam kết đặt hàng"
                pending={action.isPending}
                onOpen={() => {
                  let snapshot = makeAllocationReview(q, selected, intentKey);
                  if (
                    lastIntent.current &&
                    lastIntent.current.signature !== snapshot.signature
                  ) {
                    const key = crypto.randomUUID();
                    setIntentKey(key);
                    snapshot = makeAllocationReview(q, selected, key);
                  }
                  lastIntent.current = snapshot;
                  setReview(snapshot);
                  setNotice("");
                  setAuthRequired(false);
                }}
                onClose={() => setReview(null)}
                confirmDisabled={
                  authRequired || !review || reviewChanged || !deadlineOpen
                }
                onConfirm={async () => {
                  if (!review || reviewChanged || !deadlineOpen)
                    throw new Error(
                      "Điều kiện đã thay đổi. Quay lại so sánh và xem lại cam kết.",
                    );
                  try {
                    const accepted = await action.mutateAsync({
                      path: `quotes/${q.id}/accept`,
                      body: review.payload,
                    });
                    cache.setQueryData(["quote", q.id], (previous: any) =>
                      previous && previous.version > accepted.version
                        ? previous
                        : { ...(previous || q), ...accepted },
                    );
                    return accepted;
                  } catch (error: any) {
                    if (error.status === 401) {
                      setAuthRequired(true);
                      throw new Error(
                        "Phiên đăng nhập đã hết hạn. Đăng nhập lại trước khi xác nhận.",
                      );
                    }
                    if (
                      error.status === 409 ||
                      !error.status ||
                      error.status >= 500
                    ) {
                      let latest;
                      try {
                        latest = await api(`quotes/${q.id}`);
                      } catch {
                        throw new Error(
                          "Chưa xác định được kết quả do kết nối bị gián đoạn. Giữ nguyên lựa chọn và thử xác nhận lại; cùng lần xác nhận sẽ không tạo phân bổ trùng.",
                        );
                      }
                      cache.setQueryData(["quote", q.id], latest);
                      if (
                        ["ACCEPTED", "IN_PRODUCTION", "DELIVERED"].includes(
                          latest.status,
                        )
                      ) {
                        void cache.invalidateQueries({
                          queryKey: ["workspace"],
                        });
                        void cache.invalidateQueries({
                          queryKey: ["workspace-list"],
                        });
                        return latest;
                      }
                      const changed =
                        review.signature !==
                        allocationFingerprint(latest, review.quantities);
                      if (changed || error.status === 409) {
                        setNotice(
                          "Đã tải lại báo giá mới nhất và giữ số lượng đã chọn. Kiểm tra giá, thời hạn và điều kiện rồi mở lại phần xác nhận.",
                        );
                        throw new Error(
                          changed
                            ? "Báo giá đã thay đổi. Quay lại so sánh để xem điều kiện mới và xác nhận lại."
                            : error.message,
                        );
                      }
                      throw new Error(
                        "Chưa hoàn tất xác nhận. Lựa chọn và điều kiện đang xem được giữ nguyên; bạn có thể thử lại.",
                      );
                    }
                    throw error;
                  }
                }}
              >
                {reviewChanged && (
                  <p className="notice" role="alert">
                    Thông tin mới khác với cam kết đang xem. Quay lại so sánh và
                    mở xác nhận mới; giá hoặc điều kiện mới chưa được chấp nhận.
                  </p>
                )}
                {!deadlineOpen && (
                  <p className="notice" role="alert">
                    Đã hết hạn nhận báo giá. Không thể xác nhận cam kết này.
                  </p>
                )}
                {authRequired && (
                  <Link
                    className="button"
                    href={`/dang-nhap?next=${encodeURIComponent(`/tai-khoan/yeu-cau-bao-gia/${q.id}`)}`}
                  >
                    Đăng nhập lại
                  </Link>
                )}
                <p>
                  Bạn xác nhận đặt{" "}
                  {(review?.total || 0).toLocaleString("vi-VN")} {review?.unit},
                  tổng {money(review?.price || 0)}.
                </p>
                <ul>
                  {review?.terms.map((b: any) => (
                    <li key={b.bidId}>
                      {b.workshopName}: {b.quantity.toLocaleString("vi-VN")}{" "}
                      {review.unit}, {money(b.unitPrice)}/đơn vị, xong trước{" "}
                      {date(b.completionDate)}. {b.notes}
                    </li>
                  ))}
                </ul>
                <p>
                  Giá và điều kiện được lưu cố định. Không thể tự hủy sau khi
                  xác nhận.
                </p>
              </Confirm>
            )}
            <p className="field-hint">{hint}</p>
          </div>
        </>
      ) : (
        <Empty>
          Chưa có báo giá. Các xưởng được mời sẽ gửi phương án tại đây.
        </Empty>
      )}
    </section>
  );
}

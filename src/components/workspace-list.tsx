"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useId, useRef } from "react";
import { api } from "./forms";

export type ListOption = { value: string; label: string };
export function WorkspaceList({
  resource,
  statuses = [],
  defaultStatus = "all",
  deadlineSort = false,
  id,
  children,
}: {
  resource: string;
  statuses?: ListOption[];
  defaultStatus?: string;
  deadlineSort?: boolean;
  id?: string;
  children: (items: any[]) => React.ReactNode;
}) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const controlId = useId();
  const countRef = useRef<HTMLParagraphElement>(null);
  const search = params.get("search") || "";
  const status = params.get("status") || defaultStatus;
  const sort =
    params.get("sort") || (resource === "invitations" ? "deadline" : "newest");
  const query = new URLSearchParams({
    resource,
    page: params.get("page") || "1",
    search,
    status,
    sort,
  });
  if (id) {
    query.set("id", id);
    query.delete("search");
    query.set("status", "all");
    query.set("page", "1");
  }
  const result = useQuery({
    queryKey: ["workspace-list", resource, query.toString()],
    queryFn: () => api(`workspace-list?${query}`),
    placeholderData: (previous, previousQuery) =>
      !id && previousQuery?.queryKey[1] === resource ? previous : undefined,
  });
  function href(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(patch))
      value ? next.set(key, value) : next.delete(key);
    return pathname + (next.size ? "?" + next.toString() : "");
  }
  const reset = href({
    search: null,
    status: defaultStatus === "all" ? "all" : defaultStatus,
    sort: null,
    page: null,
    invitation: null,
  });
  const filtered = !!search || status !== defaultStatus;
  return (
    <div className="workspace-list-view" aria-busy={result.isFetching}>
      {!id && (
        <form
          className="list-toolbar"
          key={`${resource}-${search}-${status}-${sort}`}
          role="search"
          aria-label="Lọc danh sách"
          onSubmit={(event) => {
            event.preventDefault();
            const values = new FormData(event.currentTarget);
            router.push(
              href({
                search: String(values.get("search") || "").trim(),
                status: String(values.get("status") || defaultStatus),
                sort: String(values.get("sort") || sort),
                page: null,
                invitation: null,
              }),
              { scroll: false },
            );
          }}
        >
          <label htmlFor={`${controlId}-search`}>
            Tìm kiếm
            <input
              id={`${controlId}-search`}
              name="search"
              type="search"
              defaultValue={search}
              maxLength={200}
              placeholder="Nhập từ khóa…"
            />
          </label>
          {statuses.length > 0 && (
            <label htmlFor={`${controlId}-status`}>
              Trạng thái
              <select
                id={`${controlId}-status`}
                name="status"
                defaultValue={status}
              >
                {statuses.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label htmlFor={`${controlId}-sort`}>
            Sắp xếp
            <select id={`${controlId}-sort`} name="sort" defaultValue={sort}>
              {deadlineSort && <option value="deadline">Hạn gần nhất</option>}
              <option value="newest">Mới nhất</option>
              <option value="oldest">Cũ nhất</option>
            </select>
          </label>
          <button>Lọc danh sách</button>
          {filtered && (
            <Link className="underlined" href={reset} scroll={false}>
              Đặt lại bộ lọc
            </Link>
          )}
        </form>
      )}
      {result.isError && (
        <div className="notice error" role="alert">
          <p>{result.error.message}</p>
          <button className="secondary" onClick={() => result.refetch()}>
            Thử tải lại
          </button>
          {!id && <Link href={reset}>Đặt lại bộ lọc</Link>}
        </div>
      )}
      {result.data &&
      !(
        result.isError &&
        [400, 401, 403, 404].includes((result.error as any).status)
      ) ? (
        <>
          {!id && (
            <p
              className="list-result-count"
              role="status"
              tabIndex={-1}
              ref={countRef}
            >
              {result.isFetching
                ? "Đang cập nhật…"
                : `${result.data.total.toLocaleString("vi-VN")} kết quả · Trang ${result.data.page} / ${result.data.pages}`}
            </p>
          )}
          {result.data.items.length ? (
            children(result.data.items)
          ) : (
            <div className="empty">
              <p>
                {id
                  ? "Không tìm thấy bản ghi thuộc tài khoản của bạn."
                  : filtered
                    ? "Không có kết quả phù hợp. Thử từ khóa hoặc trạng thái khác."
                    : "Chưa có bản ghi trong danh sách này."}
              </p>
              {filtered && (
                <Link className="button secondary" href={reset}>
                  Đặt lại bộ lọc
                </Link>
              )}
            </div>
          )}
          {!id && result.data.pages > 1 && (
            <nav className="pagination" aria-label="Phân trang danh sách">
              {result.data.page > 1 ? (
                <Link
                  onClick={() => countRef.current?.focus()}
                  className="button secondary"
                  scroll={false}
                  href={href({
                    page: String(result.data.page - 1),
                    invitation: null,
                  })}
                >
                  Trang trước
                </Link>
              ) : (
                <span>Trang đầu</span>
              )}
              <span>
                Trang {result.data.page} / {result.data.pages}
              </span>
              {result.data.page < result.data.pages ? (
                <Link
                  onClick={() => countRef.current?.focus()}
                  className="button secondary"
                  scroll={false}
                  href={href({
                    page: String(result.data.page + 1),
                    invitation: null,
                  })}
                >
                  Trang sau
                </Link>
              ) : (
                <span>Trang cuối</span>
              )}
            </nav>
          )}
        </>
      ) : !result.isError ? (
        <p role="status">Đang tải danh sách…</p>
      ) : null}
    </div>
  );
}

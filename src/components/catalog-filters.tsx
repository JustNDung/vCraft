"use client";
import { useEffect, useRef } from "react";
export function CatalogFilters({
  children,
  activeCount = 0,
}: {
  children: React.ReactNode;
  activeCount?: number;
}) {
  const disclosure = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const mobile = matchMedia("(max-width: 600px)");
    const sync = () => {
      if (disclosure.current) disclosure.current.open = !mobile.matches;
    };
    sync();
    mobile.addEventListener("change", sync);
    return () => mobile.removeEventListener("change", sync);
  }, []);
  return (
    <details ref={disclosure} className="catalog-filters" open>
      <summary>
        Tìm kiếm và bộ lọc
        {activeCount > 0 && (
          <span className="catalog-filter-count">
            {activeCount} đang áp dụng
          </span>
        )}
      </summary>
      {children}
    </details>
  );
}

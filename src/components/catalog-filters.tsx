"use client";
import { useEffect, useRef } from "react";
export function CatalogFilters({ children }: { children: React.ReactNode }) {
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
      <summary>Tìm kiếm và bộ lọc</summary>
      {children}
    </details>
  );
}

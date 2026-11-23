"use client";
import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import Link from "next/link";
import { isOpen } from "@/lib/format";
type W = {
  id: string;
  name: string;
  slug: string;
  address: string;
  latitude: number;
  longitude: number;
  visitAvailable: boolean;
  experienceAvailable: boolean;
  manuallyClosed: boolean;
  openingHours: { weekday: number; openMinute: number; closeMinute: number }[];
  media: { asset: { id: string } }[];
};
export function VillageMap({
  workshops,
  picker,
  onPick,
}: {
  workshops: W[];
  picker?: { latitude: number; longitude: number };
  onPick?: (lat: number, lng: number) => void;
}) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const markers = useRef(new Map<string, import("leaflet").Marker>());
  const [selected, setSelected] = useState("");
  const [visits, setVisits] = useState(false);
  const [experiences, setExperiences] = useState(false);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"map" | "list">("map");
  const [error, setError] = useState(false);
  const [clock, setClock] = useState<Date | null>(null);
  useEffect(() => {
    setClock(new Date());
    const t = setInterval(() => setClock(new Date()), 60000);
    return () => clearInterval(t);
  }, []);
  const filtered = workshops.filter(
    (w) =>
      (!visits || w.visitAvailable) &&
      (!experiences || w.experienceAvailable) &&
      (!open || (clock && isOpen(w, clock))),
  );
  useEffect(() => {
    let cancelled = false;
    let instance: LeafletMap;
    import("leaflet").then((L) => {
      if (cancelled || !element.current) return;
      instance = L.map(element.current).setView(
        picker ? [picker.latitude, picker.longitude] : [20.977, 105.914],
        15,
      );
      map.current = instance;
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      })
        .on("tileerror", () => setError(true))
        .addTo(instance);
      const icon = L.divIcon({
        className: "map-pin",
        html: "<span></span>",
        iconSize: [26, 26],
      });
      if (picker) {
        const marker = L.marker([picker.latitude, picker.longitude], {
          icon,
        }).addTo(instance);
        instance.on("click", (e) => {
          marker.setLatLng(e.latlng);
          onPick?.(
            Number(e.latlng.lat.toFixed(6)),
            Number(e.latlng.lng.toFixed(6)),
          );
        });
      } else
        filtered.forEach((w) => {
          const popup = document.createElement("div");
          const img = document.createElement("img");
          if (w.media[0]) {
            img.src = `/api/v1/media/${w.media[0].asset.id}?thumb`;
            img.alt = "Ảnh minh họa xưởng";
            img.style.cssText = "width:180px;height:100px;object-fit:cover";
            popup.append(img);
          }
          const name = document.createElement("strong");
          name.textContent = w.name;
          popup.append(name);
          const p = document.createElement("p");
          p.textContent = `${w.address} · ${w.visitAvailable ? "Có đón khách" : "Không đón khách"}`;
          popup.append(p);
          const a = document.createElement("a");
          a.href = `/xuong/${w.slug}`;
          a.textContent = "Xem câu chuyện xưởng";
          popup.append(a);
          const marker = L.marker([w.latitude, w.longitude], {
            icon,
            alt: w.name,
          })
            .addTo(instance)
            .bindPopup(popup)
            .on("click", () => setSelected(w.id));
          markers.current.set(w.id, marker);
        });
    });
    return () => {
      cancelled = true;
      instance?.remove();
      markers.current.clear();
      map.current = null;
    };
  }, [
    visits,
    experiences,
    open,
    picker?.latitude,
    picker?.longitude,
    clock?.getMinutes(),
  ]);
  return (
    <div className={picker ? "map-picker" : "map-experience"}>
      {!picker && (
        <>
          <div className="map-filters">
            <label>
              <input
                type="checkbox"
                checked={visits}
                onChange={(e) => setVisits(e.target.checked)}
              />
              Đón khách
            </label>
            <label>
              <input
                type="checkbox"
                checked={experiences}
                onChange={(e) => setExperiences(e.target.checked)}
              />
              Có trải nghiệm
            </label>
            <label>
              <input
                type="checkbox"
                checked={open}
                onChange={(e) => setOpen(e.target.checked)}
              />
              Đang mở cửa
            </label>
            <button
              className="secondary mobile-map-toggle"
              onClick={() => {
                setView(view === "map" ? "list" : "map");
                setTimeout(() => map.current?.invalidateSize(), 0);
              }}
            >
              {view === "map" ? "Xem danh sách" : "Xem bản đồ"}
            </button>
          </div>
        </>
      )}
      <div className={`map-layout view-${view}`}>
        <div
          className="map-canvas"
          ref={element}
          aria-label={
            picker ? "Chọn tọa độ xưởng" : "Bản đồ các xưởng Bát Tràng"
          }
        />
        {!picker && (
          <div className="map-list">
            {filtered.map((w) => (
              <article
                key={w.id}
                className={selected === w.id ? "selected" : ""}
              >
                <button
                  className="text-button"
                  onClick={() => {
                    setSelected(w.id);
                    markers.current.get(w.id)?.openPopup();
                    map.current?.flyTo([w.latitude, w.longitude], 17, {
                      animate: !matchMedia("(prefers-reduced-motion: reduce)")
                        .matches,
                    });
                    setView("map");
                    setTimeout(() => map.current?.invalidateSize(), 0);
                  }}
                >
                  {w.name}
                </button>
                <p>{w.address}</p>
                <small>
                  {clock && isOpen(w, clock) ? "Đang mở cửa" : "Đang đóng cửa"}
                </small>
                <Link href={`/xuong/${w.slug}`}>Xem hồ sơ xưởng</Link>
              </article>
            ))}
            {!filtered.length && (
              <p>Không có xưởng phù hợp. Hãy bỏ bớt bộ lọc.</p>
            )}
          </div>
        )}
      </div>
      {error && (
        <p role="status">
          Không tải được nền bản đồ. Bạn vẫn có thể xem danh sách xưởng và địa
          chỉ.
        </p>
      )}
      <p className="subtle">
        Tọa độ minh họa cho bản trình diễn. Giờ mở cửa theo giờ Việt Nam.
      </p>
    </div>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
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
  initialWorkshopId,
}: {
  workshops: W[];
  picker?: { latitude: number; longitude: number };
  onPick?: (lat: number, lng: number) => void;
  initialWorkshopId?: string;
}) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const markers = useRef(new Map<string, Marker>());
  const markerData = useRef(new Map<string, W>());
  const pickerMarker = useRef<Marker | null>(null);
  const leaflet = useRef<typeof import("leaflet") | null>(null);
  const onPickRef = useRef(onPick);
  const pickerRef = useRef(picker);
  onPickRef.current = onPick;
  pickerRef.current = picker;
  const [ready, setReady] = useState(0);
  const isPicker = !!picker;
  const [selected, setSelected] = useState("");
  const selectedRef = useRef("");
  const initialSelection = useRef<{ id?: string; applied: boolean }>({
    applied: false,
  });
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
  const filteredIds = filtered.map((w) => w.id).join("|");
  function selectWorkshop(id: string) {
    selectedRef.current = id;
    setSelected(id);
  }
  useEffect(() => {
    let cancelled = false;
    let instance: LeafletMap;
    import("leaflet")
      .then((L) => {
        if (cancelled || !element.current) return;
        leaflet.current = L;
        const location = pickerRef.current;
        instance = L.map(element.current).setView(
          location
            ? [location.latitude, location.longitude]
            : [20.977, 105.914],
          15,
        );
        map.current = instance;
        initialSelection.current.applied = false;
        setError(false);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution:
            '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        })
          .on("tileerror", () => {
            if (map.current === instance) setError(true);
          })
          .addTo(instance);
        const icon = L.divIcon({
          className: "map-pin",
          html: "<span></span>",
          iconSize: [26, 26],
        });
        if (location) {
          const marker = L.marker([location.latitude, location.longitude], {
            icon,
          }).addTo(instance);
          pickerMarker.current = marker;
          instance.on("click", (e) => {
            marker.setLatLng(e.latlng);
            onPickRef.current?.(
              Number(e.latlng.lat.toFixed(6)),
              Number(e.latlng.lng.toFixed(6)),
            );
          });
        }
        setReady((value) => value + 1);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
      instance?.remove();
      markers.current.clear();
      markerData.current.clear();
      pickerMarker.current = null;
      map.current = null;
    };
  }, [isPicker]);
  useEffect(() => {
    if (!isPicker || !picker || !map.current || !pickerMarker.current) return;
    pickerMarker.current.setLatLng([picker.latitude, picker.longitude]);
    map.current.panTo([picker.latitude, picker.longitude], { animate: false });
  }, [isPicker, picker?.latitude, picker?.longitude, ready]);
  useEffect(() => {
    const instance = map.current;
    const L = leaflet.current;
    if (!instance || !L || isPicker) return;
    const visibleIds = new Set(filtered.map((w) => w.id));
    for (const [id, marker] of markers.current) {
      if (!visibleIds.has(id)) {
        marker.remove();
        markers.current.delete(id);
        markerData.current.delete(id);
      }
    }
    if (selectedRef.current && !visibleIds.has(selectedRef.current)) {
      instance.closePopup();
      selectWorkshop("");
    }
    const icon = L.divIcon({
      className: "map-pin",
      html: "<span></span>",
      iconSize: [26, 26],
    });
    filtered.forEach((w) => {
      const existing = markers.current.get(w.id);
      if (existing && markerData.current.get(w.id) === w) return;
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
      const marker =
        existing ||
        L.marker([w.latitude, w.longitude], {
          icon,
          alt: w.name,
        })
          .addTo(instance)
          .on("click", () => selectWorkshop(w.id));
      if (existing) {
        marker.setLatLng([w.latitude, w.longitude]);
        marker.setPopupContent(popup);
      } else marker.bindPopup(popup);
      markers.current.set(w.id, marker);
      markerData.current.set(w.id, w);
    });
  }, [isPicker, workshops, filteredIds, ready]);
  useEffect(() => {
    const instance = map.current;
    if (!instance || isPicker) return;
    if (initialSelection.current.id !== initialWorkshopId) {
      initialSelection.current = { id: initialWorkshopId, applied: false };
      instance.closePopup();
      selectWorkshop("");
    }
    if (!initialWorkshopId || initialSelection.current.applied) return;
    const workshop = filtered.find((w) => w.id === initialWorkshopId);
    const marker = markers.current.get(initialWorkshopId);
    if (!workshop || !marker) return;
    instance.setView([workshop.latitude, workshop.longitude], 17, {
      animate: false,
    });
    marker.openPopup();
    selectWorkshop(workshop.id);
    initialSelection.current.applied = true;
  }, [initialWorkshopId, filteredIds, isPicker, ready]);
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
                data-workshop-id={w.id}
                className={selected === w.id ? "selected" : ""}
              >
                <button
                  className="text-button"
                  aria-pressed={selected === w.id}
                  onClick={() => {
                    selectWorkshop(w.id);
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

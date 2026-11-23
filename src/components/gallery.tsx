"use client";
import { useState } from "react";
import { Picture } from "./ui";
export function Gallery({ media, alt }: { media: Picture[]; alt: string }) {
  const [index, setIndex] = useState(0);
  if (!media.length) return <div className="empty">Chưa có ảnh sản phẩm.</div>;
  return (
    <div className="gallery">
      <img
        className="gallery-main"
        src={`/api/v1/media/${media[index].asset.id}`}
        alt={alt}
      />
      <div className="thumbnails">
        {media.map((m, i) => (
          <button
            key={m.asset.id}
            className={i === index ? "selected" : ""}
            aria-label={`Xem ảnh ${i + 1} của ${alt}`}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            <img src={`/api/v1/media/${m.asset.id}?thumb`} alt="" />
          </button>
        ))}
      </div>
    </div>
  );
}

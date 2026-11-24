"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import type { Picture } from "./ui";
import { describeMedia } from "@/content/media-descriptions";
import styles from "./gallery.module.css";

export function Gallery({
  media,
  alt,
  variant = "product",
}: {
  media: Picture[];
  alt: string;
  variant?: "product" | "evidence";
}) {
  const [selected, setSelected] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const index = Math.min(selected, Math.max(0, media.length - 1));
  const assetId = media[index]?.asset.id;
  const image = useRef<HTMLImageElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const thumbnails = useRef<(HTMLButtonElement | null)[]>([]);
  const titleId = useId();
  useEffect(() => {
    if (!expanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [expanded]);
  useEffect(() => {
    // A server-rendered image may fail before React attaches onError.
    if (assetId && image.current?.complete && image.current.naturalWidth === 0)
      setFailed(assetId);
  }, [assetId, retry]);
  if (!media.length) return <div className="empty">Chưa có ảnh sản phẩm.</div>;
  const asset = media[index].asset;
  const description = describeMedia(asset.id, alt);
  const count = `Ảnh ${index + 1} / ${media.length}`;
  const source = `/api/v1/media/${asset.id}${retry ? `?retry=${retry}` : ""}`;
  function select(next: number, focus = false) {
    const position = (next + media.length) % media.length;
    setSelected(position);
    if (focus) thumbnails.current[position]?.focus();
  }
  function thumbnailKeys(
    event: KeyboardEvent<HTMLButtonElement>,
    position: number,
  ) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target =
      event.key === "ArrowRight"
        ? (position + 1) % media.length
        : event.key === "ArrowLeft"
          ? (position - 1 + media.length) % media.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? media.length - 1
              : null;
    if (target !== null) {
      event.preventDefault();
      select(target, true);
    }
  }
  function imageCaption() {
    return (
      <>
        <span className={styles.count}>{count}</span>
        {failed === asset.id && (
          <div className={styles.imageError} role="alert">
            <p>Chưa tải được ảnh. Kiểm tra kết nối rồi thử lại.</p>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setFailed(null);
                setRetry((value) => value + 1);
              }}
            >
              Tải lại ảnh
            </button>
          </div>
        )}
        {description.caption && <p>{description.caption}</p>}
        {description.source && (
          <a href={description.source} target="_blank" rel="noreferrer">
            {description.creator
              ? `Ảnh: ${description.creator}`
              : "Xem nguồn ảnh"}
            <span className="sr-only"> (mở trong thẻ mới)</span>
          </a>
        )}
      </>
    );
  }
  return (
    <section
      className={`gallery ${styles.gallery} ${variant === "evidence" ? styles.evidence : ""}`}
      aria-label={`Bộ ảnh ${alt}`}
    >
      <figure className={styles.figure}>
        <button
          ref={opener}
          type="button"
          className={styles.openImage}
          aria-label={`Mở ảnh lớn ${index + 1} của ${alt}`}
          onClick={() => {
            dialog.current?.showModal();
            setExpanded(true);
          }}
        >
          <img
            ref={image}
            className="gallery-main"
            src={source}
            alt={description.alt}
            loading={variant === "evidence" ? "lazy" : "eager"}
            decoding="async"
            onError={() => setFailed(asset.id)}
          />
          <span className={styles.enlarge}>
            <Maximize2 size={18} aria-hidden="true" /> Xem ảnh lớn
          </span>
        </button>
        <figcaption
          className={styles.caption}
          aria-live="polite"
          aria-atomic="true"
        >
          {imageCaption()}
        </figcaption>
      </figure>
      {media.length > 1 && (
        <div
          className={`thumbnails ${styles.thumbnails}`}
          role="group"
          aria-label={`Chọn ảnh của ${alt}`}
        >
          {media.map((m, i) => (
            <button
              key={m.asset.id}
              ref={(node) => {
                thumbnails.current[i] = node;
              }}
              type="button"
              className={i === index ? "selected" : ""}
              aria-label={`Xem ảnh ${i + 1} của ${alt}`}
              aria-pressed={i === index}
              onClick={() => select(i)}
              onKeyDown={(event) => thumbnailKeys(event, i)}
            >
              <img
                src={`/api/v1/media/${m.asset.id}?thumb`}
                alt=""
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
      <dialog
        ref={dialog}
        className={styles.viewer}
        aria-labelledby={titleId}
        onClose={() => {
          setExpanded(false);
          opener.current?.focus();
        }}
        onKeyDown={(event) => {
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            select(index + (event.key === "ArrowRight" ? 1 : -1));
          }
        }}
      >
        <div className={styles.viewerHeader}>
          <h2 id={titleId}>{alt}</h2>
          <button
            type="button"
            className="secondary"
            autoFocus
            onClick={() => dialog.current?.close()}
          >
            <X size={18} aria-hidden="true" /> Đóng ảnh
          </button>
        </div>
        {expanded && (
          <figure className={styles.figure}>
            <img
              className={styles.largeImage}
              src={source}
              alt={description.alt}
              onError={() => setFailed(asset.id)}
            />
            <figcaption
              className={styles.caption}
              aria-live="polite"
              aria-atomic="true"
            >
              {imageCaption()}
            </figcaption>
          </figure>
        )}
        {media.length > 1 && (
          <div className={styles.viewerControls}>
            <button
              type="button"
              className="secondary"
              onClick={() => select(index - 1)}
            >
              <ChevronLeft size={18} aria-hidden="true" /> Ảnh trước
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => select(index + 1)}
            >
              Ảnh tiếp <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        )}
      </dialog>
    </section>
  );
}

import Link from "next/link";
import { labels, money } from "@/lib/format";
import { ArrowUpRight, Leaf, MapPin } from "lucide-react";
export function Badge({ status }: { status: string }) {
  return (
    <span className={`badge status-${status}`}>{labels[status] || status}</span>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="empty">
      <Leaf size={28} />
      <p>{children}</p>
    </div>
  );
}
export function PageTitle({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  );
}
export type Picture = { asset: { id: string }; position?: number };
export function Photo({
  media,
  alt,
  className = "",
  priority = false,
}: {
  media?: Picture[];
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  return media?.length ? (
    <img
      className={className}
      src={`/api/v1/media/${media[0].asset.id}`}
      srcSet={`/api/v1/media/${media[0].asset.id}?thumb 480w, /api/v1/media/${media[0].asset.id} 1600w`}
      sizes="(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 33vw"
      alt={alt}
      loading={priority ? "eager" : "lazy"}
    />
  ) : (
    <div className={`photo-placeholder ${className}`}>
      <Leaf />
      <span>Chưa có ảnh</span>
    </div>
  );
}
export function ProductCard({
  product: p,
}: {
  product: {
    slug: string;
    name: string;
    referencePrice: number | null;
    media: Picture[];
    workshop: { name: string };
    category: { name: string };
  };
}) {
  return (
    <article className="product-card">
      <Link href={`/san-pham/${p.slug}`} className="photo-link">
        <Photo media={p.media} alt={p.name} />
        <span className="image-link-icon">
          <ArrowUpRight size={20} />
        </span>
      </Link>
      <div className="card-meta">
        <span>{p.category.name}</span>
        <span>Thủ công</span>
      </div>
      <h3>
        <Link href={`/san-pham/${p.slug}`}>{p.name}</Link>
      </h3>
      <p>{p.workshop.name}</p>
      <span className="price">
        {p.referencePrice ? money(p.referencePrice) : "Liên hệ báo giá"}
        {p.referencePrice && <small> / giá tham khảo</small>}
      </span>
    </article>
  );
}
export function WorkshopCard({
  workshop: w,
}: {
  workshop: {
    slug: string;
    name: string;
    address: string;
    visitAvailable: boolean;
    media: Picture[];
  };
}) {
  return (
    <article className="workshop-card">
      <Link href={`/xuong/${w.slug}`}>
        <Photo media={w.media} alt={`Ảnh minh họa ${w.name}`} />
      </Link>
      <div>
        <span className="subtle">
          {w.visitAvailable ? "Có đón khách tham quan" : "Xưởng sản xuất"}
        </span>
        <h3>
          <Link href={`/xuong/${w.slug}`}>{w.name}</Link>
        </h3>
        <p>
          <MapPin size={16} />
          {w.address}
        </p>
      </div>
    </article>
  );
}

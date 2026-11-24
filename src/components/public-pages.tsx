import Link from "next/link";
import { RichText } from "./rich-text";
import { CatalogFilters } from "./catalog-filters";
import "./catalog-filters.css";
import { notFound } from "next/navigation";
import {
  ArrowUpRight,
  MapPin,
  ScanLine,
  PackageCheck,
  Hand,
  Flame,
  Clock,
  Users,
  X,
} from "lucide-react";
import * as queries from "@/services/queries";
import { dateTime, date, money } from "@/lib/format";
import { ProductCard, WorkshopCard, PageTitle, Empty, Photo } from "./ui";
import { Gallery } from "./gallery";
import { VillageMap } from "./map";
function StoryText({ value }: { value: string }) {
  return (
    <div className="story-copy">
      {value.split(/\n\n+/).map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
    </div>
  );
}
export async function Home() {
  const { products, workshops, news } = await queries.publicHome();
  return (
    <>
      <section className="hero container">
        <div className="hero-copy">
          <h1>
            Từ đất
            <br />
            đến tác phẩm.
          </h1>
          <p>
            Gặp những người giữ lửa nghề gốm.
            <br />
            Tìm một món đồ mang câu chuyện của riêng bạn.
          </p>
          <Link className="button" href="/san-pham">
            Khám phá sản phẩm
          </Link>
          <div className="hero-note">
            <span className="ceramic-mark" aria-hidden="true">
              v
            </span>
            <span>
              Đất làng. Men Việt.
              <br />
              Bàn tay người Bát Tràng.
            </span>
          </div>
        </div>
        <div className="hero-image">
          <img
            src="/images/hero.webp"
            alt="Những chiếc bình gốm thủ công xếp trên kệ, ảnh minh họa"
            fetchPriority="high"
          />
          <div className="photo-caption">
            <span>Mỗi dáng gốm, một nét riêng.</span>
            <span>Ảnh minh họa</span>
          </div>
        </div>
      </section>
      <div className="journey-bar container">
        <Link href="/xuong">
          <Hand />
          <span>
            Khám phá làng nghề<small>Gặp người làm nên tác phẩm</small>
          </span>
          <ArrowUpRight />
        </Link>
        <Link href="/tai-khoan/yeu-cau-bao-gia/moi">
          <Users />
          <span>
            Gửi yêu cầu báo giá
            <small>Kết nối những bàn tay, cùng làm đơn lớn</small>
          </span>
          <ArrowUpRight />
        </Link>
        <Link href="/ban-do">
          <MapPin />
          <span>
            Một ngày ở Bát Tràng<small>Tìm xưởng và trải nghiệm làm gốm</small>
          </span>
          <ArrowUpRight />
        </Link>
      </div>
      <section className="container section">
        <div className="section-heading">
          <div>
            <h2>Gốm cho những ngày thường</h2>
            <p>Những vật nhỏ, mang theo sự chăm chút lớn.</p>
          </div>
          <Link className="underlined" href="/san-pham">
            Xem bộ sưu tập
          </Link>
        </div>
        <div className="product-grid">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
      <section className="maker-story">
        <div className="container story-grid">
          <img
            src="/images/maker.webp"
            alt="Bàn tay người thợ tạo hình trên bàn xoay, ảnh minh họa"
            loading="lazy"
          />
          <div>
            <h2>
              Nghề ở trong tay.
              <br />
              Làng ở trong tim.
            </h2>
            <p>
              Một chiếc bình bắt đầu từ đất. Nhưng để thành gốm, nó cần sự kiên
              nhẫn của người thợ: lắng nghe đất, giữ nhịp bàn xoay, chờ ngọn lửa
              kể nốt câu chuyện.
            </p>
            <p>
              vCraft mở một cánh cửa vào các xưởng nhỏ. Ở đó, bạn có thể biết ai
              làm ra món đồ, cách họ làm và điều họ muốn gìn giữ.
            </p>
            <Link className="button secondary" href="/xuong">
              Gặp những người giữ nghề
            </Link>
            <small>
              Ảnh nghề gốm minh họa; hồ sơ trong bản trình diễn là hư cấu.
            </small>
          </div>
        </div>
      </section>
      <section className="container section">
        <div className="section-heading">
          <h2>Mỗi xưởng, một câu chuyện</h2>
          <Link className="underlined" href="/xuong">
            Khám phá các xưởng
          </Link>
        </div>
        <div className="workshop-grid">
          {workshops.map((w) => (
            <WorkshopCard key={w.id} workshop={w} />
          ))}
        </div>
      </section>
      <section className="provenance-band">
        <div className="container">
          <div className="section-heading">
            <div>
              <h2>Biết câu chuyện phía sau lớp men</h2>
              <p>Một mã QR. Hành trình của cả một lô gốm.</p>
            </div>
            <ScanLine size={64} strokeWidth={1} />
          </div>
          <div className="process">
            <div>
              <Hand />
              <h3>Đất được tạo hình</h3>
              <p>
                Ghi lại những ngày đầu, chất liệu và bàn tay làm nên dáng gốm.
              </p>
            </div>
            <div>
              <Flame />
              <h3>Men gặp lửa</h3>
              <p>
                Theo dõi tráng men, nung và từng mốc trong quá trình sản xuất.
              </p>
            </div>
            <div>
              <PackageCheck />
              <h3>Tác phẩm đến tay bạn</h3>
              <p>
                Quét mã trên nhãn lô để xem nhật ký và hình ảnh do xưởng cung
                cấp.
              </p>
            </div>
          </div>
          <p className="provenance-note">
            Thông tin truy xuất do xưởng tự cung cấp. Mã QR không thay thế chứng
            nhận độc lập.
          </p>
        </div>
      </section>
      <section className="container section">
        <div className="visit-teaser">
          <div>
            <h2>
              Hẹn bạn
              <br />ở làng gốm.
            </h2>
            <p>
              Đi qua một ngõ nhỏ, dừng ở một bàn xoay. Tìm xưởng đang đón khách
              và dành một buổi cho đôi tay.
            </p>
            <Link className="button" href="/ban-do">
              Mở bản đồ làng gốm
            </Link>
          </div>
          <div className="map-preview">
            <VillageMap workshops={workshops} />
          </div>
        </div>
      </section>
      <section className="container section news-section">
        <div className="section-heading">
          <h2>Chuyện mới từ làng</h2>
          <Link className="underlined" href="/tin-tuc">
            Đọc tất cả tin
          </Link>
        </div>
        <div className="news-grid">
          {news.map((n) => (
            <NewsCard key={n.id} post={n} />
          ))}
        </div>
      </section>
      <section className="wholesale-callout container">
        <h2>
          Một ý tưởng lớn.
          <br />
          Nhiều bàn tay cùng làm.
        </h2>
        <div>
          <p>
            Quà tặng doanh nghiệp, bộ đồ bàn ăn hay một thiết kế riêng. Chia sẻ
            yêu cầu để các xưởng cùng gửi phương án phù hợp.
          </p>
          <Link className="button" href="/tai-khoan/yeu-cau-bao-gia/moi">
            Bắt đầu yêu cầu báo giá
          </Link>
        </div>
      </section>
    </>
  );
}
function NewsCard({
  post: n,
}: {
  post: {
    slug: string;
    title: string;
    category: string;
    excerpt: string;
    publishedAt: Date | null;
    coverId: string | null;
  };
}) {
  return (
    <article className="news-card">
      <Link href={`/tin-tuc/${n.slug}`}>
        {n.coverId ? (
          <img
            src={`/api/v1/media/${n.coverId}`}
            alt={`Ảnh minh họa: ${n.title}`}
            loading="lazy"
          />
        ) : (
          <div className="news-placeholder">
            <Flame />
          </div>
        )}
      </Link>
      <p className="subtle">
        {n.category} · {n.publishedAt && date(n.publishedAt)}
      </p>
      <h3>
        <Link href={`/tin-tuc/${n.slug}`}>{n.title}</Link>
      </h3>
      <p>{n.excerpt}</p>
    </article>
  );
}
export async function Catalog({
  params,
}: {
  params: Record<string, string | undefined>;
}) {
  const search = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined) as [
      string,
      string,
    ][],
  );
  const [{ items, total, page }, { categories, workshops }] = await Promise.all(
    [queries.catalog(search), queries.catalogOptions()],
  );
  const next = (p: number) => {
    const s = new URLSearchParams(search);
    s.set("page", String(p));
    return `/san-pham?${s}`;
  };
  const filters = [
    ...(params.q
      ? [{ key: "q", label: "Từ khóa", value: params.q.slice(0, 200) }]
      : []),
    ...(params.category
      ? [
          {
            key: "category",
            label: "Danh mục",
            value:
              categories.find((c) => c.id === params.category)?.name ||
              "Danh mục đã chọn",
          },
        ]
      : []),
    ...(params.workshop
      ? [
          {
            key: "workshop",
            label: "Xưởng",
            value:
              workshops.find((w) => w.id === params.workshop)?.name ||
              "Xưởng đã chọn",
          },
        ]
      : []),
    ...(Number(params.maxPrice) > 0
      ? [
          {
            key: "maxPrice",
            label: "Giá tối đa",
            value: money(
              Math.min(2147483647, Math.floor(Number(params.maxPrice))),
            ),
          },
        ]
      : []),
  ];
  const withoutFilters = (keys: string[]) => {
    const s = new URLSearchParams(search);
    keys.forEach((key) => s.delete(key));
    s.delete("page");
    return `/san-pham${s.size ? `?${s}` : ""}`;
  };
  return (
    <div className="container">
      <PageTitle
        title="Bộ sưu tập gốm"
        description="Từ bàn xoay của người thợ đến những góc nhỏ trong đời sống."
      />
      <CatalogFilters key={search.toString()} activeCount={filters.length}>
        <form action="/san-pham" className="filter-row">
          <label>
            Tìm sản phẩm
            <input
              name="q"
              placeholder="Tên gốm, tên xưởng…"
              defaultValue={params.q}
            />
          </label>
          <label>
            Danh mục
            <select name="category" defaultValue={params.category || ""}>
              <option value="">Tất cả danh mục</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Xưởng
            <select name="workshop" defaultValue={params.workshop || ""}>
              <option value="">Tất cả xưởng</option>
              {workshops.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Giá tham khảo tối đa
            <input
              type="number"
              min="0"
              name="maxPrice"
              placeholder="VND"
              defaultValue={params.maxPrice}
            />
          </label>
          <label>
            Sắp xếp
            <select name="sort" defaultValue={params.sort || ""}>
              <option value="">Mới nhất</option>
              <option value="price">Giá tăng dần</option>
              <option value="name">Theo tên</option>
            </select>
          </label>
          <button>Tìm gốm</button>
        </form>
      </CatalogFilters>
      {filters.length > 0 && (
        <nav
          className="catalog-active-filters"
          aria-label="Bộ lọc đang áp dụng"
        >
          <ul>
            {filters.map((filter) => (
              <li key={filter.key}>
                <Link
                  className="catalog-filter-chip"
                  href={withoutFilters([filter.key])}
                  aria-label={`Bỏ bộ lọc ${filter.label}: ${filter.value}`}
                >
                  <span>
                    {filter.label}: <strong>{filter.value}</strong>
                  </span>
                  <X size={16} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div className="results-line catalog-results-line">
        <p>
          {total} tác phẩm{params.q && ` cho “${params.q}”`}
        </p>
        {filters.length > 0 && (
          <Link
            href={withoutFilters(["q", "category", "workshop", "maxPrice"])}
          >
            Xóa tất cả bộ lọc
          </Link>
        )}
      </div>
      {items.length ? (
        <div className="product-grid">
          <h2 className="sr-only">Sản phẩm phù hợp</h2>
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <Empty>
          Chưa có sản phẩm phù hợp. Thử một từ khóa khác hoặc bỏ bớt bộ lọc.
        </Empty>
      )}
      <nav className="pagination" aria-label="Phân trang">
        {page > 1 && (
          <Link className="button secondary" href={next(page - 1)}>
            Trang trước
          </Link>
        )}
        <span>
          Trang {page} / {Math.max(1, Math.ceil(total / 12))}
        </span>
        {page * 12 < total && (
          <Link className="button secondary" href={next(page + 1)}>
            Trang sau
          </Link>
        )}
      </nav>
    </div>
  );
}
export async function ProductDetail({ slug }: { slug: string }) {
  const p = await queries.publicProduct(slug);
  if (!p) notFound();
  return (
    <div className="container">
      <nav className="breadcrumbs">
        <Link href="/san-pham">Bộ sưu tập</Link>
        <span>/</span>
        {p.category.name}
      </nav>
      <div className="detail-grid product-exhibit">
        <header className="product-heading">
          <Link className="underlined" href={`/xuong/${p.workshop.slug}`}>
            {p.workshop.name}
          </Link>
          <h1>{p.name}</h1>
          <p className="detail-price">
            {p.referencePrice ? money(p.referencePrice) : "Liên hệ xưởng"}
            <small>Giá tham khảo. Giá sỉ được thương lượng theo yêu cầu.</small>
          </p>
          <Link
            className="button"
            href={`/tai-khoan/yeu-cau-bao-gia/moi?product=${p.id}&category=${p.categoryId}&workshop=${p.workshopId}`}
          >
            Yêu cầu báo giá
          </Link>
        </header>
        <Gallery media={p.media} alt={p.name} />
        <div className="product-info">
          <div className="description">
            <StoryText value={p.description} />
          </div>
          <dl className="specs">
            {[
              ["Chất liệu", p.materials],
              ["Kích thước", p.dimensions],
              ["Men gốm", p.glaze],
              ["Thời gian dự kiến", `${p.leadDays} ngày`],
              ["Chăm sóc", p.care],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <section className="section narrow">
        <h2>Hành trình của tác phẩm</h2>
        <p>
          Mỗi lô có một nhật ký riêng, được xưởng ghi lại trong quá trình sản
          xuất.
        </p>
        {p.batches.length ? (
          p.batches.map((b) => (
            <Link
              className="batch-link"
              key={b.id}
              href={`/truy-xuat/${b.publicCode}`}
            >
              <ScanLine />
              <span>
                Lô {b.internalCode}
                <small>
                  {b.quantity.toLocaleString("vi-VN")} sản phẩm ·{" "}
                  {date(b.startedAt)}
                </small>
              </span>
              <ArrowUpRight />
            </Link>
          ))
        ) : (
          <Empty>Xưởng chưa công bố lô sản xuất cho tác phẩm này.</Empty>
        )}
      </section>
    </div>
  );
}
export async function WorkshopDirectory() {
  const ws = await queries.publicWorkshops();
  return (
    <div className="container section">
      <PageTitle
        title="Những người giữ nghề"
        description="Sau mỗi lớp men là một gia đình, một nếp sống và một tình yêu dành cho đất."
      />
      <p className="notice">
        Các hộ gia đình, câu chuyện và địa chỉ trong bản trình diễn là hư cấu.
      </p>
      <div className="workshop-grid">
        {ws.map((w) => (
          <WorkshopCard key={w.id} workshop={w} />
        ))}
      </div>
    </div>
  );
}
export async function WorkshopDetail({ slug }: { slug: string }) {
  const w = await queries.publicWorkshop(slug);
  if (!w) notFound();
  return (
    <div className="container">
      <nav className="breadcrumbs">
        <Link href="/xuong">Những người giữ nghề</Link>
        <span>/</span>
        {w.name}
      </nav>
      <section className="workshop-hero">
        <Photo
          media={w.media}
          alt={`Ảnh minh họa nghề gốm cho ${w.name}`}
          priority
        />
        <div>
          <h1>{w.name}</h1>
          <p>{w.artisan}</p>
          <p>{w.story.split(/\n\n+/)[0]}</p>
          <Link
            className="button"
            href={`/tai-khoan/yeu-cau-bao-gia/moi?workshop=${w.id}&category=${w.specialties[0]?.categoryId || ""}`}
          >
            Trao đổi đơn hàng với xưởng
          </Link>
        </div>
      </section>
      {w.demo && (
        <p className="notice">
          Hộ gia đình và tọa độ minh họa. Ảnh tư liệu không xác nhận danh tính
          nghệ nhân.
        </p>
      )}
      {w.story.split(/\n\n+/).length > 1 && (
        <section className="section narrow workshop-story">
          <h2>Câu chuyện của {w.name}</h2>
          <StoryText value={w.story.split(/\n\n+/).slice(1).join("\n\n")} />
        </section>
      )}
      {w.media.length > 1 && (
        <section className="section narrow">
          <h2>Góc ảnh trong xưởng</h2>
          <Gallery
            media={w.media.slice(1)}
            alt={`Tư liệu nghề gốm cho ${w.name}`}
            variant="evidence"
          />
        </section>
      )}
      <div className="workshop-details">
        <section>
          <h2>Ghé xưởng một ngày</h2>
          <p>
            <MapPin size={18} /> {w.address}
          </p>
          <p>
            <Clock size={18} />{" "}
            {w.openingHours.length
              ? "Lịch mở cửa của xưởng"
              : "Chưa có lịch mở cửa"}
          </p>
          <ul>
            {w.openingHours.map((h) => (
              <li key={h.id}>
                {
                  [
                    "Chủ nhật",
                    "Thứ hai",
                    "Thứ ba",
                    "Thứ tư",
                    "Thứ năm",
                    "Thứ sáu",
                    "Thứ bảy",
                  ][h.weekday]
                }
                : {Math.floor(h.openMinute / 60)}:
                {String(h.openMinute % 60).padStart(2, "0")} –{" "}
                {Math.floor(h.closeMinute / 60)}:
                {String(h.closeMinute % 60).padStart(2, "0")}
              </li>
            ))}
          </ul>
          <p>
            {w.visitAvailable
              ? "Có đón khách tham quan."
              : "Hiện chưa đón khách tham quan."}{" "}
            {w.experienceAvailable ? "Có trải nghiệm làm gốm." : ""}
          </p>
          <p>Liên hệ: {w.phone}</p>
          <Link href={`/ban-do?workshop=${w.id}`} className="underlined">
            Xem trên bản đồ
          </Link>
        </section>
        <section>
          <h2>Nếp nghề của xưởng</h2>
          <p>{w.specialties.map((s) => s.category.name).join(", ")}</p>
          <p>
            Công suất tham khảo: {w.capacity.toLocaleString("vi-VN")} sản
            phẩm/tháng. Xác nhận lại theo từng báo giá.
          </p>
          <h3>Chứng nhận công khai</h3>
          {w.certificates.length ? (
            w.certificates.map((c) => (
              <p key={c.id}>
                <a href={`/api/v1/media/${c.assetId}`}>{c.title}</a> ·{" "}
                {c.issuer} · {date(c.issuedAt)}
              </p>
            ))
          ) : (
            <p>
              Chưa có chứng nhận công khai. Duyệt hồ sơ trên nền tảng không phải
              chứng nhận chất lượng độc lập.
            </p>
          )}
        </section>
      </div>
      <section className="section">
        <h2>Gốm từ {w.name}</h2>
        <div className="product-grid">
          {w.products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
export async function MapPage({ workshopId }: { workshopId?: string } = {}) {
  const ws = await queries.publicWorkshops();
  return (
    <div className="container section">
      <PageTitle
        title="Một ngày ở Bát Tràng"
        description="Tìm một xưởng nhỏ, gặp một người thợ, thử một lần chạm đất."
      />
      <VillageMap workshops={ws} initialWorkshopId={workshopId} />
    </div>
  );
}
export async function Provenance({ code }: { code: string }) {
  let b;
  try {
    b = await queries.publicBatch(code);
  } catch {
    notFound();
  }
  return (
    <div className="provenance-page container">
      <div className="provenance-intro">
        <ScanLine size={34} />
        <h1>Hành trình một lô gốm</h1>
        <p>{b.product.name}</p>
        <Link href={`/xuong/${b.workshop.slug}`}>{b.workshop.name}</Link>
        <code>{b.publicCode}</code>
      </div>
      <div className="provenance-summary">
        <div>
          <small>Số lượng</small>
          <strong>{b.quantity.toLocaleString("vi-VN")} sản phẩm</strong>
        </div>
        <div>
          <small>Bắt đầu</small>
          <strong>{date(b.startedAt)}</strong>
        </div>
        <div>
          <small>Hoàn thành</small>
          <strong>
            {b.completedAt ? date(b.completedAt) : "Đang thực hiện"}
          </strong>
        </div>
      </div>
      <p className="notice">
        {b.workshop.demo
          ? "Nhật ký và sản phẩm là dữ liệu hư cấu. Ảnh tư liệu chỉ minh họa thao tác nghề, không phải ảnh ghi nhận chính lô này."
          : "Thông tin và ảnh do xưởng cung cấp."}{" "}
        Mã QR không phải chứng nhận độc lập.
      </p>
      <div className="provenance-story">
        <StoryText value={b.product.description.split(/\n\n+/)[0]} />
      </div>
      <div className="timeline">
        {b.milestones.map((m) => (
          <article key={m.id}>
            <div className="timeline-dot" />
            <time dateTime={new Date(m.occurredAt).toISOString()}>
              {dateTime(m.occurredAt)}
            </time>
            <h2>{m.title}</h2>
            <p>{m.description}</p>
            {m.media.length ? (
              <Gallery
                media={m.media}
                alt={`${b.workshop.demo ? "Ảnh tư liệu minh họa" : "Ảnh do xưởng cung cấp"}: ${m.title}`}
                variant="evidence"
              />
            ) : (
              <p className="subtle">
                {b.workshop.demo
                  ? "Chưa có ảnh tư liệu phù hợp cho công đoạn này trong bản minh họa."
                  : "Xưởng chưa bổ sung ảnh cho công đoạn này."}
              </p>
            )}
          </article>
        ))}
        {!b.milestones.length && (
          <Empty>Xưởng đã công bố lô; các mốc sản xuất sẽ được bổ sung.</Empty>
        )}
      </div>
      <Link className="button secondary" href={`/san-pham/${b.product.slug}`}>
        Xem tác phẩm
      </Link>
    </div>
  );
}
export async function News({ slug }: { slug?: string }) {
  const posts = await queries.publicNews(slug);
  if (slug) {
    const n = posts[0];
    if (!n) notFound();
    return (
      <article className="container news-detail">
        <Link href="/tin-tuc" className="underlined">
          Chuyện làng
        </Link>
        <h1>{n.title}</h1>
        <p className="subtle">
          {n.category} · {n.publishedAt && date(n.publishedAt)}
        </p>
        <p className="lead">{n.excerpt}</p>
        {n.coverId && (
          <img src={`/api/v1/media/${n.coverId}`} alt="Ảnh tư liệu minh họa" />
        )}
        <RichText value={n.body} />
      </article>
    );
  }
  return (
    <div className="container section">
      <PageTitle
        title="Chuyện mới từ làng"
        description="Nhịp sống, nếp nghề và những thông tin dành cho cộng đồng."
      />
      <div className="news-grid">
        {posts.map((n) => (
          <NewsCard key={n.id} post={n} />
        ))}
      </div>
    </div>
  );
}

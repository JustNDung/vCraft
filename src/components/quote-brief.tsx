import Link from "next/link";
import { date, dateTime, money } from "@/lib/format";

export function QuoteBrief({
  quote,
  categoryName,
  productName,
  workshopName,
}: {
  quote: any;
  categoryName?: string;
  productName?: string;
  workshopName?: string;
}) {
  const images: string[] =
    quote.mediaIds || quote.media?.map((m: any) => m.assetId) || [];
  return (
    <div className="quote-brief">
      <dl className="brief-facts">
        <div>
          <dt>Loại sản phẩm</dt>
          <dd>
            {categoryName || quote.category?.name || "Không còn trong danh mục"}
          </dd>
        </div>
        <div>
          <dt>Sản phẩm tham chiếu</dt>
          <dd>{productName || quote.product?.name || "Thiết kế theo mô tả"}</dd>
        </div>
        <div>
          <dt>Xưởng ưu tiên</dt>
          <dd>
            {workshopName || quote.preferredWorkshopName || "Không chỉ định"}
          </dd>
        </div>
        <div>
          <dt>Tổng số lượng</dt>
          <dd>
            {quote.quantity.toLocaleString("vi-VN")} {quote.unit}
          </dd>
        </div>
        <div>
          <dt>Hạn nhận báo giá</dt>
          <dd>
            <time dateTime={new Date(quote.biddingDeadline).toISOString()}>
              {dateTime(quote.biddingDeadline)}
            </time>
          </dd>
        </div>
        <div>
          <dt>Ngày cần giao</dt>
          <dd>{date(quote.deliveryDate)}</dd>
        </div>
      </dl>
      <h3>Quy cách, chất liệu, kích thước</h3>
      <p className="preserve-lines">{quote.specifications}</p>
      <h3>Yêu cầu tùy chỉnh / in logo</h3>
      <p className="preserve-lines">
        {quote.customization || "Không có yêu cầu bổ sung."}
      </p>
      <dl className="brief-facts">
        <div>
          <dt>Ngân sách tham khảo</dt>
          <dd>
            {quote.budgetMin == null && quote.budgetMax == null
              ? "Chưa đặt ngân sách"
              : `${quote.budgetMin == null ? "Không đặt mức tối thiểu" : money(quote.budgetMin)} — ${quote.budgetMax == null ? "Không đặt mức tối đa" : money(quote.budgetMax)}`}
          </dd>
        </div>
        <div>
          <dt>Địa điểm giao hàng</dt>
          <dd className="preserve-lines">{quote.destination}</dd>
        </div>
        <div>
          <dt>Người liên hệ</dt>
          <dd>{quote.contactName}</dd>
        </div>
        <div>
          <dt>Số điện thoại</dt>
          <dd>{quote.contactPhone}</dd>
        </div>
      </dl>
      <h3>Ảnh tham chiếu riêng tư</h3>
      <p className="subtle">
        Thông tin liên hệ và ảnh chỉ dành cho người tham gia được phép truy cập.
      </p>
      {images.length ? (
        <div className="evidence-grid">
          {images.map((id, i) => (
            <Link
              key={id}
              href={`/api/v1/media/${id}`}
              target="_blank"
              rel="noreferrer"
              aria-label={`Mở ảnh tham chiếu ${i + 1} trong thẻ mới`}
            >
              <img
                src={`/api/v1/media/${id}?thumb`}
                alt={`Ảnh tham chiếu ${i + 1} cho ${quote.title}`}
              />
            </Link>
          ))}
        </div>
      ) : (
        <p>Chưa có ảnh tham chiếu.</p>
      )}
    </div>
  );
}

import exhibitionMedia from "@/content/exhibition-media.json";
import { describeMedia } from "@/content/media-descriptions";

export function ImageCredits() {
  const originals = [
    "hero",
    "maker",
    "vase",
    "painting",
    "clay",
    "workshop",
    "cup",
    "bowls",
    "tableware",
  ].map((key) => {
    const item = describeMedia(`media-0-${key}`, key);
    return {
      ...item,
      license: key === "vase" ? "Unsplash License" : "Pexels License",
      licenseUrl:
        key === "vase"
          ? "https://unsplash.com/license"
          : "https://www.pexels.com/license/",
    };
  });
  return (
    <div className="container section narrow">
      <h1>Nguồn ảnh & dữ liệu minh họa</h1>
      <p>
        Các hộ, sản phẩm và nhật ký trình diễn là hư cấu. Ảnh tư liệu không đại
        diện cho danh tính nghệ nhân, không phải các góc chụp của cùng một sản
        phẩm và không xác nhận lô sản xuất.
      </p>
      <p>
        Ảnh được tối ưu WebP và thay đổi kích thước để hiển thị. Chú thích phân
        biệt ảnh đồ vật, bối cảnh và thao tác nghề. Không có ảnh tư liệu phù hợp
        thì nhật ký giữ phần mô tả bằng chữ.
      </p>
      <ul className="image-credit-list">
        {[...originals, ...Object.values(exhibitionMedia)].map((item) => (
          <li key={item.source}>
            <p>
              <a href={item.source} target="_blank" rel="noreferrer">
                {item.alt}
              </a>
            </p>
            <p>
              {item.creator || "Nguồn ảnh: Pexels"} ·{" "}
              <a href={item.licenseUrl}>{item.license}</a>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

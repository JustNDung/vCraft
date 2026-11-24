import exhibitionMedia from "./exhibition-media.json";

type MediaDescription = {
  alt: string;
  caption?: string;
  creator?: string;
  source?: string;
};
const archive: Record<string, MediaDescription> = {
  hero: {
    alt: "Những dáng bình gốm xếp trong xưởng",
    caption:
      "Ảnh tư liệu các dáng bình trong xưởng; không phải ảnh của một lô sản xuất được xác minh.",
    creator: "Hang Thu",
    source:
      "https://www.pexels.com/photo/collection-of-handmade-ceramic-vases-in-workshop-32877675/",
  },
  maker: {
    alt: "Người thợ tạo hình gốm trên bàn xoay",
    caption:
      "Ảnh tư liệu công đoạn tạo hình. Người trong ảnh không đại diện cho gia đình trong hồ sơ minh họa.",
    creator: "Yan Krukau",
    source:
      "https://www.pexels.com/photo/man-creating-pottery-at-workshop-6611455/",
  },
  vase: {
    alt: "Bình gốm màu nâu với bề mặt mộc",
    caption: "Ảnh tư liệu một dáng bình gốm, dùng minh họa cho bộ sưu tập.",
    creator: "Jason Leung",
    source: "https://unsplash.com/photos/brown-ceramic-vase-GztJAW5Qzis",
  },
  painting: {
    alt: "Người thợ trang trí một chiếc bình trong xưởng",
    caption:
      "Ảnh tư liệu công đoạn trang trí; không phải bằng chứng của lô đang xem.",
    source:
      "https://www.pexels.com/photo/man-painting-vases-in-his-workshop-16776450/",
  },
  clay: {
    alt: "Người thợ dùng cọ tô màu một chiếc bình gốm",
    caption: "Ảnh tư liệu trang trí gốm; không minh họa công đoạn chọn đất.",
    source:
      "https://www.pexels.com/photo/photo-of-man-painting-clay-jar-with-color-brown-4706139/",
  },
  workshop: {
    alt: "Người thợ hoàn thiện bề mặt một bình trang trí lớn",
    caption:
      "Ảnh tư liệu công việc trong xưởng, không xác nhận danh tính nghệ nhân trong hồ sơ.",
    creator: "Vitaly Gariev",
    source:
      "https://www.pexels.com/photo/artisan-polishes-large-decorative-vase-in-vietnamese-workshop-36713995/",
  },
  cup: {
    alt: "Cốc gốm bên các món đồ bàn ăn",
    caption:
      "Ảnh tư liệu đồ gốm; quy cách và tên sản phẩm trong bản trình diễn là minh họa.",
    source:
      "https://www.pexels.com/photo/close-up-shot-of-a-ceramic-mug-7668391/",
  },
  bowls: {
    alt: "Các bát và đĩa gốm xếp thành chồng",
    caption: "Ảnh tư liệu bộ đồ bàn ăn bằng gốm.",
    creator: "RDNE Stock project",
    source:
      "https://www.pexels.com/photo/stack-of-plates-and-ceramic-bowls-8904068/",
  },
  tableware: {
    alt: "Bát và đĩa gốm trên bàn",
    caption: "Ảnh tư liệu một bộ đồ bàn ăn bằng gốm.",
    creator: "Pavel Danilyuk",
    source:
      "https://www.pexels.com/photo/ceramic-bowls-and-plates-on-table-7674560/",
  },
};

export function describeMedia(
  assetId: string,
  fallback: string,
): MediaDescription {
  const key = assetId.replace(/^media-\d+-/, "");
  const entry =
    (exhibitionMedia as Record<string, MediaDescription>)[key] || archive[key];
  return entry
    ? {
        alt: entry.alt || fallback,
        caption: entry.caption,
        creator: entry.creator,
        source: entry.source,
      }
    : { alt: fallback };
}

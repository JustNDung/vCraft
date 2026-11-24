import "dotenv/config";
import { PrismaClient, Role } from "@prisma/client";
import { hashPassword } from "better-auth/crypto";
import fs from "node:fs/promises";
import sharp from "sharp";
import exhibitionMedia from "../src/content/exhibition-media.json";
import {
  productCovers,
  productStories,
  stageNotes,
  stagePhotos,
  workshopStories,
} from "./exhibition-content";
const db = new PrismaClient();
if (process.env.DEMO_SEED !== "true" || process.env.NODE_ENV === "production")
  throw new Error(
    "Development seed requires DEMO_SEED=true and a non-production environment.",
  );
const now = new Date();
const refreshExhibition = process.argv.includes("--refresh-exhibition");
if (
  refreshExhibition &&
  !["localhost", "127.0.0.1", "db"].includes(
    new URL(process.env.DATABASE_URL!).hostname,
  )
)
  throw new Error(
    "Exhibition refresh is allowed only against a local development database.",
  );
const day = (n: number) => new Date(now.getTime() + n * 86400000);
async function main() {
  const hash = await hashPassword("GomViet2026!");
  const accounts: [string, string, Role][] = [
    ["admin", "Quản trị làng gốm", "ADMIN"],
    ["buyer", "Nguyễn Minh An", "BUYER"],
    ["buyer2", "Trần Thu Hà", "BUYER"],
    ["artisan1", "Nguyễn Văn Lâm", "ARTISAN"],
    ["artisan2", "Trần Mai Hương", "ARTISAN"],
    ["artisan3", "Lê Minh Đức", "ARTISAN"],
    ["artisan4", "Vũ Thanh Bình", "ARTISAN"],
    ["artisan5", "Phạm Thu Mộc", "ARTISAN"],
    ["artisan6", "Đỗ Minh Sơn", "ARTISAN"],
  ];
  for (const [id, name, role] of accounts) {
    await db.user.upsert({
      where: { id: `demo-${id}` },
      create: {
        id: `demo-${id}`,
        name,
        email: `${id}@vcraft.local`,
        role,
        emailVerified: true,
        organization: role === "BUYER" ? "Đại học Công nghệ (minh họa)" : "",
        phone: "0900000000",
      },
      update: {},
    });
    await db.account.upsert({
      where: { id: `account-${id}` },
      create: {
        id: `account-${id}`,
        accountId: `demo-${id}`,
        providerId: "credential",
        userId: `demo-${id}`,
        password: hash,
      },
      update: {},
    });
  }
  const names = ["Cốc & ly", "Bình hoa", "Bát & đĩa", "Quà tặng"];
  const slugs = ["coc-ly", "binh-hoa", "bat-dia", "qua-tang"];
  for (let i = 0; i < 4; i++)
    await db.category.upsert({
      where: { id: `cat-${i}` },
      create: { id: `cat-${i}`, name: names[i], slug: slugs[i] },
      update: {},
    });
  const originalFiles = [
    "hero",
    "maker",
    "vase",
    "painting",
    "clay",
    "workshop",
    "cup",
    "bowls",
    "tableware",
  ];
  const files = [...originalFiles, ...Object.keys(exhibitionMedia)];
  const assetFiles = exhibitionMedia as Record<string, { file: string }>;
  await fs.mkdir(process.env.STORAGE_DIR || "storage", { recursive: true });
  for (let n = 0; n < 6; n++) {
    for (const file of files) {
      const id = `media-${n}-${file}`;
      const key = `${id}.webp`,
        thumbnailKey = `${id}-thumb.webp`;
      const raw = await fs.readFile(
        `public/images/${assetFiles[file]?.file || file + ".webp"}`,
      );
      const meta = await sharp(raw).metadata();
      await fs.writeFile(`${process.env.STORAGE_DIR || "storage"}/${key}`, raw);
      await sharp(raw)
        .resize(480, 480, { fit: "inside" })
        .webp({ quality: 78 })
        .toFile(`${process.env.STORAGE_DIR || "storage"}/${thumbnailKey}`);
      await db.mediaAsset.upsert({
        where: { id },
        create: {
          id,
          ownerId: `demo-artisan${n + 1}`,
          key,
          thumbnailKey,
          width: meta.width!,
          height: meta.height!,
          mime: "image/webp",
        },
        update: {},
      });
    }
  }
  const workshops = [
    "Gốm Nhà Lâm",
    "Hiên Gốm",
    "Xưởng Mộc Nhiên",
    "Gốm Thanh Bình",
    "Nếp Đất",
    "Gốm Bên Sông",
  ];
  const workshopSlugs = [
    "gom-nha-lam",
    "hien-gom",
    "xuong-moc-nhien",
    "gom-thanh-binh",
    "nep-dat",
    "gom-ben-song",
  ];
  for (let i = 0; i < 6; i++) {
    await db.workshop.upsert({
      where: { id: `workshop-${i}` },
      create: {
        id: `workshop-${i}`,
        ownerId: `demo-artisan${i + 1}`,
        name: workshops[i],
        slug: workshopSlugs[i],
        artisan: accounts[i + 3][1],
        story: workshopStories[i],
        address: `Ngõ gốm ${i + 1}, Bát Tràng, Hà Nội (địa chỉ minh họa)`,
        latitude: 20.975 + i * 0.0007,
        longitude: 105.912 + (i % 3) * 0.001,
        status: i === 5 ? "PENDING" : "APPROVED",
        phone: "0900000000",
        capacity: 1500 + i * 500,
        visitAvailable: i % 2 === 0,
        experienceAvailable: i < 3,
        demo: true,
      },
      update: refreshExhibition ? { story: workshopStories[i] } : {},
    });
    await db.workshopApplication.upsert({
      where: { workshopId: `workshop-${i}` },
      create: {
        workshopId: `workshop-${i}`,
        notes:
          i === 5
            ? "Đang chờ duyệt hồ sơ minh họa."
            : "Hồ sơ minh họa đã được duyệt trên nền tảng; không phải chứng nhận độc lập.",
      },
      update: {},
    });
    for (let j = 0; j < 4; j++)
      await db.workshopSpecialty.upsert({
        where: {
          workshopId_categoryId: {
            workshopId: `workshop-${i}`,
            categoryId: `cat-${j}`,
          },
        },
        create: { workshopId: `workshop-${i}`, categoryId: `cat-${j}` },
        update: {},
      });
    for (let j = 0; j < 7; j++)
      await db.workshopOpeningHours.upsert({
        where: {
          workshopId_weekday: { workshopId: `workshop-${i}`, weekday: j },
        },
        create: {
          workshopId: `workshop-${i}`,
          weekday: j,
          openMinute: 480,
          closeMinute: 1050,
        },
        update: {},
      });
    const photo = originalFiles[[1, 3, 5, 0, 4, 1][i]];
    const workshopPhotos = [
      photo,
      "process-drying",
      i % 2 === 0 ? "process-forming" : "process-kiln",
    ];
    if (refreshExhibition)
      await db.workshopMedia.deleteMany({
        where: {
          workshopId: `workshop-${i}`,
          assetId: { in: files.map((file) => `media-${i}-${file}`) },
        },
      });
    for (const [position, photo] of workshopPhotos.entries()) {
      await db.workshopMedia.upsert({
        where: {
          workshopId_assetId: {
            workshopId: `workshop-${i}`,
            assetId: `media-${i}-${photo}`,
          },
        },
        create: {
          workshopId: `workshop-${i}`,
          assetId: `media-${i}-${photo}`,
          position,
        },
        update: {},
      });
    }
  }
  const products = [
    ["Cốc gốm Buổi Sớm", 0, "cup", 85000],
    ["Bình gốm Nâu Trầm", 1, "vase", 320000],
    ["Bộ bát Mâm Nhà", 2, "bowls", 240000],
    ["Bộ đĩa Sắc Dịu", 2, "tableware", 280000],
    ["Cốc gốm Chạm Đất", 0, "cup", 95000],
    ["Bình hoa Dáng Mộc", 1, "hero", 350000],
    ["Bát gốm Nếp Nhà", 2, "bowls", 125000],
    ["Cốc quà tặng An Nhiên", 3, "cup", 115000],
    ["Bộ đĩa Vườn Nhỏ", 2, "tableware", 290000],
    ["Bình gốm Mùa Thu", 1, "vase", 380000],
    ["Cốc men Mây", 0, "cup", 90000],
    ["Bát cơm Ngày Mới", 2, "bowls", 75000],
    ["Bát gốm Hoa Nắng", 2, "tableware", 135000],
    ["Bình hoa Một Nhành", 1, "hero", 310000],
    ["Cốc logo Đồng Hành", 3, "cup", 80000],
    ["Bình gốm Gió Sông", 1, "vase", 340000],
    ["Cốc gốm Mộc", 0, "cup", 85000],
    ["Cốc men Sương", 0, "cup", 98000],
  ] as const;
  for (let i = 0; i < products.length; i++) {
    const [name, category, , price] = products[i];
    const file = productCovers[i];
    const wi = i % 5;
    const slug = `${slugs[category]}-${i + 1}`;
    await db.product.upsert({
      where: { id: `product-${i}` },
      create: {
        id: `product-${i}`,
        workshopId: `workshop-${wi}`,
        categoryId: `cat-${category}`,
        slug,
        name,
        description: productStories[i],
        materials: "Đất sét và men gốm (quy cách minh họa)",
        dimensions:
          category === 0
            ? "Dung tích 300 ml, cao 9 cm"
            : category === 1
              ? "Cao 24 cm, đường kính 12 cm"
              : "Đường kính 18 cm",
        glaze: "Men thủ công, sắc độ có thể thay đổi theo mẻ nung",
        care: "Rửa nhẹ bằng miếng mềm. Tránh thay đổi nhiệt độ đột ngột.",
        leadDays: 20,
        referencePrice: price,
        published: true,
        createdAt: new Date(now.getTime() + i),
      },
      update: refreshExhibition
        ? {
            name,
            categoryId: `cat-${category}`,
            description: productStories[i],
            dimensions:
              category === 0 || category === 3
                ? "Dung tích 300 ml, cao 9 cm (quy cách minh họa)"
                : category === 1
                  ? "Cao 24 cm, đường kính 12 cm (quy cách minh họa)"
                  : "Đường kính 18 cm (quy cách minh họa)",
          }
        : {},
    });
    const galleryPhotos = [
      file,
      category === 1 || category === 2 ? "process-drying" : "process-forming",
      "process-kiln",
    ];
    if (refreshExhibition)
      await db.productMedia.deleteMany({
        where: {
          productId: `product-${i}`,
          assetId: { in: files.map((file) => `media-${wi}-${file}`) },
        },
      });
    for (const [position, file] of galleryPhotos.entries()) {
      await db.productMedia.upsert({
        where: {
          productId_assetId: {
            productId: `product-${i}`,
            assetId: `media-${wi}-${file}`,
          },
        },
        create: {
          productId: `product-${i}`,
          assetId: `media-${wi}-${file}`,
          position,
        },
        update: {},
      });
    }
  }
  const milestones = [
    "Chọn và xử lý đất",
    "Tạo hình",
    "Phơi và sửa mộc",
    "Trang trí, tráng men",
    "Nung",
    "Kiểm tra chất lượng",
    "Hoàn thiện và đóng gói",
  ];
  for (let i = 0; i < 4; i++) {
    await db.productionBatch.upsert({
      where: { id: `batch-${i}` },
      create: {
        id: `batch-${i}`,
        workshopId: `workshop-${i}`,
        productId: `product-${i}`,
        internalCode: `BT-2026-0${i + 1}`,
        publicCode: `bat-trang-demo-${i + 1}`,
        quantity: 200 + i * 50,
        startedAt: day(-20),
        completedAt: i < 2 ? day(-5) : null,
        published: i !== 3,
      },
      update: {},
    });
    for (let m = 0; m < (i < 2 ? 7 : 3); m++) {
      const id = `milestone-${i}-${m}`;
      await db.$transaction(async (tx) => {
        const existing = refreshExhibition
          ? await tx.productionMilestone.findUnique({
              where: { id },
              include: { media: true, batch: { select: { published: true } } },
            })
          : null;
        await tx.productionMilestone.upsert({
          where: { id },
          create: {
            id,
            batchId: `batch-${i}`,
            title: milestones[m],
            description: stageNotes[m],
            occurredAt: day(-19 + m * 2),
            position: m + 1,
            creatorId: `demo-artisan${i + 1}`,
          },
          update: refreshExhibition ? { description: stageNotes[m] } : {},
        });
        const file = stagePhotos[m];
        const oldSeedMedia =
          existing?.media
            .filter((entry) =>
              files.some((key) => entry.assetId === `media-${i}-${key}`),
            )
            .map((entry) => entry.assetId) || [];
        const nextSeedMedia = file ? [`media-${i}-${file}`] : [];
        if (
          existing?.batch.published &&
          (existing.description !== stageNotes[m] ||
            JSON.stringify(oldSeedMedia) !== JSON.stringify(nextSeedMedia))
        ) {
          await tx.auditLog.create({
            data: {
              actorId: "demo-admin",
              entity: "milestone",
              entityId: id,
              action: "Hiệu chỉnh nội dung minh họa",
              details: {
                source: "exhibition-refresh",
                before: {
                  description: existing.description,
                  mediaIds: oldSeedMedia,
                },
                after: { description: stageNotes[m], mediaIds: nextSeedMedia },
                reason:
                  "Thay ảnh không đúng công đoạn bằng tư liệu có chú thích; không thay ngày sự kiện hoặc mã lô.",
              },
            },
          });
        }
        if (refreshExhibition)
          await tx.milestoneMedia.deleteMany({
            where: {
              milestoneId: id,
              assetId: { in: files.map((key) => `media-${i}-${key}`) },
            },
          });
        if (file) {
          await tx.milestoneMedia.upsert({
            where: {
              milestoneId_assetId: {
                milestoneId: id,
                assetId: `media-${i}-${file}`,
              },
            },
            create: {
              milestoneId: id,
              assetId: `media-${i}-${file}`,
              position: 0,
            },
            update: {},
          });
        }
      });
    }
  }
  const news = [
    [
      "Một buổi sáng bên bàn xoay",
      "Hoạt động làng nghề",
      "Những nhịp tay chậm rãi làm nên một dáng gốm vừa vặn.",
    ],
    [
      "Thông tin tham khảo về nguyên liệu tháng này",
      "Giá nguyên vật liệu",
      "Trao đổi về cách dự trù đất, men và chi phí vận hành lò.",
    ],
    [
      "Lịch bảo trì điện: thông báo minh họa",
      "Lịch cúp điện",
      "Lịch giả lập phục vụ bản trình diễn, không dùng để lập kế hoạch thực tế.",
    ],
    [
      "Cùng học cách chụp ảnh sản phẩm bằng điện thoại",
      "Chính sách hỗ trợ",
      "Một buổi chia sẻ kỹ năng kể chuyện bằng hình ảnh dành cho xưởng nhỏ.",
    ],
    [
      "Giữ câu chuyện gia đình trong từng lớp men",
      "Hoạt động làng nghề",
      "Gợi ý ghi chép ký ức nghề, từ bản vẽ cũ đến những mẻ nung mới.",
    ],
    [
      "Hợp tác giữa các xưởng cho một đơn hàng lớn",
      "Chính sách hỗ trợ",
      "Phân chia số lượng, thống nhất mẫu và theo dõi tiến độ rõ ràng.",
    ],
  ];
  for (let i = 0; i < 6; i++)
    await db.newsPost.upsert({
      where: { id: `news-${i}` },
      create: {
        id: `news-${i}`,
        title: news[i][0],
        slug: `chuyen-lang-${i + 1}`,
        category: news[i][1],
        excerpt: news[i][2],
        body: `${news[i][2]}\nĐây là bài viết minh họa phục vụ dự án học phần vCraft, không phải thông báo chính thức của địa phương.\nMỗi xưởng có một cách làm riêng. Khi cùng thực hiện một đơn hàng, hãy trao đổi mẫu, thời hạn và trách nhiệm kiểm tra chất lượng ngay từ đầu. Những ghi chép rõ ràng giúp người mua hiểu hơn về quá trình làm gốm và giúp các hộ phối hợp thuận lợi.\nBạn có thể tìm các xưởng trong danh bạ hoặc gửi yêu cầu báo giá để bắt đầu trao đổi.`,
        coverId: `media-0-${["maker", "clay", "workshop", "painting", "hero", "tableware"][i]}`,
        published: true,
        pinned: i === 0,
        publishedAt: day(-i - 1),
      },
      update: {},
    });
  const requests = [
    ["demo-draft", "Bộ quà tặng đón tân sinh viên", "DRAFT"],
    ["demo-sent", "300 cốc gốm cho quán cà phê", "SENT"],
    [
      "demo-bidding",
      "5.000 cốc gốm in logo Trường Đại học Công nghệ",
      "BIDDING",
    ],
    ["demo-accepted", "1.200 cốc cho hội nghị khoa học", "ACCEPTED"],
    ["demo-production", "600 cốc gốm cho thư viện", "IN_PRODUCTION"],
    ["demo-delivered", "400 cốc lưu niệm mùa tốt nghiệp", "DELIVERED"],
  ] as const;
  for (const [id, title, status] of requests) {
    await db.quoteRequest.upsert({
      where: { id },
      create: {
        id,
        buyerId: "demo-buyer",
        title,
        categoryId: "cat-0",
        specifications:
          "Cốc gốm dung tích 300 ml, dáng trụ có quai, men sáng. In logo một màu theo mẫu thống nhất. Đóng hộp từng chiếc. Dữ liệu yêu cầu minh họa.",
        quantity:
          id === "demo-bidding"
            ? 5000
            : id === "demo-accepted"
              ? 1200
              : id === "demo-production"
                ? 600
                : id === "demo-delivered"
                  ? 400
                  : 300,
        unit: "chiếc",
        deliveryDate: day(30),
        biddingDeadline: day(7),
        destination: "Đại học Công nghệ, Hà Nội (minh họa)",
        customization: "In logo một màu",
        contactName: "Nguyễn Minh An",
        contactPhone: "0900000000",
        status,
        version: 1,
        acceptanceKey: ["ACCEPTED", "IN_PRODUCTION", "DELIVERED"].includes(
          status,
        )
          ? `seed-acceptance-${id}`
          : null,
      },
      update: {},
    });
    if (status === "DRAFT") continue;
    for (let j = 0; j < 3; j++) {
      await db.quoteInvitation.upsert({
        where: {
          quoteId_workshopId: { quoteId: id, workshopId: `workshop-${j}` },
        },
        create: {
          quoteId: id,
          workshopId: `workshop-${j}`,
          basis:
            "Chuyên môn cốc & ly phù hợp; công suất tham khảo cần xác nhận qua báo giá.",
        },
        update: {},
      });
      if (status === "SENT") continue;
      const bid = await db.bid.upsert({
        where: {
          quoteId_workshopId: { quoteId: id, workshopId: `workshop-${j}` },
        },
        create: {
          id: `bid-${id}-${j}`,
          quoteId: id,
          workshopId: `workshop-${j}`,
          quantity:
            id === "demo-bidding" ? [2000, 1500, 1500][j] : j === 0 ? 800 : 600,
          unitPrice: 75000 + j * 5000,
          completionDate: day(25),
          notes: "Giá cố định đến số lượng chào; duyệt mẫu trước sản xuất.",
        },
        update: {},
      });
      if (
        ["ACCEPTED", "IN_PRODUCTION", "DELIVERED"].includes(status) &&
        j < 2
      ) {
        const quantity =
          id === "demo-accepted" ? 600 : id === "demo-production" ? 300 : 200;
        await db.fulfillmentAllocation.upsert({
          where: {
            quoteId_workshopId: { quoteId: id, workshopId: `workshop-${j}` },
          },
          create: {
            id: `allocation-${id}-${j}`,
            quoteId: id,
            workshopId: `workshop-${j}`,
            bidId: bid.id,
            quantity,
            unitPrice: bid.unitPrice,
            completionDate: bid.completionDate,
            conditions: bid.notes,
            status:
              status === "IN_PRODUCTION"
                ? "IN_PRODUCTION"
                : status === "DELIVERED"
                  ? "DELIVERED"
                  : "ALLOCATED",
          },
          update: {},
        });
      }
    }
  }
  for (let j = 0; j < 3; j++)
    await db.notification.upsert({
      where: { id: `notification-${j}` },
      create: {
        id: `notification-${j}`,
        userId: "demo-buyer",
        message: `${workshops[j]} đã gửi báo giá cho 5.000 cốc gốm.`,
        href: "/tai-khoan/yeu-cau-bao-gia/demo-bidding",
      },
      update: {},
    });
  await db.auditLog.upsert({
    where: { id: "demo-audit" },
    create: {
      id: "demo-audit",
      actorId: "demo-admin",
      entity: "seed",
      entityId: "development",
      action: "Khởi tạo dữ liệu minh họa",
      details: { fictional: true },
    },
    update: {},
  });
  console.log(
    "Demo seed complete: 9 accounts, 6 workshops, 18 products, 4 batches, 6 news posts, 6 requests. Password: GomViet2026!",
  );
}
main().finally(() => db.$disconnect());

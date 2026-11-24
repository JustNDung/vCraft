import { test, expect, APIRequestContext } from "@playwright/test";
import fs from "node:fs/promises";
const origin = process.env.APP_URL || "http://localhost:3017";
const password = "GomViet2026!";
const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString();
async function login(api: APIRequestContext, email: string) {
  let r = await api.post("/api/auth/sign-in/email", {
    data: { email, password },
    headers: { Origin: origin },
  });
  if (r.status() === 429) {
    await new Promise((resolve) => setTimeout(resolve, 11000));
    r = await api.post("/api/auth/sign-in/email", {
      data: { email, password },
      headers: { Origin: origin },
    });
  }
  expect(r.ok(), await r.text()).toBeTruthy();
}
async function post(api: APIRequestContext, path: string, data: any = {}) {
  const r = await api.post(`/api/v1/${path}`, {
    data,
    headers: { Origin: origin },
  });
  const j = await r.json();
  expect(r.ok(), JSON.stringify(j)).toBeTruthy();
  return j.data;
}
async function get(api: APIRequestContext, path: string) {
  const r = await api.get(`/api/v1/${path}`);
  expect(r.ok(), await r.text()).toBeTruthy();
  return (await r.json()).data;
}
test("approved artisan → product → split order → batch evidence → public QR → delivery", async ({
  browser,
  page,
}) => {
  const contexts = await Promise.all(
    Array.from({ length: 3 }, () => browser.newContext({ baseURL: origin })),
  );
  const [adminCtx, artisanCtx, secondCtx] = contexts;
  const admin = adminCtx.request,
    artisan = artisanCtx.request,
    second = secondCtx.request;
  const buyer = page.context().request;
  const unique = Date.now();
  const name = `Xưởng kiểm thử ${unique}`;
  const signup = await artisan.post("/api/auth/sign-up/email", {
    data: {
      name: "Nghệ nhân kiểm thử",
      email: `artisan-${unique}@example.test`,
      password,
      role: "ADMIN",
    },
    headers: { Origin: origin },
  });
  expect(signup.ok(), await signup.text()).toBeTruthy();
  const profile = await get(artisan, "workspace");
  expect(profile.me.role).toBe("BUYER");
  const workshop = await post(artisan, "workshop", {
    name,
    artisan: "Nghệ nhân kiểm thử",
    story:
      "Xưởng minh họa được tạo bởi kiểm thử tự động. Chúng tôi ghi nhật ký cho từng công đoạn sản xuất gốm.",
    address: "Bát Tràng, Hà Nội (kiểm thử)",
    phone: "0900000000",
    latitude: 20.976,
    longitude: 105.914,
    capacity: 1000,
    categoryIds: ["cat-0"],
    openingHours: [{ weekday: 1, openMinute: 480, closeMinute: 1020 }],
    visitAvailable: true,
    experienceAvailable: true,
  });
  expect(workshop.status).toBe("PENDING");
  const applicationPage = await artisanCtx.newPage();
  await applicationPage.goto("/nghe-nhan/san-pham");
  await expect(
    applicationPage.getByRole("heading", { name: "Hồ sơ đang được xem xét" }),
  ).toBeVisible();
  await expect(
    applicationPage
      .getByRole("navigation", { name: "Không gian làm việc" })
      .getByRole("link"),
  ).toHaveCount(2);
  await expect(
    applicationPage.getByRole("button", { name: "Thêm sản phẩm" }),
  ).toHaveCount(0);
  await applicationPage.close();
  await login(admin, "admin@vcraft.local");
  await post(admin, `applications/${workshop.id}`, {
    status: "APPROVED",
    notes: "Đã kiểm tra hồ sơ kiểm thử. Đây là dữ liệu minh họa.",
  });
  const image = await fs.readFile("public/images/cup.webp");
  const uploaded = await artisan.post("/api/v1/uploads", {
    headers: { Origin: origin },
    multipart: {
      files: { name: "cup.webp", mimeType: "image/webp", buffer: image },
    },
  });
  expect(uploaded.ok(), await uploaded.text()).toBeTruthy();
  const asset = (await uploaded.json()).data[0];
  const product = await post(artisan, "products", {
    name: `Cốc thử nghiệm ${unique}`,
    categoryId: "cat-0",
    description:
      "Cốc gốm 300 ml cho luồng kiểm thử đặt hàng nhiều xưởng. Ảnh minh họa.",
    materials: "Đất sét",
    dimensions: "300 ml",
    glaze: "Men sáng",
    care: "Rửa nhẹ",
    leadDays: 10,
    referencePrice: 75000,
    published: true,
    mediaIds: [asset.id],
  });
  await page.goto(`/san-pham/${product.slug}`);
  await expect(
    page.getByRole("heading", { name: product.name, exact: true }),
  ).toBeVisible();
  await login(buyer, "buyer@vcraft.local");
  await page.goto("/tai-khoan/yeu-cau-bao-gia/moi");
  await page.getByLabel("Tên yêu cầu").fill(`E2E — 100 cốc ${unique}`);
  await page.getByLabel("Loại sản phẩm").selectOption("cat-0");
  await page.getByLabel("Sản phẩm tham chiếu").selectOption(product.id);
  await page.getByLabel("Xưởng ưu tiên").selectOption(workshop.id);
  await page
    .getByLabel("Quy cách, chất liệu, kích thước")
    .fill("Cốc gốm 300 ml, in một màu, đóng hộp riêng.");
  await page
    .getByLabel("Yêu cầu tùy chỉnh / in logo")
    .fill("Logo UET màu xanh, duyệt mẫu trước sản xuất.");
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await page.getByLabel("Tổng số lượng").fill("100");
  await page.getByLabel("Ngân sách tối thiểu (VND)").fill("7000000");
  await page.getByLabel("Ngân sách tối đa (VND)").fill("9000000");
  await page.getByLabel("Địa điểm giao hàng").fill("Hà Nội — địa chỉ kiểm thử");
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await page.getByLabel("Người liên hệ").fill("Người mua kiểm thử");
  await page.getByLabel("Số điện thoại", { exact: false }).fill("0900000000");
  await page
    .getByLabel("Chọn ảnh để tải lên")
    .setInputFiles("public/images/cup.webp");
  await expect(
    page.getByRole("button", { name: "Lưu nháp & xem lại" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Lưu nháp & xem lại" }).click();
  await expect(
    page.getByRole("heading", { name: "Xem lại yêu cầu" }),
  ).toBeVisible();
  const brief = page.locator(".quote-brief");
  await expect(brief).toContainText(product.name);
  await expect(brief).toContainText(name);
  await expect(brief).toContainText("Logo UET màu xanh");
  await expect(brief).toContainText("7.000.000");
  await expect(brief).toContainText("9.000.000");
  await expect(brief).toContainText("0900000000");
  await expect(brief).toContainText("giờ Việt Nam");
  await expect(brief.getByRole("img")).toHaveCount(1);
  await page.getByRole("button", { name: "Gửi đến các xưởng phù hợp" }).click();
  await expect(page).toHaveURL(/yeu-cau-bao-gia\/c[a-z0-9]{15,}$/);
  const id = page.url().split("/").pop()!;
  const request = await get(buyer, `quotes/${id}`);
  const referenceId = request.media[0].assetId;
  const invitationPage = await artisanCtx.newPage();
  await invitationPage.goto("/nghe-nhan/bao-gia");
  const invitation = invitationPage.locator("section.panel").filter({
    has: invitationPage.getByRole("heading", {
      name: request.title,
      exact: true,
    }),
  });
  await invitation.locator("details > summary").click();
  await expect(invitation).toContainText("Logo UET màu xanh");
  await expect(invitation).toContainText("9.000.000");
  await expect(
    invitation.getByRole("img", { name: /Ảnh tham chiếu/ }),
  ).toBeVisible();
  expect((await artisan.get(`/api/v1/media/${referenceId}`)).status()).toBe(
    200,
  );
  const outsider = await browser.newContext({ baseURL: origin });
  expect(
    (await outsider.request.get(`/api/v1/media/${referenceId}`)).status(),
  ).toBe(403);
  await outsider.close();
  await invitationPage.close();
  await post(artisan, `quotes/${id}/bid`, {
    quantity: 60,
    unitPrice: 75000,
    completionDate: day(20),
    notes: "Giá cố định, kiểm thử.",
  });
  await login(second, "artisan1@vcraft.local");
  await post(second, `quotes/${id}/bid`, {
    quantity: 50,
    unitPrice: 80000,
    completionDate: day(21),
    notes: "Giá cố định, kiểm thử.",
  });
  await page.reload();
  await page.getByLabel(`Phân bổ cho ${name}`).fill("60");
  await page.getByLabel("Phân bổ cho Gốm Nhà Lâm").fill("40");
  await page.getByRole("button", { name: "Xem & chốt phân bổ" }).click();
  await expect(page.getByRole("dialog")).toContainText("7.700.000");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Xác nhận", exact: true })
    .click();
  await expect(
    page.getByText("Đã chốt phân bổ", { exact: true }),
  ).toBeVisible();
  const q = await get(buyer, `quotes/${id}`);
  expect(q.allocations).toHaveLength(2);
  for (const a of q.allocations) {
    const isNew = a.workshopId === workshop.id;
    const client = isNew ? artisan : second;
    await post(client, `allocations/${a.id}/start`);
    const batch = await post(client, "batches", {
      productId: isNew ? product.id : "product-0",
      allocationId: a.id,
      internalCode: `E2E-${unique}-${a.id}`,
      quantity: a.quantity,
      startedAt: day(-2),
      completedAt: day(-0.2),
      published: true,
    });
    await post(client, `batches/${batch.id}/milestones`, {
      title: "Kiểm tra và đóng gói",
      description: "Đã kiểm tra đúng số lượng và đóng gói đầy đủ theo mẫu.",
      occurredAt: day(-1),
      position: 1,
      mediaIds: isNew ? [asset.id] : [],
    });
    const visitor = await browser.newContext({ baseURL: origin });
    const publicPage = await visitor.newPage();
    await publicPage.goto(`/truy-xuat/${batch.publicCode}`);
    await expect(
      publicPage.getByRole("heading", { name: "Hành trình một lô gốm" }),
    ).toBeVisible();
    await expect(
      publicPage.getByRole("heading", { name: "Kiểm tra và đóng gói" }),
    ).toBeVisible();
    const qr = await visitor.request.get(`/api/v1/qr/${batch.id}?download`);
    expect(qr.headers()["content-type"]).toContain("image/png");
    expect((await qr.body()).length).toBeGreaterThan(1000);
    await visitor.close();
    await post(client, `allocations/${a.id}/dispatch`);
  }
  await page.reload();
  const receive = page.getByRole("button", { name: "Xác nhận đã nhận hàng" });
  await expect(receive).toHaveCount(2);
  await receive.first().click();
  await expect(receive).toHaveCount(1);
  await receive.first().click();
  await expect(
    page.locator(".page-title").getByText("Đã nhận đủ", { exact: true }),
  ).toBeVisible();
  expect((await get(buyer, `quotes/${id}`)).status).toBe("DELIVERED");
  await Promise.all(contexts.map((c) => c.close()));
});
test("authentication, CSRF, private records and upload failures", async ({
  request,
}) => {
  const unauth = await request.get("/api/v1/workspace");
  expect(unauth.status()).toBe(401);
  expect((await request.get("/api/v1/batch/bat-trang-demo-4")).status()).toBe(
    404,
  );
  await login(request, "buyer2@vcraft.local");
  expect((await request.get("/api/v1/quotes/demo-bidding")).status()).toBe(404);
  expect(
    (
      await request.post("/api/v1/notifications", {
        data: {},
        headers: { Origin: "https://outside.invalid" },
      })
    ).status(),
  ).toBe(403);
  const invalid = await request.post("/api/v1/uploads", {
    headers: { Origin: origin },
    multipart: {
      files: {
        name: "fake.png",
        mimeType: "image/png",
        buffer: Buffer.from("not a picture"),
      },
    },
  });
  expect(invalid.status()).toBe(415);
  await request.post("/api/auth/sign-out", {
    data: {},
    headers: { Origin: origin },
  });
  expect((await request.get("/api/v1/workspace")).status()).toBe(401);
});
test("public routes and role workspaces render at mobile, tablet and desktop", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on("pageerror", (e) => consoleErrors.push(e.message));
  const publicRoutes = [
    "/",
    "/san-pham",
    "/san-pham/coc-ly-1",
    "/xuong",
    "/xuong/gom-nha-lam",
    "/ban-do",
    "/truy-xuat/bat-trang-demo-1",
    "/tin-tuc",
    "/tin-tuc/chuyen-lang-1",
    "/dang-nhap",
    "/dang-ky",
  ];
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const route of publicRoutes) {
      await page.goto(route);
      await expect(page.locator("h1")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        `${route} overflow at ${width}`,
      ).toBe(false);
    }
    await page.goto("/");
    await page.screenshot({
      caret: "initial",
      path: `test-results/home-${width}.png`,
      fullPage: true,
    });
  }
  for (const [email, route] of [
    ["buyer@vcraft.local", "/tai-khoan"],
    ["artisan1@vcraft.local", "/nghe-nhan"],
    ["admin@vcraft.local", "/quan-tri"],
  ]) {
    await login(page.context().request, email);
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(route);
      await expect(page.locator(".workspace-main h1")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        `${route} overflow at ${width}`,
      ).toBe(false);
      await page.screenshot({
        caret: "initial",
        path: `test-results/${route.slice(1)}-${width}.png`,
        fullPage: true,
      });
    }
  }
  expect(consoleErrors).toEqual([]);
});

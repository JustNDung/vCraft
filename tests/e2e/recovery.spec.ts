import {
  test,
  expect,
  type Page,
  type Browser,
  type APIRequestContext,
} from "@playwright/test";
const origin = process.env.APP_URL || "http://localhost:3017";
const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString();
async function login(api: APIRequestContext, email: string) {
  let response = await api.post("/api/auth/sign-in/email", {
    headers: { Origin: origin },
    data: { email, password: "GomViet2026!" },
  });
  if (response.status() === 429) {
    await new Promise((resolve) => setTimeout(resolve, 11000));
    response = await api.post("/api/auth/sign-in/email", {
      headers: { Origin: origin },
      data: { email, password: "GomViet2026!" },
    });
  }
  expect(response.ok(), await response.text()).toBeTruthy();
}
async function post(api: APIRequestContext, path: string, data: any = {}) {
  const response = await api.post(`/api/v1/${path}`, {
    headers: { Origin: origin },
    data,
  });
  expect(response.ok(), await response.text()).toBeTruthy();
  return (await response.json()).data;
}
async function setup(page: Page, browser: Browser) {
  await login(page.request, "buyer@vcraft.local");
  const maker = await browser.newContext({ baseURL: origin });
  await login(maker.request, "artisan1@vcraft.local");
  const quote = await post(page.request, "quotes", {
    title: `P4 — cốc hội nghị ${crypto.randomUUID()}`,
    categoryId: "cat-0",
    specifications: "Cốc gốm 300 ml, men sáng, đóng hộp riêng.",
    quantity: 100,
    unit: "chiếc",
    deliveryDate: day(30),
    biddingDeadline: day(7),
    destination: "Hà Nội — địa chỉ kiểm thử",
    contactName: "Người mua kiểm thử",
    contactPhone: "0900000000",
  });
  await post(page.request, `quotes/${quote.id}/submit`);
  const bid = await post(maker.request, `quotes/${quote.id}/bid`, {
    quantity: 100,
    unitPrice: 75000,
    completionDate: day(20),
    notes: "Giá và mẫu ban đầu.",
  });
  await page.goto(`/tai-khoan/yeu-cau-bao-gia/${quote.id}`);
  await page.getByLabel("Phân bổ cho Gốm Nhà Lâm", { exact: true }).fill("100");
  return { quote, maker, bid };
}
const review = (page: Page) =>
  page.getByRole("dialog", { name: "Xác nhận cam kết đặt hàng" });
const confirm = (page: Page) =>
  review(page).getByRole("button", { name: "Xác nhận", exact: true });

test("a stale acceptance refreshes terms, preserves quantities and requires a new review", async ({
  page,
  browser,
}) => {
  const { quote, maker, bid } = await setup(page, browser);
  await page.getByRole("button", { name: "Xem & chốt phân bổ" }).click();
  await expect(review(page)).toContainText("7.500.000");
  await post(maker.request, `quotes/${quote.id}/bid`, {
    quantity: 100,
    unitPrice: 80000,
    completionDate: day(21),
    notes: "Điều kiện mới cần duyệt lại.",
    version: bid.version,
  });
  const attempts: any[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith(`/quotes/${quote.id}/accept`))
      attempts.push(request.postDataJSON());
  });
  await confirm(page).click();
  await expect(review(page).getByRole("alert").first()).toBeVisible();
  await expect(confirm(page)).toBeDisabled();
  await expect(review(page)).toContainText("7.500.000");
  await expect(review(page)).not.toContainText("8.000.000");
  await review(page)
    .getByRole("button", { name: "Quay lại", exact: true })
    .click();
  await expect(
    page.getByLabel("Phân bổ cho Gốm Nhà Lâm", { exact: true }),
  ).toHaveValue("100");
  await expect(page.getByRole("table")).toContainText(
    "Điều kiện mới cần duyệt lại.",
  );
  await page.getByRole("button", { name: "Xem & chốt phân bổ" }).click();
  await expect(review(page)).toContainText("8.000.000");
  await confirm(page).click();
  await expect(page.locator(".page-title")).toContainText("Đã chốt phân bổ");
  expect(attempts).toHaveLength(2);
  expect(attempts[1].idempotencyKey).not.toBe(attempts[0].idempotencyKey);
  const result = (
    await (await page.request.get(`/api/v1/quotes/${quote.id}`)).json()
  ).data;
  expect(result.allocations).toHaveLength(1);
  expect(result.allocations[0].unitPrice).toBe(80000);
  expect(result.allocations[0].conditions).toBe("Điều kiện mới cần duyệt lại.");
  await maker.close();
});

test("a committed acceptance with a lost response retries the exact intent without duplication", async ({
  page,
  browser,
}) => {
  const { quote, maker } = await setup(page, browser);
  let lost = false;
  let loseReconciliation = true;
  const attempts: any[] = [];
  await page.route(`**/api/v1/quotes/${quote.id}/accept`, async (route) => {
    attempts.push(route.request().postDataJSON());
    if (!lost) {
      lost = true;
      const response = await route.fetch();
      expect(response.ok()).toBeTruthy();
      await route.abort("failed");
    } else await route.continue();
  });
  await page.route(`**/api/v1/quotes/${quote.id}`, async (route) => {
    if (lost && loseReconciliation) {
      loseReconciliation = false;
      await route.abort("failed");
    } else await route.continue();
  });
  await page.getByRole("button", { name: "Xem & chốt phân bổ" }).click();
  await confirm(page).click();
  await expect(review(page).getByRole("alert")).toContainText(
    "Chưa xác định được kết quả",
  );
  await expect(confirm(page)).toBeEnabled();
  await confirm(page).click();
  await expect(page.locator(".page-title")).toContainText("Đã chốt phân bổ");
  expect(attempts).toHaveLength(2);
  expect(attempts[1]).toEqual(attempts[0]);
  const result = (
    await (await page.request.get(`/api/v1/quotes/${quote.id}`)).json()
  ).data;
  expect(result.allocations).toHaveLength(1);
  expect(result.allocations[0].quantity).toBe(100);
  expect(result.acceptanceKey).toBe(attempts[0].idempotencyKey);
  await maker.close();
});

test("background refresh cannot silently replace the terms in an open confirmation", async ({
  page,
  browser,
}) => {
  const { quote, maker, bid } = await setup(page, browser);
  await page.getByRole("button", { name: "Xem & chốt phân bổ" }).click();
  await post(maker.request, `quotes/${quote.id}/bid`, {
    quantity: 100,
    unitPrice: 90000,
    completionDate: day(20),
    notes: "Giá mới từ tab khác.",
    version: bid.version,
  });
  await page.clock.install();
  await page.clock.fastForward(16000);
  await page.evaluate(() =>
    window.dispatchEvent(new Event("visibilitychange")),
  );
  await expect(review(page).getByRole("alert")).toContainText(
    "Thông tin mới khác",
  );
  await expect(review(page)).toContainText("7.500.000");
  await expect(confirm(page)).toBeDisabled();
  expect(
    (await (await page.request.get(`/api/v1/quotes/${quote.id}`)).json()).data
      .status,
  ).toBe("BIDDING");
  await page.keyboard.press("Escape");
  await maker.close();
});

test("temporary quote refresh failures retain allocation input and offer recovery", async ({
  page,
  browser,
}) => {
  const { quote, maker } = await setup(page, browser);
  let unavailable = true;
  await page.route(`**/api/v1/quotes/${quote.id}`, async (route) =>
    unavailable
      ? route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({
            error: { message: "Máy chủ tạm thời chưa sẵn sàng." },
          }),
        })
      : route.continue(),
  );
  await page
    .getByRole("button", { name: "Cập nhật yêu cầu", exact: true })
    .click();
  await expect(
    page.locator(".workspace-main").getByRole("alert"),
  ).toContainText("Số lượng đã chọn được giữ lại");
  await expect(
    page.getByLabel("Phân bổ cho Gốm Nhà Lâm", { exact: true }),
  ).toHaveValue("100");
  await page.screenshot({
    path: "test-results/phase4-refresh-error.png",
    fullPage: true,
  });
  unavailable = false;
  await page
    .getByRole("button", { name: "Cập nhật yêu cầu", exact: true })
    .click();
  await expect(page.locator(".workspace-main").getByRole("alert")).toHaveCount(
    0,
  );
  await expect(
    page.getByLabel("Phân bổ cho Gốm Nhà Lâm", { exact: true }),
  ).toHaveValue("100");
  await maker.close();
});

test("a known successful acceptance remains visible when its follow-up read fails", async ({
  page,
  browser,
}) => {
  const { quote, maker } = await setup(page, browser);
  let committed = false;
  await page.route(`**/api/v1/quotes/${quote.id}/accept`, async (route) => {
    const response = await route.fetch();
    expect(response.ok()).toBeTruthy();
    expect((await response.json()).data.allocations).toHaveLength(1);
    committed = true;
    await route.fulfill({ response });
  });
  await page.route(`**/api/v1/quotes/${quote.id}`, async (route) =>
    committed
      ? route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({
            error: { message: "Chưa tải được cập nhật." },
          }),
        })
      : route.continue(),
  );
  await page.getByRole("button", { name: "Xem & chốt phân bổ" }).click();
  await confirm(page).click();
  await expect(page.locator(".page-title")).toContainText("Đã chốt phân bổ");
  await expect(
    page.getByRole("region", { name: "So sánh báo giá" }),
  ).toHaveCount(0);
  await expect(page.locator(".allocation-card")).toHaveCount(1);
  await expect(page.locator(".allocation-card")).toContainText("Gốm Nhà Lâm");
  await maker.close();
});

test("an expired confirmation session offers sign-in and blocks another confirmation", async ({
  page,
  browser,
}) => {
  const { quote, maker } = await setup(page, browser);
  await page.route(`**/api/v1/quotes/${quote.id}/accept`, (route) =>
    route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({
        error: { message: "Vui lòng đăng nhập để tiếp tục." },
      }),
    }),
  );
  await page.getByRole("button", { name: "Xem & chốt phân bổ" }).click();
  await confirm(page).click();
  await expect(
    review(page).getByRole("link", { name: "Đăng nhập lại" }),
  ).toBeVisible();
  await expect(confirm(page)).toBeDisabled();
  expect(
    (await (await page.request.get(`/api/v1/quotes/${quote.id}`)).json()).data
      .status,
  ).toBe("BIDDING");
  await page.keyboard.press("Escape");
  await maker.close();
});

test("an ineligible workshop selection can be cleared without losing the comparison", async ({
  page,
  browser,
}) => {
  const { quote, maker } = await setup(page, browser);
  const latest = (
    await (await page.request.get(`/api/v1/quotes/${quote.id}`)).json()
  ).data;
  latest.bids[0].workshop.status = "SUSPENDED";
  await page.route(`**/api/v1/quotes/${quote.id}`, (route) =>
    route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ data: latest }),
    }),
  );
  await page
    .getByRole("button", { name: "Cập nhật yêu cầu", exact: true })
    .click();
  const field = page.getByLabel("Phân bổ cho Gốm Nhà Lâm", { exact: true });
  await expect(field).toBeDisabled();
  await expect(field).toHaveValue("100");
  await page
    .getByRole("button", { name: "Bỏ phân bổ cho Gốm Nhà Lâm", exact: true })
    .click();
  await expect(field).toHaveValue("0");
  await expect(page.locator(".allocation-dock")).toContainText("0 / 100");
  await expect(
    page.getByRole("button", { name: "Xem & chốt phân bổ" }),
  ).toBeDisabled();
  await maker.close();
});

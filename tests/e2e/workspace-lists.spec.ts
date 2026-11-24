import { test, expect, type Page } from "@playwright/test";

const origin = process.env.APP_URL || "http://localhost:3017";
const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString();

async function login(page: Page, email: string) {
  let response = await page.request.post("/api/auth/sign-in/email", {
    headers: { Origin: origin },
    data: { email, password: "GomViet2026!" },
  });
  if (response.status() === 429) {
    await new Promise((resolve) => setTimeout(resolve, 11000));
    response = await page.request.post("/api/auth/sign-in/email", {
      headers: { Origin: origin },
      data: { email, password: "GomViet2026!" },
    });
  }
  expect(response.ok(), await response.text()).toBeTruthy();
}

async function capture(page: Page, name: string, widths = [390, 768, 1440]) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
      `${name} overflow at ${width}`,
    ).toBe(false);
    await page.screenshot({
      path: `test-results/phase2-${name}-${width}.png`,
      fullPage: true,
    });
  }
}

test("buyer request filters page through all records and survive history navigation", async ({
  page,
}) => {
  await login(page, "buyer@vcraft.local");
  const prefix = `P2-LIST-${Date.now()}`;
  for (let i = 0; i < 21; i++) {
    const response = await page.request.post("/api/v1/quotes", {
      headers: { Origin: origin },
      data: {
        title: `${prefix} — cốc hội nghị ${String(i).padStart(2, "0")}`,
        categoryId: "cat-0",
        quantity: 100,
        unit: "chiếc",
        specifications:
          "Cốc gốm 300 ml, men sáng, đóng hộp riêng. Dữ liệu kiểm thử.",
        biddingDeadline: day(7),
        deliveryDate: day(30),
        destination: "Hà Nội — địa chỉ kiểm thử",
        contactName: "Người mua kiểm thử",
        contactPhone: "0900000000",
      },
    });
    expect(response.ok(), await response.text()).toBeTruthy();
  }
  await page.goto("/tai-khoan/yeu-cau-bao-gia");
  const toolbar = page.getByRole("search", { name: "Lọc danh sách" });
  await toolbar.getByLabel("Tìm kiếm").fill(prefix);
  await toolbar.getByLabel("Trạng thái").selectOption("DRAFT");
  await toolbar.getByLabel("Sắp xếp").selectOption("oldest");
  await toolbar
    .getByRole("button", { name: "Lọc danh sách", exact: true })
    .click();
  await expect(page.locator(".list-result-count")).toHaveText(
    "21 kết quả · Trang 1 / 3",
  );
  await expect(page.locator(".request-row")).toHaveCount(10);
  const firstIds = await page
    .locator(".request-row")
    .evaluateAll((rows) => rows.map((row) => row.getAttribute("href")));
  await page.getByRole("link", { name: "Trang sau", exact: true }).click();
  await expect(page.locator(".list-result-count")).toHaveText(
    "21 kết quả · Trang 2 / 3",
  );
  await expect(page.locator(".list-result-count")).toBeFocused();
  await expect(page.locator(".request-row")).toHaveCount(10);
  const secondIds = await page
    .locator(".request-row")
    .evaluateAll((rows) => rows.map((row) => row.getAttribute("href")));
  expect(secondIds.every((id) => !firstIds.includes(id))).toBe(true);
  await capture(page, "buyer-pagination");
  await page.getByRole("link", { name: "Trang sau", exact: true }).click();
  await expect(page.locator(".list-result-count")).toHaveText(
    "21 kết quả · Trang 3 / 3",
  );
  await expect(page.locator(".request-row")).toHaveCount(1);
  await page.locator(".request-row").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(prefix);
  await page.goBack();
  await expect(page).toHaveURL(
    new RegExp(`search=${prefix}.*status=DRAFT.*sort=oldest.*page=3`),
  );
  await expect(page.locator(".list-result-count")).toHaveText(
    "21 kết quả · Trang 3 / 3",
  );
  await expect(
    page.getByRole("search", { name: "Lọc danh sách" }).getByLabel("Tìm kiếm"),
  ).toHaveValue(prefix);
  await expect(
    page
      .getByRole("search", { name: "Lọc danh sách" })
      .getByLabel("Trạng thái"),
  ).toHaveValue("DRAFT");
  await page.goto("/tai-khoan/yeu-cau-bao-gia?status=APPROVED");
  const error = page.locator(".notice.error");
  await expect(error).toContainText("Bộ lọc không hợp lệ.");
  await error.getByRole("link", { name: "Đặt lại bộ lọc" }).click();
  await expect(page.locator(".list-result-count")).toBeVisible();
  await expect(error).toHaveCount(0);
});

test("artisan overview opens the selected actionable invitation in one tap", async ({
  page,
}) => {
  await login(page, "artisan1@vcraft.local");
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/nghe-nhan");
  const preview = page.locator("a.task-preview").first();
  await expect(preview).toBeVisible();
  const title = await preview.getByRole("heading").innerText();
  const href = (await preview.getAttribute("href"))!;
  expect(href).toContain("status=open&invitation=");
  await preview.click();
  await expect(page).toHaveURL(
    new RegExp(
      `invitation=${new URL(href, origin).searchParams.get("invitation")}`,
    ),
  );
  const invitation = page
    .locator(".invitation-row")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
  await expect(invitation.locator("details")).toHaveAttribute("open", "");
  await expect(invitation.locator(".quote-brief")).toBeVisible();
  await expect(
    invitation.getByRole("button", { name: /Gửi báo giá|Cập nhật báo giá/ }),
  ).toBeVisible();
  await capture(page, "artisan-invitation");
});

test("admin application review defaults to pending and can show all statuses", async ({
  page,
}) => {
  await login(page, "admin@vcraft.local");
  await page.goto("/quan-tri/nghe-nhan");
  const toolbar = page.getByRole("search", { name: "Lọc danh sách" });
  await expect(toolbar.getByLabel("Trạng thái")).toHaveValue("PENDING");
  const panels = page.locator(".workspace-list-view section.panel");
  await expect(panels.first()).toBeVisible();
  const statuses = await panels.locator(":scope > .badge").allTextContents();
  expect(statuses.length).toBeGreaterThan(0);
  expect(statuses.every((status) => status === "Chờ duyệt")).toBe(true);
  await panels.first().locator("summary").click();
  await expect(
    panels.first().getByRole("button", { name: "Lưu quyết định" }),
  ).toBeVisible();
  await capture(page, "admin-pending");
  await toolbar.getByLabel("Trạng thái").selectOption("all");
  await toolbar
    .getByRole("button", { name: "Lọc danh sách", exact: true })
    .click();
  await expect(page).toHaveURL(/status=all/);
  await expect(
    page.locator(".workspace-list-view .status-APPROVED").first(),
  ).toBeVisible();
});

test("comparison precedes the brief and prevents invalid allocation before confirmation", async ({
  page,
}) => {
  await login(page, "buyer@vcraft.local");
  const response = await page.request.get("/api/v1/quotes/demo-bidding");
  expect(response.ok()).toBeTruthy();
  const quote = (await response.json()).data;
  expect(quote.quantity).toBe(5000);
  await page.goto("/tai-khoan/yeu-cau-bao-gia/demo-bidding");
  const comparison = page.getByRole("region", { name: "So sánh báo giá" });
  await expect(
    comparison.getByRole("table", { name: "Báo giá của các xưởng" }),
  ).toBeVisible();
  expect(
    await comparison.evaluate((node) => {
      const brief = [...document.querySelectorAll("summary")].find(
        (el) => el.textContent?.trim() === "Thông tin đặt hàng",
      )!;
      return !!(
        node.compareDocumentPosition(brief) & Node.DOCUMENT_POSITION_FOLLOWING
      );
    }),
  ).toBe(true);
  const confirm = comparison.getByRole("button", {
    name: "Xem & chốt phân bổ",
  });
  await expect(confirm).toBeDisabled();
  const first = quote.bids[0];
  const quantity = comparison.getByLabel(`Phân bổ cho ${first.workshop.name}`, {
    exact: true,
  });
  await quantity.fill(String(first.quantity + 1));
  await expect(quantity).toHaveAttribute("aria-invalid", "true");
  await expect(quantity.locator("xpath=..").getByRole("alert")).toContainText(
    `Xưởng chỉ chào tối đa ${first.quantity.toLocaleString("vi-VN")}`,
  );
  await expect(confirm).toBeDisabled();
  for (const bid of quote.bids)
    await comparison
      .getByLabel(`Phân bổ cho ${bid.workshop.name}`, { exact: true })
      .fill(String(bid.quantity));
  await expect(comparison.locator(".allocation-dock")).toContainText(
    "5.000 / 5.000",
  );
  await expect(confirm).toBeEnabled();
  await capture(page, "comparison");
  expect(
    (await (await page.request.get("/api/v1/quotes/demo-bidding")).json()).data
      .status,
  ).toBe("BIDDING");
});

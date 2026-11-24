import { expect, test } from "@playwright/test";

test("mobile catalog exposes removable filters while collapsed and restores URL state", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const original =
    "/san-pham?q=" +
    encodeURIComponent("cốc") +
    "&category=cat-0&workshop=workshop-0&maxPrice=100000&sort=name&page=3";
  await page.goto(original);
  const disclosure = page.locator("details.catalog-filters");
  await expect(disclosure).not.toHaveAttribute("open", "");
  await expect(disclosure.locator("summary")).toContainText("4 đang áp dụng");
  const active = page.getByRole("navigation", { name: "Bộ lọc đang áp dụng" });
  await expect(active.getByRole("link")).toHaveCount(4);
  await expect(
    active.getByRole("link", { name: /^Bỏ bộ lọc Danh mục:/ }),
  ).toContainText("Cốc & ly");
  await expect(
    active.getByRole("link", { name: /^Bỏ bộ lọc Xưởng:/ }),
  ).toContainText("Gốm Nhà Lâm");
  await expect(
    page.getByLabel("Tìm sản phẩm", { exact: true }),
  ).not.toBeVisible();
  await active.getByRole("link", { name: /^Bỏ bộ lọc Xưởng:/ }).click();
  await expect(page).toHaveURL(
    (url) =>
      !url.searchParams.has("workshop") &&
      !url.searchParams.has("page") &&
      url.searchParams.get("sort") === "name" &&
      url.searchParams.get("category") === "cat-0" &&
      url.searchParams.get("maxPrice") === "100000" &&
      url.searchParams.get("q") === "cốc",
  );
  await expect(active.getByRole("link")).toHaveCount(3);
  await expect(page.locator(".product-card").first()).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(
    (url) =>
      url.searchParams.get("workshop") === "workshop-0" &&
      url.searchParams.get("page") === "3",
  );
  await expect(active.getByRole("link")).toHaveCount(4);
  await disclosure.locator("summary").click();
  await expect(
    page.getByRole("combobox", { name: "Xưởng", exact: true }),
  ).toHaveValue("workshop-0");
  await expect(page.getByLabel("Tìm sản phẩm", { exact: true })).toHaveValue(
    "cốc",
  );
  await expect(
    page.getByRole("combobox", { name: "Sắp xếp", exact: true }),
  ).toHaveValue("name");
  await page.getByLabel("Giá tham khảo tối đa", { exact: true }).fill("200000");
  await page.getByRole("button", { name: "Tìm gốm", exact: true }).click();
  await expect(page).toHaveURL(
    (url) =>
      !url.searchParams.has("page") &&
      url.searchParams.get("maxPrice") === "200000" &&
      url.searchParams.get("sort") === "name" &&
      url.searchParams.get("workshop") === "workshop-0",
  );
  await expect(disclosure).not.toHaveAttribute("open", "");
  await page
    .getByRole("link", { name: "Xóa tất cả bộ lọc", exact: true })
    .click();
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === "/san-pham" &&
      url.searchParams.size === 1 &&
      url.searchParams.get("sort") === "name",
  );
  await expect(active).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Xóa tất cả bộ lọc", exact: true }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth + 1,
    ),
  ).toBe(false);
});

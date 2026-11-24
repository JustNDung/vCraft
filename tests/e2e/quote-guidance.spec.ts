import { test, expect } from "@playwright/test";
import { vietnamInputDateTime } from "../../src/lib/format";

test("quotation steps preserve input, filter references and explain timing/budget errors", async ({
  page,
}) => {
  const origin = process.env.APP_URL || "http://localhost:3017";
  const login = await page.request.post("/api/auth/sign-in/email", {
    data: { email: "buyer@vcraft.local", password: "GomViet2026!" },
    headers: { Origin: origin },
  });
  expect(login.ok()).toBeTruthy();
  const data = (await (await page.request.get("/api/v1/workspace")).json())
    .data;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tai-khoan/yeu-cau-bao-gia/moi?product=product-0");
  const product = page.getByLabel("Sản phẩm tham chiếu");
  await expect(product).toHaveValue("product-0");
  const first = data.referenceProducts.find((p: any) => p.id === "product-0");
  await expect(page.getByLabel("Loại sản phẩm")).toHaveValue(first.categoryId);
  await expect(page.getByLabel("Xưởng ưu tiên")).toHaveValue(first.workshopId);
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await expect(page.getByLabel("Tên yêu cầu")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(page.getByLabel("Tên yêu cầu")).toBeFocused();
  await page.getByLabel("Tên yêu cầu").fill("Cốc gốm thử nghiệm có hướng dẫn");
  await page
    .getByLabel("Quy cách, chất liệu, kích thước")
    .fill("Cốc gốm 300 ml, men sáng, đóng hộp riêng.");
  const other = data.categories.find(
    (c: any) => c.active && c.id !== first.categoryId,
  );
  await page.getByLabel("Loại sản phẩm").selectOption(other.id);
  await expect(product).toHaveValue("");
  await expect(product.locator("option")).toHaveCount(
    1 +
      data.referenceProducts.filter((p: any) => p.categoryId === other.id)
        .length,
  );
  await expect(page.getByLabel("Xưởng ưu tiên").locator("option")).toHaveCount(
    1 +
      data.approvedWorkshops.filter((w: any) =>
        w.specialties.some((s: any) => s.categoryId === other.id),
      ).length,
  );
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await page.getByLabel("Hạn nhận báo giá").fill("1999-01-01T10:00");
  await page.getByLabel("Ngày cần giao").fill("1998-01-01");
  await page.getByLabel("Địa điểm giao hàng").fill("Hà Nội, địa chỉ minh họa");
  await page.getByLabel("Ngân sách tối thiểu (VND)").fill("1000000");
  await page.getByLabel("Ngân sách tối đa (VND)").fill("500000");
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  for (const label of [
    "Hạn nhận báo giá",
    "Ngày cần giao",
    "Ngân sách tối đa (VND)",
  ]) {
    const input = page.getByLabel(label);
    await expect(input).toHaveAttribute("aria-invalid", "true");
    const ids = (await input.getAttribute("aria-describedby"))!.split(" ");
    expect(ids.some((id) => id.endsWith("-error"))).toBe(true);
  }
  await page.screenshot({
    path: "test-results/quote-timing-errors-390.png",
    fullPage: true,
  });
  await page
    .getByLabel("Hạn nhận báo giá")
    .fill(vietnamInputDateTime(new Date(Date.now() + 7 * 86400000)));
  await page
    .getByLabel("Ngày cần giao")
    .fill(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  await page.getByLabel("Ngân sách tối đa (VND)").fill("2000000");
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Liên hệ & ảnh", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Quay lại", exact: true }).click();
  await expect(page.getByLabel("Địa điểm giao hàng")).toHaveValue(
    "Hà Nội, địa chỉ minh họa",
  );
  await page.getByRole("button", { name: "Quay lại", exact: true }).click();
  await expect(page.getByLabel("Tên yêu cầu")).toHaveValue(
    "Cốc gốm thử nghiệm có hướng dẫn",
  );
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
    ).toBe(false);
    await page.screenshot({
      path: `test-results/quote-step1-${width}.png`,
      fullPage: true,
    });
  }
});

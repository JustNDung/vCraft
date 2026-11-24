import { expect, test } from "@playwright/test";

test("exhibition gallery supports keyboard selection, larger inspection and focus return", async ({
  page,
}) => {
  await page.goto("/san-pham/coc-ly-1");
  const title = await page.getByRole("heading", { level: 1 }).innerText();
  const gallery = page.getByRole("region", {
    name: `Bộ ảnh ${title}`,
    exact: true,
  });
  const thumbnails = gallery
    .getByRole("group", { name: `Chọn ảnh của ${title}`, exact: true })
    .getByRole("button");
  const count = await thumbnails.count();
  expect(count).toBeGreaterThan(1);
  await expect(thumbnails.first()).toHaveAttribute("aria-pressed", "true");
  const firstImage = gallery.locator("figure").first().getByRole("img");
  const firstSource = await firstImage.getAttribute("src");
  await thumbnails.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(thumbnails.nth(1)).toBeFocused();
  await expect(thumbnails.nth(1)).toHaveAttribute("aria-pressed", "true");
  await expect(firstImage).not.toHaveAttribute("src", firstSource!);
  await page.keyboard.press("End");
  await expect(thumbnails.last()).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Home");
  await expect(thumbnails.first()).toHaveAttribute("aria-pressed", "true");
  const opener = gallery.getByRole("button", {
    name: `Mở ảnh lớn 1 của ${title}`,
    exact: true,
  });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: title, exact: true });
  await expect(dialog).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
  await expect(
    dialog.getByRole("button", { name: "Đóng ảnh", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(dialog.locator("figcaption")).toContainText(`Ảnh 2 / ${count}`);
  await dialog.getByRole("button", { name: "Ảnh trước", exact: true }).click();
  await expect(dialog.locator("figcaption")).toContainText(`Ảnh 1 / ${count}`);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await opener.click();
    await expect(dialog).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
    ).toBe(false);
    expect(
      await dialog.evaluate((el) => el.scrollWidth > el.clientWidth + 1),
    ).toBe(false);
    await page.screenshot({ path: `test-results/phase3-gallery-${width}.png` });
    await dialog.getByRole("button", { name: "Đóng ảnh", exact: true }).click();
    await expect(opener).toBeFocused();
  }
});

test("single evidence photos have no redundant thumbnail strip and can be inspected", async ({
  page,
}) => {
  await page.goto("/truy-xuat/bat-trang-demo-1");
  const gallery = page.locator(".timeline .gallery").first();
  await expect(gallery).toBeVisible();
  await expect(gallery.getByRole("group")).toHaveCount(0);
  await gallery.getByRole("button", { name: /^Mở ảnh lớn/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Ảnh tiếp", exact: true }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
});

test("a failed gallery image offers a retry without losing the selected object", async ({
  page,
}) => {
  let blocked = false;
  await page.route("**/api/v1/media/**", async (route) => {
    if (!blocked && !new URL(route.request().url()).searchParams.has("thumb")) {
      blocked = true;
      await route.fulfill({ status: 503, body: "Temporarily unavailable" });
    } else await route.continue();
  });
  await page.goto("/san-pham/coc-ly-1");
  const gallery = page.getByRole("region", { name: /^Bộ ảnh/ }).first();
  await expect(gallery.getByRole("alert")).toContainText("Chưa tải được ảnh");
  await gallery
    .getByRole("button", { name: "Tải lại ảnh", exact: true })
    .click();
  await expect(gallery.getByRole("alert")).toHaveCount(0);
  const image = gallery.locator("figure").first().getByRole("img");
  await expect(image).toHaveAttribute("src", /\?retry=1$/);
  await expect
    .poll(() =>
      image.evaluate((element) => (element as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
});

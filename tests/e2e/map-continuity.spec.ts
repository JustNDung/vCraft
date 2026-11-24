import { test, expect } from "@playwright/test";

test("workshop map selection and viewport survive the minute refresh", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install({ time: new Date("2026-11-24T03:00:00Z") });
  await page.goto("/ban-do?workshop=workshop-0");
  const canvas = page.locator(".map-canvas");
  const selected = page.locator(
    '.map-list article[data-workshop-id="workshop-0"]',
  );
  await expect(selected).toHaveClass("selected");
  await expect(page.locator(".leaflet-popup")).toContainText("Gốm Nhà Lâm");
  const pane = canvas.locator(".leaflet-map-pane");
  const initialTransform = await pane.getAttribute("style");
  const initialId = await canvas.evaluate(
    (node) => (node as HTMLElement & { _leaflet_id?: number })._leaflet_id,
  );
  await page.clock.fastForward(61000);
  await expect(page.locator(".leaflet-popup")).toContainText("Gốm Nhà Lâm");
  await expect(selected).toHaveClass("selected");
  await expect(pane).toHaveAttribute("style", initialTransform!);
  expect(
    await canvas.evaluate(
      (node) => (node as HTMLElement & { _leaflet_id?: number })._leaflet_id,
    ),
  ).toBe(initialId);
  await page.getByRole("checkbox", { name: "Đón khách", exact: true }).check();
  await expect(page.locator(".leaflet-popup")).toContainText("Gốm Nhà Lâm");
  expect(
    await canvas.evaluate(
      (node) => (node as HTMLElement & { _leaflet_id?: number })._leaflet_id,
    ),
  ).toBe(initialId);
});

test("filters clear a hidden workshop selection without recreating the map", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ban-do?workshop=workshop-1");
  await expect(page.locator(".leaflet-popup")).toContainText("Hiên Gốm");
  const canvas = page.locator(".map-canvas");
  const initialId = await canvas.evaluate(
    (node) => (node as HTMLElement & { _leaflet_id?: number })._leaflet_id,
  );
  await page.getByRole("checkbox", { name: "Đón khách", exact: true }).check();
  await expect(page.locator(".map-list article.selected")).toHaveCount(0);
  await expect(page.locator(".leaflet-popup")).toHaveCount(0);
  await expect(
    page.locator('.map-list article[data-workshop-id="workshop-1"]'),
  ).toHaveCount(0);
  expect(
    await canvas.evaluate(
      (node) => (node as HTMLElement & { _leaflet_id?: number })._leaflet_id,
    ),
  ).toBe(initialId);
  await page
    .getByRole("checkbox", { name: "Đón khách", exact: true })
    .uncheck();
  await expect(
    page.locator('.map-list article[data-workshop-id="workshop-1"]'),
  ).toBeVisible();
  await expect(page.locator(".map-list article.selected")).toHaveCount(0);
});

test("workshop coordinate picker keeps its map and updates the latest form values", async ({
  page,
}) => {
  const origin = process.env.APP_URL || "http://localhost:3017";
  let login = await page.request.post("/api/auth/sign-in/email", {
    data: { email: "artisan1@vcraft.local", password: "GomViet2026!" },
    headers: { Origin: origin },
  });
  if (login.status() === 429) {
    await new Promise((resolve) => setTimeout(resolve, 11000));
    login = await page.request.post("/api/auth/sign-in/email", {
      data: { email: "artisan1@vcraft.local", password: "GomViet2026!" },
      headers: { Origin: origin },
    });
  }
  expect(login.ok(), await login.text()).toBeTruthy();
  await page.goto("/nghe-nhan/ho-so-xuong");
  const canvas = page.locator(".map-picker .map-canvas");
  await expect(canvas.locator(".leaflet-marker-icon")).toBeVisible();
  const initialId = await canvas.evaluate(
    (node) => (node as HTMLElement & { _leaflet_id?: number })._leaflet_id,
  );
  await page.getByLabel("Vĩ độ", { exact: true }).fill("20.98");
  await page.getByLabel("Kinh độ", { exact: true }).fill("105.915");
  expect(
    await canvas.evaluate(
      (node) => (node as HTMLElement & { _leaflet_id?: number })._leaflet_id,
    ),
  ).toBe(initialId);
  const bounds = (await canvas.boundingBox())!;
  await canvas.click({
    position: { x: bounds.width * 0.75, y: bounds.height * 0.5 },
  });
  await expect
    .poll(async () =>
      Number(await page.getByLabel("Kinh độ", { exact: true }).inputValue()),
    )
    .toBeGreaterThan(105.915);
  expect(
    await canvas.evaluate(
      (node) => (node as HTMLElement & { _leaflet_id?: number })._leaflet_id,
    ),
  ).toBe(initialId);
});

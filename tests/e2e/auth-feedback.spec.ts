import { expect, test } from "@playwright/test";

test("registration explains invalid fields and focuses the first correction", async ({
  page,
}) => {
  let submissions = 0;
  await page.route("**/api/auth/sign-up/email", async (route) => {
    submissions++;
    await route.fulfill({
      status: 500,
      json: { message: "Unexpected submission" },
    });
  });
  await page.goto("/dang-ky");
  const name = page.getByRole("textbox", { name: "Họ và tên", exact: true });
  const email = page.getByRole("textbox", { name: "Email", exact: true });
  await name.fill("A");
  await email.fill("buyer@example.com");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("MatKhauDemo123!");
  await page
    .getByRole("button", { name: "Tạo tài khoản", exact: true })
    .click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute("aria-invalid", "true");
  const nameErrorId = await name.getAttribute("aria-describedby");
  expect(nameErrorId).toBeTruthy();
  await expect(page.locator(`[id="${nameErrorId}"]`)).toHaveText(
    "Họ tên cần ít nhất 2 ký tự.",
  );
  expect(submissions).toBe(0);

  await name.fill("Nguyễn An");
  await email.fill("khong-phai-email");
  await page
    .getByRole("button", { name: "Tạo tài khoản", exact: true })
    .click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(
    page.getByText("Nhập email hợp lệ, ví dụ ten@example.com.", {
      exact: true,
    }),
  ).toBeVisible();
  expect(submissions).toBe(0);
});

test("login distinguishes rate limits, service errors and lost connections without clearing input", async ({
  page,
}) => {
  let failure: "limited" | "server" | "offline" = "limited";
  await page.route("**/api/auth/sign-in/email", async (route) => {
    if (failure === "offline") return route.abort("internetdisconnected");
    await route.fulfill({
      status: failure === "limited" ? 429 : 503,
      json:
        failure === "limited"
          ? { code: "TOO_MANY_REQUESTS", message: "Too many requests" }
          : { code: "INTERNAL_SERVER_ERROR", message: "Service unavailable" },
    });
  });
  await page.goto("/dang-nhap");
  const email = page.getByRole("textbox", { name: "Email", exact: true });
  const password = page.getByLabel("Mật khẩu", { exact: true });
  const submit = page.getByRole("button", { name: "Đăng nhập", exact: true });
  await email.fill("buyer@example.com");
  await password.fill("MatKhauDemo123!");
  await submit.click();
  await expect(page.locator(".auth-panel [role=alert]")).toContainText(
    "đợi khoảng một phút",
  );
  await expect(page.locator(".auth-panel [role=alert]")).toBeFocused();
  await expect(email).toHaveValue("buyer@example.com");
  await expect(password).toHaveValue("MatKhauDemo123!");

  failure = "server";
  await submit.click();
  await expect(page.locator(".auth-panel [role=alert]")).toContainText(
    "Máy chủ đang gặp sự cố",
  );

  failure = "offline";
  await submit.click();
  await expect(page.locator(".auth-panel [role=alert]")).toContainText(
    "Không kết nối được máy chủ",
  );
  await expect(email).toHaveValue("buyer@example.com");
  await expect(password).toHaveValue("MatKhauDemo123!");
  await expect(submit).toBeEnabled();
});

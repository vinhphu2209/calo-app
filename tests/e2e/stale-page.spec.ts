import type { Page } from "@playwright/test";

import { addFood, closeDrawer, expect, test, typeQuantity, waitForKeptPage } from "./fixtures";

const total = (page: Page) => page.getByTestId("kcal-total");

async function log(page: Page, quantity: string): Promise<void> {
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Ức gà", quantity, "Đã ăn");
  await closeDrawer(page);
}

async function waitUntilSent(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(
        () => Object.keys(localStorage).filter((key) => key.startsWith("pending-day:")).length,
      ),
    )
    .toBe(0);
}

test("opened offline, the page has what was logged after it was kept", async ({
  signedInPage: page,
  context,
}) => {
  await waitForKeptPage(page);
  await log(page, "2");
  await waitUntilSent(page);

  await context.setOffline(true);
  await page.goto("/");
  await expect(total(page)).toHaveText("320");
  await log(page, "1");
  await expect(total(page)).toHaveText("480");

  // The app sends it and loads the page again by itself.
  await context.setOffline(false);
  await waitUntilSent(page);
  await page.waitForLoadState("networkidle");
  // Only what the server has.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(total(page)).toHaveText("480");
});

test("a page opened offline is loaded again when the connection returns", async ({
  signedInPage: page,
  context,
  browser,
  user,
}) => {
  await waitForKeptPage(page);
  await context.setOffline(true);
  await page.goto("/");
  await expect(total(page)).toHaveText("0");

  // Logged on another phone in the meantime.
  const other = await (await browser.newContext()).newPage();
  await other.goto("/");
  await other.getByLabel("Email").fill(user.email);
  await other.getByLabel("Mật khẩu").fill(user.password);
  await other.getByRole("button", { name: "Đăng nhập" }).click();
  await log(other, "2");
  await waitUntilSent(other);
  await other.context().close();

  await context.setOffline(false);
  await expect(total(page)).toHaveText("320");
});

test("offline, another day is not shown as today", async ({ signedInPage: page, context }) => {
  await log(page, "2");
  await waitUntilSent(page);
  await page.goto("/");
  await waitForKeptPage(page);
  await context.setOffline(true);
  await page.getByRole("link", { name: "Ngày trước" }).click();
  await expect(page.getByRole("heading", { name: "Hôm qua" })).toBeVisible();
  await expect(total(page)).toHaveText("0");
});

test("a change made after the session has ended asks to sign in, and is sent then", async ({
  signedInPage: page,
  context,
  user,
}) => {
  await waitForKeptPage(page);
  await context.clearCookies();
  await log(page, "2");
  await expect(page.getByText("Phiên đăng nhập đã hết hạn")).toBeVisible();
  await page.getByRole("link", { name: "đăng nhập lại" }).click();
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Mật khẩu").fill(user.password);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(total(page)).toHaveText("320");
  await waitUntilSent(page);
});

test("a quantity that is too large cannot be saved", async ({ signedInPage: page }) => {
  await page.getByRole("button", { name: "Thêm món" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Ức gà" }).click();
  await typeQuantity(page, "10001");
  await expect(dialog.getByText("Nhiều nhất 10.000")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Đã ăn" })).toBeDisabled();
});

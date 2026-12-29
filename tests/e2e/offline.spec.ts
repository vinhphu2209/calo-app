import type { Page } from "@playwright/test";

import { addFood, closeDrawer, expect, test } from "./fixtures";

/** The service worker has kept the Today page with its files. */
async function waitForKeptPage(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const kept = await caches.match("/", { cacheName: "home-v1" });
        return kept !== undefined && navigator.serviceWorker.controller !== null;
      }),
    )
    .toBe(true);
}

test("food logged without a connection is kept, and sent later", async ({
  signedInPage: page,
  context,
}) => {
  await waitForKeptPage(page);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Ức gà", "2", "Đã ăn");
  await closeDrawer(page);
  await expect(page.getByTestId("kcal-total")).toHaveText("320");
  await expect(page.getByText("1 thay đổi giữ trên máy")).toBeVisible();

  // Closed and opened again, still without a connection.
  await page.goto("/");
  await expect(page.getByTestId("kcal-total")).toHaveText("320");
  await page.goto("/foods");
  await expect(page.getByRole("heading", { name: "Không có mạng" })).toBeVisible();

  await context.setOffline(false);
  await page.goto("/");
  await expect(page.getByText("Đã gửi 1 thay đổi đang chờ")).toBeVisible();
  await expect(page.getByText(/giữ trên máy/)).toHaveCount(0);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByTestId("kcal-total")).toHaveText("320");
});

test("opened offline on the next day, the plan for that day is there", async ({
  signedInPage: page,
  context,
}) => {
  await page.getByRole("link", { name: "Ngày sau" }).click();
  await expect(page.getByRole("heading", { name: "Ngày mai" })).toBeVisible();
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Cơm trắng", "5", "Dự định");
  await closeDrawer(page);
  await expect(page.getByTestId("kcal-total")).toHaveText("650");
  await page.goto("/");
  await page.getByRole("heading", { name: "Hôm nay" }).waitFor();
  await waitForKeptPage(page);
  // The page that is kept now has the plan.
  await expect
    .poll(() =>
      page.evaluate(async () =>
        (await (await caches.match("/", { cacheName: "home-v1" }))?.text())?.includes(
          '\\"quantity\\":5',
        ),
      ),
    )
    .toBe(true);

  await context.setOffline(true);
  await page.clock.install({ time: Date.now() + 24 * 60 * 60 * 1000 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Hôm nay" })).toBeVisible();
  await expect(page.getByTestId("kcal-total")).toHaveText("650");
});

test("signing out deletes the kept page", async ({ signedInPage: page }) => {
  await waitForKeptPage(page);
  await page.getByRole("link", { name: "Thêm", exact: true }).click();
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect
    .poll(() => page.evaluate(async () => (await caches.keys()).includes("home-v1")))
    .toBe(false);
});

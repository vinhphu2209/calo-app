import type { Page } from "@playwright/test";

import { addFood, closeDrawer, expect, test, waitForKeptPage } from "./fixtures";

const total = (page: Page) => page.getByTestId("kcal-total");
const heading = (page: Page, name: string) => page.getByRole("heading", { name });

test("tomorrow is planned without a connection, and sent later", async ({
  signedInPage: page,
  context,
}) => {
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Ức gà", "2", "Đã ăn");
  await addFood(page, "Cơm trắng", "3", "Đã ăn");
  await closeDrawer(page);
  await expect(total(page)).toHaveText("710");
  await waitForKeptPage(page);

  await context.setOffline(true);
  await page.getByRole("link", { name: "Ngày sau" }).click();
  await expect(heading(page, "Ngày mai")).toBeVisible();
  await expect(total(page)).toHaveText("0");
  const copy = page.getByRole("button", { name: /^Ngày trước \(/ });
  await expect(copy).toContainText("2 món");
  await copy.click();
  await expect(total(page)).toHaveText("710");
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(total(page)).toHaveText("0");
  await copy.click();
  await expect(page.getByText("2 thay đổi giữ trên máy")).toBeVisible();

  // Opened again, and back to today.
  await page.reload();
  await expect(heading(page, "Ngày mai")).toBeVisible();
  await expect(total(page)).toHaveText("710");
  await expect(page.getByRole("checkbox", { name: "Đã ăn Ức gà" })).not.toBeChecked();
  await page.getByRole("link", { name: "Về hôm nay" }).click();
  await expect(heading(page, "Hôm nay")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Đã ăn Ức gà" })).toBeChecked();
  await page.getByRole("link", { name: "Ngày sau" }).click();
  await expect(heading(page, "Ngày mai")).toBeVisible();
  await page.getByRole("link", { name: "Hôm nay", exact: true }).click();
  await expect(heading(page, "Hôm nay")).toBeVisible();
  await page.getByRole("link", { name: "Ngày sau" }).click();
  await expect(heading(page, "Ngày mai")).toBeVisible();

  await context.setOffline(false);
  await expect(page.getByText(/giữ trên máy/)).toHaveCount(0);
  await page.waitForLoadState("networkidle");
  await expect(heading(page, "Ngày mai")).toBeVisible();
  // Only what the server has.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(heading(page, "Ngày mai")).toBeVisible();
  await expect(total(page)).toHaveText("710");
});

test("a day that the phone does not know is not shown as empty", async ({
  signedInPage: page,
  context,
}) => {
  await waitForKeptPage(page);
  await context.setOffline(true);
  await page.goto("/?day=2026-01-05");
  await expect(page.getByText("Máy chưa có dữ liệu của ngày này")).toBeVisible();
  await expect(page.getByRole("button", { name: "Thêm món" })).toHaveCount(0);

  await context.setOffline(false);
  await expect(page.getByRole("button", { name: "Thêm món" })).toBeVisible();
  await expect(page.getByText("Thứ 2, 5/1")).toBeVisible();
});

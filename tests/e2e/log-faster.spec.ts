import type { Page } from "@playwright/test";

import { addFood, closeDrawer, expect, openGoal, test, typeQuantity } from "./fixtures";

const total = (page: Page) => page.getByTestId("kcal-total");

test("a food is added again with one tap, and this can be undone", async ({
  signedInPage: page,
}) => {
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Ức gà", "1,5", "Đã ăn");
  await closeDrawer(page);
  await page.getByRole("link", { name: "Ngày sau" }).click();
  await expect(page.getByRole("heading", { name: "Ngày mai" })).toBeVisible();

  await page.getByRole("button", { name: "Thêm món" }).click();
  const quick = page.getByRole("button", { name: "Thêm nhanh Ức gà 1,5 lạng" });
  await quick.click();
  await expect(quick).toHaveCount(0);
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  // The list stays open.
  await quick.click();
  await closeDrawer(page);
  await expect(total(page)).toHaveText("240");
  // On a later day it is a plan.
  await expect(page.getByRole("checkbox", { name: "Đã ăn Ức gà" })).not.toBeChecked();
});

test("everything is marked as eaten at once, and a removed food comes back", async ({
  signedInPage: page,
}) => {
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Ức gà", "1", "Dự định");
  await addFood(page, "Cơm trắng", "2", "Dự định");
  await closeDrawer(page);
  const chicken = page.getByRole("checkbox", { name: "Đã ăn Ức gà" });
  const rice = page.getByRole("checkbox", { name: "Đã ăn Cơm trắng" });

  await page.getByRole("button", { name: "Đã ăn hết" }).click();
  await expect(chicken).toBeChecked();
  await expect(rice).toBeChecked();
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(chicken).not.toBeChecked();
  await expect(rice).not.toBeChecked();

  await page.getByRole("button", { name: "Đã ăn hết" }).click();
  await page.getByRole("button", { name: /^Cơm trắng/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Xóa", exact: true }).click();
  await expect(total(page)).toHaveText("160");
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(total(page)).toHaveText("420");
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(total(page)).toHaveText("420");
  await expect(rice).toBeChecked();
});

test("the keypad tells what is left and fills in what reaches the goal", async ({
  signedInPage: page,
}) => {
  await openGoal(page);
  await page.getByLabel("Năm sinh").fill(String(new Date().getFullYear() - 30));
  await page.getByLabel("Cao").fill("175");
  await page.getByLabel("Nặng (kg)", { exact: true }).fill("70");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();

  await page.getByRole("button", { name: "Thêm món" }).click();
  const dialog = page.getByRole("dialog");
  await addFood(page, "Cơm trắng", "12", "Đã ăn");
  await dialog.getByRole("button", { name: /^Ức gà/ }).click();
  await typeQuantity(page, "3");
  // The goals are 1,929 kcal and 140 g of protein: 12 × 130 + 3 × 160 is too much.
  await expect(dialog.getByText("Sau món này vượt 111 kcal, còn 14 g đạm")).toBeVisible();
  await dialog.getByRole("button", { name: "Vừa đủ calo: 2,3 lạng" }).click();
  await expect(dialog.getByText("Sau món này còn 1 kcal, còn 35 g đạm")).toBeVisible();
  await dialog.getByRole("button", { name: "Dự định" }).click();
  await closeDrawer(page);
  await expect(total(page)).toHaveText("1.928");
});

test("a deleted weight comes back", async ({ signedInPage: page }) => {
  await page.getByRole("link", { name: "Cân nặng" }).click();
  await page.getByLabel("Cân nặng (kg)").fill("70,5");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await page.getByRole("button", { name: /^Xóa cân nặng/ }).click();
  await expect(page.getByText("Chưa có lần cân nào.")).toBeVisible();
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(page.getByRole("list", { name: "Các lần cân" })).toContainText("70,5 kg");
});

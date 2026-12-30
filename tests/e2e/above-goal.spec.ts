import { addFood, closeDrawer, expect, openGoal, test } from "./fixtures";

test("planned food above the goal is expected to be too much, eaten food is", async ({
  signedInPage: page,
}) => {
  await openGoal(page);
  await page.getByLabel("Năm sinh").fill(String(new Date().getFullYear() - 30));
  await page.getByLabel("Cao").fill("175");
  await page.getByLabel("Nặng (kg)", { exact: true }).fill("70");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();

  // The goal is 1,929 kcal: 10 × 130 eaten and 5 × 160 planned.
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Cơm trắng", "10", "Đã ăn");
  await addFood(page, "Ức gà", "5", "Dự định");
  await closeDrawer(page);
  const summary = page.getByRole("region", { name: "Tổng trong ngày" });
  await expect(summary.getByText("Dự kiến vượt 171")).toBeVisible();
  await expect(summary.getByText("Đã ăn 1.300 kcal")).toBeVisible();
  await expect(summary.getByText("Dự định 800 kcal")).toBeVisible();
  await expect(summary.getByText("Mục tiêu")).toBeVisible();

  await page.getByRole("button", { name: /Tất cả chỉ số/ }).click();
  const kcalRow = page.getByRole("dialog").getByRole("listitem").filter({ hasText: /^Calo/ });
  await expect(kcalRow).toContainText("Dự kiến vượt");
  await closeDrawer(page);

  await page.getByRole("button", { name: "Đã ăn hết" }).click();
  await expect(summary.getByText("Vượt 171", { exact: true })).toBeVisible();
  await expect(summary.getByText(/^Dự định/)).toHaveCount(0);
});

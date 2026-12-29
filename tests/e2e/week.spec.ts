import { addFood, closeDrawer, expect, test } from "./fixtures";

test("the week shows each day, the average of days with food, and the foods", async ({
  signedInPage: page,
}) => {
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Ức gà", "2", "Đã ăn");
  await addFood(page, "Cơm trắng", "5", "Dự định");
  await closeDrawer(page);
  await expect(page.getByTestId("kcal-total")).toHaveText("970");

  await page.getByRole("link", { name: "Tuần", exact: true }).click();
  await expect(page.getByText("Trung bình tính trên 1 ngày có món.")).toBeVisible();
  // The day itself and the average.
  await expect(page.getByRole("row", { name: /^Calo/ }).getByText("970")).toHaveCount(2);
  // The table scrolls, not the page.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );

  await page.getByRole("button", { name: "Món ăn" }).click();
  await expect(page.getByRole("row", { name: /^Cơm trắng/ }).getByText("5")).toHaveCount(2);

  await page.getByRole("link", { name: "Tuần trước" }).click();
  await expect(page.getByText("Tuần này chưa có món nào.")).toBeVisible();
  await page.getByRole("link", { name: "Về tuần này" }).click();
  await expect(page.getByText("Trung bình tính trên 1 ngày có món.")).toBeVisible();
});

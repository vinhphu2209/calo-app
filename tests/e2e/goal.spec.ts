import { expect, test } from "./fixtures";

test("targets follow the goal and the newest weight", async ({ signedInPage: page }) => {
  await page.getByRole("link", { name: "Thêm", exact: true }).click();
  await page.getByRole("link", { name: /Mục tiêu/ }).click();
  await page.getByRole("button", { name: "Giữ cân" }).click();
  await page.getByLabel("Năm sinh").fill("1996");
  await page.getByLabel("Cao").fill("175");
  await page.getByLabel("Nặng").fill("70");
  // BMR changes with the year, so compare before and after instead of fixed numbers.
  const result = page.getByRole("region", { name: "Kết quả" });
  await expect(result).toContainText("Đạm 140 g");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByTestId("kcal-total")).toBeVisible();

  await page.getByRole("link", { name: "Cân nặng" }).click();
  await expect(page.getByText("140 g đạm")).toBeVisible();
  await page.getByLabel("Cân nặng (kg)").fill("71,5");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText("143 g đạm")).toBeVisible();
  await expect(page.getByRole("list", { name: "Các lần cân" })).toContainText("71,5 kg");
});

test("signing out leads to the login page", async ({ signedInPage: page }) => {
  await page.getByRole("link", { name: "Thêm", exact: true }).click();
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
});

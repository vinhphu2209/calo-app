import { addFood, closeDrawer, expect, test, typeQuantity } from "./fixtures";

test("the goal screen does not bring back an older weight", async ({ signedInPage: page }) => {
  const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
  const openGoal = async () => {
    await nav.getByRole("link", { name: "Thêm" }).click();
    await page.getByRole("link", { name: /Mục tiêu/ }).click();
  };
  const kg = page.getByLabel("Nặng (kg)", { exact: true });
  await openGoal();
  await page.getByLabel("Năm sinh").fill("1996");
  await page.getByLabel("Cao").fill("175");
  await kg.fill("70");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByTestId("kcal-total")).toBeVisible();

  await nav.getByRole("link", { name: "Cân nặng" }).click();
  await page.getByLabel("Cân nặng (kg)").fill("68,5");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText("68,5 kg")).toBeVisible();

  await openGoal();
  await expect(kg).toHaveValue("68,5");
  // An empty percentage is not used when maintaining.
  await page.getByLabel(/Ăn ít hơn/).fill("");
  await page.getByRole("button", { name: "Giữ cân" }).click();
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByTestId("kcal-total")).toBeVisible();
  await page.goto("/weight");
  await expect(page.getByRole("list", { name: "Các lần cân" })).toContainText("68,5 kg");
});

test("the weight screen moves on to the new day", async ({ signedInPage: page }) => {
  const keyIn = (days: number) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(
      Date.now() + days * 24 * 60 * 60 * 1000,
    );
  await page.getByRole("link", { name: "Cân nặng" }).click();
  const day = page.getByLabel("Ngày", { exact: true });
  await expect(day).toHaveValue(keyIn(0));
  await day.fill(keyIn(-3));
  await page.clock.setFixedTime(Date.now() + 24 * 60 * 60 * 1000);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(day).toHaveValue(keyIn(1));
});

test("changing a food shows what will be saved", async ({ signedInPage: page }) => {
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Ức gà", "1", "Đã ăn");
  await closeDrawer(page);

  const line = page.getByRole("button", { name: /^Ức gà/ });
  const dialog = page.getByRole("dialog");
  const eaten = dialog.getByRole("button", { name: /^Đã ăn/ });
  await line.click();
  await typeQuantity(page, "2");
  await expect(eaten).toContainText("2");
  await eaten.click();
  await typeQuantity(page, "1");
  await dialog.getByRole("button", { name: "Lưu" }).click();
  await dialog.waitFor({ state: "detached" });

  await expect(page.getByTestId("kcal-total")).toHaveText("320");
  await expect(page.getByText(/Đã ăn 160 kcal/)).toBeVisible();
});

test("a price with a thousands separator is read as thousands", async ({ signedInPage: page }) => {
  await page.goto("/foods");
  for (const price of ["15.000", "17,000"]) {
    await page.getByRole("link", { name: /Ức gà/ }).click();
    await page.getByLabel(/^Giá/).fill(price);
    await page.getByRole("button", { name: "Lưu", exact: true }).click();
    await page.getByRole("heading", { name: "Món", exact: true }).waitFor();
    await page.goto("/foods");
    await page.getByRole("link", { name: /Ức gà/ }).click();
    await expect(page.getByLabel(/^Giá/)).toHaveValue(price.replace(/[.,]/, ""));
    await page.goto("/foods");
  }
});

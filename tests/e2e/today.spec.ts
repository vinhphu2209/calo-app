import { addFood, closeDrawer, expect, test, typeQuantity } from "./fixtures";

test("a day is planned, partly eaten, and kept", async ({ signedInPage: page }) => {
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Ức gà", "2,65-1,4", "Dự định");
  await addFood(page, "Cơm trắng", "5", "Đã ăn");
  await closeDrawer(page);

  // 1.25 × 160 + 5 × 130
  await expect(page.getByTestId("kcal-total")).toHaveText("850");
  await expect(page.getByText("Đã ăn 650 kcal")).toBeVisible();

  await page.getByRole("button", { name: /^Ức gà/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /^Đã ăn/ }).click();
  await typeQuantity(page, "0,62");
  await dialog.getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByText("0,62 / 1,25 lạng")).toBeVisible();

  await page.getByRole("checkbox", { name: "Đã ăn Ức gà" }).click();
  await expect(page.getByRole("checkbox", { name: "Đã ăn Ức gà" })).toBeChecked();
  await expect(page.getByText(/^Đã ăn \d/)).toHaveCount(0);

  await page.reload();
  await expect(page.getByTestId("kcal-total")).toHaveText("850");
  await expect(page.getByRole("checkbox", { name: "Đã ăn Ức gà" })).toBeChecked();
});

test("the next day is filled in from the day before and from a template", async ({
  signedInPage: page,
}) => {
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Ức gà", "2", "Đã ăn");
  await closeDrawer(page);
  await page.getByRole("button", { name: "Lấy món, lưu mẫu" }).click();
  await page.getByLabel("Lưu ngày này thành mẫu").fill("Ngày tập");
  await page.getByRole("dialog").getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByText("Đã lưu mẫu Ngày tập")).toBeVisible();

  await page.getByRole("link", { name: "Ngày sau" }).click();
  await expect(page.getByRole("heading", { name: "Ngày mai" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Ngày tập/ })).toContainText("1 món");
  await page.getByRole("button", { name: /^Ngày trước/ }).click();
  await expect(page.getByTestId("kcal-total")).toHaveText("320");
  await expect(page.getByRole("checkbox", { name: "Đã ăn Ức gà" })).not.toBeChecked();
});

test("shows a warning above the daily maximum and foods without data", async ({
  signedInPage: page,
}) => {
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Ức gà", "3,5", "Đã ăn");
  await closeDrawer(page);
  await expect(page.getByText("quá mức 3")).toBeVisible();
  await page.getByRole("button", { name: /Tất cả chỉ số/ }).click();
  await expect(page.getByText("Chưa có số liệu: Ức gà").first()).toBeVisible();
});

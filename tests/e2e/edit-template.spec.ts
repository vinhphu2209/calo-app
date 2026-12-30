import { addFood, closeDrawer, expect, test } from "./fixtures";

test("a template is renamed and its foods are changed", async ({ signedInPage: page }) => {
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Ức gà", "2", "Đã ăn");
  await addFood(page, "Cơm trắng", "3", "Đã ăn");
  await closeDrawer(page);
  await page.getByRole("button", { name: "Lấy món, lưu mẫu" }).click();
  await page.getByLabel("Lưu ngày này thành mẫu").fill("Ngày tập");
  await page.getByRole("dialog").getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByText("Đã lưu mẫu Ngày tập")).toBeVisible();

  await page.getByRole("link", { name: "Thêm", exact: true }).click();
  await page.getByRole("link", { name: /Mẫu ngày/ }).click();
  await page.getByRole("link", { name: "Sửa mẫu Ngày tập" }).click();
  const total = page.getByTestId("template-total");
  await expect(total).toHaveText("710 kcal · 69 g đạm");

  const save = page.getByRole("button", { name: "Lưu", exact: true });
  await page.getByLabel("Khối lượng Cơm trắng").fill("");
  await expect(save).toBeDisabled();
  await page.getByLabel("Khối lượng Cơm trắng").fill("1,5");
  await page.getByRole("button", { name: "Bỏ Ức gà" }).click();
  await page.getByLabel("Tìm món để thêm").fill("vien");
  await page.getByRole("button", { name: "Thêm Viên canxi" }).click();
  await expect(total).toHaveText("195 kcal · 5 g đạm");
  await page.getByLabel("Tên mẫu").fill("Ngày nghỉ");
  await save.click();

  await expect(page.getByRole("link", { name: "Sửa mẫu Ngày nghỉ" })).toContainText(
    "Cơm trắng 1,5 lạng",
  );
  await expect(page.getByRole("link", { name: "Sửa mẫu Ngày tập" })).toHaveCount(0);
  await page.getByRole("link", { name: "Hôm nay", exact: true }).click();
  await page.getByRole("link", { name: "Ngày sau" }).click();
  await expect(page.getByRole("heading", { name: "Ngày mai" })).toBeVisible();
  await page.getByRole("button", { name: /Ngày nghỉ/ }).click();
  await expect(page.getByTestId("kcal-total")).toHaveText("195");
});

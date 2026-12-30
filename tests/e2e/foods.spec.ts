import { addFood, closeDrawer, expect, test } from "./fixtures";

test("a food from an AI answer can be checked, saved and used", async ({ signedInPage: page }) => {
  await page.getByRole("link", { name: "Món", exact: true }).click();
  await page.getByRole("link", { name: "Món mới" }).click();
  await page
    .getByLabel("2. Dán câu trả lời của AI")
    .fill(
      [
        "Đây là kết quả:",
        "| Tên | Nhóm | Đơn vị | Đạm động vật | Calo (kcal) | Đạm (g) | Carbs (g) | Chất béo (g) |",
        "|---|---|---|---|---|---|---|---|",
        "| Bún bò | Khác | tô | 1 | 500 | 30 | 60 | 15.5 |",
        "| Ức gà | Giàu đạm | lạng | 1 | 165 | 31 | 0 | 3.6 |",
      ].join("\n"),
    );
  await expect(page.getByRole("article", { name: "Ức gà" })).toContainText("đã có");
  await page.getByRole("button", { name: "Lưu 1 món" }).click();
  await expect(page.getByRole("link", { name: /Bún bò/ })).toContainText(
    "500 kcal · 30 g đạm / tô",
  );

  await page.getByRole("link", { name: "Hôm nay" }).click();
  await page.getByRole("button", { name: "Thêm món" }).click();
  await page.getByRole("searchbox", { name: "Tìm món" }).fill("bun bo");
  await addFood(page, "Bún bò", "1", "Đã ăn");
  await closeDrawer(page);
  await expect(page.getByTestId("kcal-total")).toHaveText("500");
});

test("a food is corrected, and one in use can be hidden but not deleted", async ({
  signedInPage: page,
}) => {
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Cơm trắng", "2", "Đã ăn");
  await closeDrawer(page);

  await page.goto("/foods");
  await page.getByRole("link", { name: /Cơm trắng/ }).click();
  await page.getByLabel("Calo").fill("125,5");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByRole("link", { name: /Cơm trắng/ })).toContainText("126 kcal");

  await page.getByRole("link", { name: /Cơm trắng/ }).click();
  await page.getByRole("button", { name: "Xóa", exact: true }).click();
  await page.getByRole("button", { name: "Xóa hẳn" }).click();
  await expect(page.getByText(/không xóa được/)).toBeVisible();
  await page.getByRole("button", { name: "Ẩn món" }).click();
  await expect(page.getByRole("region", { name: "Đã ẩn" })).toContainText("Cơm trắng");

  await page.getByRole("link", { name: "Hôm nay" }).click();
  await expect(page.getByTestId("kcal-total")).toHaveText("251");
});

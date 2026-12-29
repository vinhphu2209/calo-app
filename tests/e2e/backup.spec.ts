import { readFile } from "node:fs/promises";

import { addFood, closeDrawer, expect, test } from "./fixtures";

test("an exported file brings back a changed day", async ({ signedInPage: page }) => {
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Ức gà", "2", "Đã ăn");
  await closeDrawer(page);
  await expect(page.getByTestId("kcal-total")).toHaveText("320");

  await page.getByRole("link", { name: "Thêm", exact: true }).click();
  await page.getByRole("link", { name: /Sao lưu/ }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Xuất file" }).click();
  const path = await (await downloading).path();
  const text = await readFile(path, "utf8");

  const file = { name: "calo.json", mimeType: "application/json" };
  await page.getByLabel("Chọn file").setInputFiles({
    ...file,
    buffer: Buffer.from(text.replace('"quantity": 2', '"quantity": 3')),
  });
  await expect(page.getByText(/3 món · 1 ngày/)).toBeVisible();
  await page.getByRole("button", { name: "Nhập vào app" }).click();
  await expect(page.getByText("Đã nhập xong")).toBeVisible();
  await page.getByRole("link", { name: "Hôm nay" }).click();
  await expect(page.getByTestId("kcal-total")).toHaveText("480");
});

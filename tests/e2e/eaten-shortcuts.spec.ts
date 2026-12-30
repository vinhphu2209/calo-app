import { addFood, closeDrawer, expect, test } from "./fixtures";

test("a food is eaten in parts with the buttons above the keypad", async ({
  signedInPage: page,
}) => {
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Cơm trắng", "2,4", "Dự định");
  await closeDrawer(page);

  const line = page.getByRole("button", { name: /^Cơm trắng/ });
  const dialog = page.getByRole("dialog");
  const eaten = dialog.getByRole("button", { name: /^Đã ăn/ });
  await line.click();
  await expect(eaten).toHaveAttribute("aria-pressed", "false");
  await eaten.click();
  await dialog.getByRole("button", { name: "Nửa còn lại: +1,2 lạng" }).click();
  await dialog.getByRole("button", { name: "Lưu" }).click();
  await expect(line).toContainText("1,2 / 2,4 lạng");

  // Partly eaten: ready for the next part.
  await line.click();
  await expect(eaten).toHaveAttribute("aria-pressed", "true");
  await dialog.getByRole("button", { name: "Hết còn lại: +1,2 lạng" }).click();
  await expect(dialog.getByRole("button", { name: /còn lại/ })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByRole("checkbox", { name: "Đã ăn Cơm trắng" })).toBeChecked();
});

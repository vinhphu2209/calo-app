import { addFood, closeDrawer, expect, openGoal, test } from "./fixtures";

test("what is not known is not shown as a shortage", async ({ signedInPage: page }) => {
  await openGoal(page);
  await page.getByLabel("Năm sinh").fill("1996");
  await page.getByLabel("Cao").fill("175");
  await page.getByLabel("Nặng (kg)", { exact: true }).fill("70");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await page.getByRole("button", { name: "Thêm món" }).click();
  await addFood(page, "Ức gà", "1", "Đã ăn");
  await closeDrawer(page);

  await page.getByRole("button", { name: /Tất cả chỉ số/ }).click();
  const row = (name: string) =>
    page.getByRole("dialog").getByRole("listitem").filter({ hasText: name });
  await expect(row("Canxi")).toContainText("?");
  await expect(row("Canxi")).not.toContainText("Thiếu");
  await expect(row("Đạm").first()).toContainText("Thiếu");
  await closeDrawer(page);

  await page.getByRole("link", { name: "Tuần", exact: true }).click();
  const cells = page.getByRole("row", { name: /^Canxi/ }).getByRole("cell");
  await expect(cells.filter({ hasText: "Chưa rõ" })).toHaveCount(2);
  await expect(cells.filter({ hasText: "Thiếu" })).toHaveCount(0);
  // Text for screen readers must not make the page wider than the screen.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test("the app is dark when the phone is", async ({ signedInPage: page }) => {
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await background();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(background).not.toBe(light);
});

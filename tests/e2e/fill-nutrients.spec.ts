import { expect, test } from "./fixtures";

test("missing nutrients are filled in from an AI answer, and known ones stay", async ({
  signedInPage: page,
}) => {
  await page.getByRole("link", { name: "Món", exact: true }).click();
  await page.getByRole("link", { name: /Bổ sung chỉ số còn thiếu/ }).click();
  await page.getByRole("checkbox", { name: /Viên canxi/ }).uncheck();
  await page.getByText("Xem prompt").click();
  await expect(page.getByText(/- Tên: Cơm trắng\. Đơn vị: lạng/)).toBeVisible();
  await expect(page.getByText(/- Tên: Viên canxi/)).toHaveCount(0);

  await page
    .getByLabel("2. Dán câu trả lời của AI")
    .fill(
      [
        "| Tên | Đơn vị | Calo (kcal) | Đạm (g) | Chất xơ (g) | Kẽm (mg) |",
        "|---|---|---|---|---|---|",
        "| Cơm trắng | lạng | 128 | 2.7 | 0.4 | ? |",
        "| Ức gà | gói | 165 | 31 | 0 | 1 |",
        "| Viên canxi | viên | 90 | 0 | 5 | 5 |",
      ].join("\n"),
    );
  const rice = page.getByRole("article", { name: "Cơm trắng" });
  await expect(rice).toContainText("Thêm 1 chỉ số");
  await expect(rice).toContainText("Chất xơ");
  await expect(page.getByRole("article", { name: "Ức gà" })).toContainText("không dùng được");
  // Its calories are those of another food.
  const calcium = page.getByRole("article", { name: "Viên canxi" }).getByRole("checkbox");
  await expect(calcium).not.toBeChecked();
  await calcium.check();
  await expect(page.getByRole("button", { name: "Bổ sung 2 món" })).toBeVisible();
  await calcium.uncheck();
  await page.getByRole("button", { name: "Bổ sung 1 món" }).click();
  await expect(page.getByText("Đã bổ sung 1 món")).toBeVisible();

  await page.getByRole("link", { name: /^Cơm trắng/ }).click();
  await expect(page.getByLabel("Chất xơ")).toHaveValue("0,4");
  await expect(page.getByLabel("Calo")).toHaveValue("130");
  await expect(page.getByLabel("Kẽm")).toHaveValue("");
});

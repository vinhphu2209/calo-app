import type { Page } from "@playwright/test";

import { closeDrawer, expect, test } from "./fixtures";

const openEatOut = async (page: Page) => {
  await page.getByRole("button", { name: "Thêm món" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Ăn ngoài" }).click();
  await page.getByRole("heading", { name: "Ăn ngoài" }).waitFor();
};
const total = (page: Page) => page.getByTestId("kcal-total");

const PHOTO = {
  name: "meal.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  ),
};

test("a meal is typed in with only its calories, on the day that is shown", async ({
  signedInPage: page,
}) => {
  await page.getByRole("link", { name: "Ngày trước" }).click();
  await expect(page.getByRole("heading", { name: "Hôm qua" })).toBeVisible();
  await openEatOut(page);
  await page.getByRole("button", { name: "Nhập nhanh" }).click();
  await page.getByLabel("Tên món").fill("Cơm tấm");
  await expect(page.getByRole("button", { name: "Đã ăn" })).toBeDisabled();
  await page.getByLabel("Calo (kcal)").fill("700");
  await page.getByRole("button", { name: "Đã ăn" }).click();

  await expect(page.getByRole("heading", { name: "Hôm qua" })).toBeVisible();
  await expect(total(page)).toHaveText("700");
  await expect(page.getByRole("checkbox", { name: "Đã ăn Cơm tấm" })).toBeChecked();

  // Eaten once: it is not offered again, and the same name can be used again.
  await page.getByRole("button", { name: "Thêm món" }).click();
  await page.getByRole("searchbox", { name: "Tìm món" }).fill("com tam");
  await expect(page.getByText("Không có món này.")).toBeVisible();
  await closeDrawer(page);
  await openEatOut(page);
  await page.getByRole("button", { name: "Nhập nhanh" }).click();
  await page.getByLabel("Tên món").fill("Cơm tấm");
  await page.getByLabel("Calo (kcal)").fill("600");
  await expect(page.getByText(/Tên này đã có, app sẽ lưu là Cơm tấm \(/)).toBeVisible();
  await page.getByRole("button", { name: "Đã ăn" }).click();
  await expect(total(page)).toHaveText("1.300");
});

test("a photo goes to an AI app with the prompt, and the answer goes to the day", async ({
  signedInPage: page,
}) => {
  await page.evaluate(() => {
    const shared: { files: string[]; text: string }[] = [];
    Object.assign(window, { shared });
    navigator.canShare = () => true;
    navigator.share = ({ files = [], text = "" } = {}) => {
      shared.push({ files: files.map((file) => file.name), text });
      return Promise.resolve();
    };
  });
  await openEatOut(page);
  await page.getByLabel(/Ghi chú cho AI/).fill("Chừa nửa cơm");
  await page.getByLabel("Chụp hoặc chọn ảnh").setInputFiles(PHOTO);
  await expect(page.getByRole("img", { name: "Ảnh bữa ăn" })).toBeVisible();
  await page.getByRole("button", { name: "Gửi ảnh và prompt cho AI" }).click();
  const shared = await page.evaluate(
    () => (window as unknown as { shared: { files: string[]; text: string }[] }).shared,
  );
  expect(shared).toHaveLength(1);
  expect(shared[0]?.files).toEqual(["meal.png"]);
  expect(shared[0]?.text).toContain("Chừa nửa cơm");

  await page
    .getByLabel("2. Dán câu trả lời của AI")
    .fill(
      [
        "Tên | Nhóm | Đơn vị | Đạm động vật | Calo (kcal) | Đạm (g) | Carbs (g) | Chất béo (g)",
        "Bún bò | Khác | tô | 1 | 500 | 30 | 60 | 15.5",
        "Trà đá | Khác | ly | 0 | 0 | 0 | 0 | 0",
      ].join("\n"),
    );
  await expect(page.getByRole("article", { name: "Bún bò" })).toContainText("1 tô");
  await page.getByLabel(/Lưu để dùng lại/).check();
  await page.getByRole("button", { name: "Đã ăn" }).click();

  await expect(total(page)).toHaveText("500");
  await expect(page.getByRole("checkbox", { name: "Đã ăn Trà đá" })).toBeChecked();
  await page.getByRole("link", { name: "Ngày sau" }).click();
  await expect(page.getByRole("heading", { name: "Ngày mai" })).toBeVisible();
  await page.getByRole("button", { name: "Thêm món" }).click();
  await expect(page.getByRole("button", { name: "Thêm nhanh Bún bò 1 tô" })).toBeVisible();
});

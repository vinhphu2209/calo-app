import { addDays, dayKeyOf } from "@/lib/domain";

import { readLocalSupabase, signInTestUser } from "../support/local-supabase";
import { expect, test } from "./fixtures";

test("the chart shows the average, the range and the pace", async ({
  signedInPage: page,
  user,
}) => {
  const today = dayKeyOf(new Date());
  const client = await signInTestUser(readLocalSupabase(), user);
  // Made up: every five days, steady until 40 days ago, then half a kilogram less every week.
  const { error } = await client.from("weights").insert(
    Array.from({ length: 20 }, (_, index) => {
      const ago = index * 5;
      return { day: addDays(today, -ago), kg: 66 + Math.min(ago, 40) / 14 };
    }),
  );
  if (error) throw error;

  await page.getByRole("link", { name: "Cân nặng" }).click();
  const chart = page.getByRole("figure");
  await expect(chart.getByText("Giảm khoảng 0,5 kg mỗi tuần.")).toBeVisible();
  await expect(chart.getByText("Trung bình 7 ngày", { exact: true })).toBeVisible();
  // Today and five days ago.
  await expect(chart.getByText("trung bình 66,2")).toBeVisible();
  await chart.getByRole("button", { name: "Tất cả" }).click();
  // The steady weeks count too: the fitted line falls by 0.19 a week.
  await expect(chart.getByText("Giảm khoảng 0,2 kg mỗi tuần.")).toBeVisible();
  await expect(chart.getByRole("button", { name: "Tất cả" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("the chart says when there are too few weighings", async ({ signedInPage: page, user }) => {
  const today = dayKeyOf(new Date());
  const client = await signInTestUser(readLocalSupabase(), user);
  const { error } = await client.from("weights").insert([
    { day: addDays(today, -60), kg: 70 },
    { day: today, kg: 69 },
  ]);
  if (error) throw error;
  await page.getByRole("link", { name: "Cân nặng" }).click();
  const chart = page.getByRole("figure");
  await expect(chart.getByText("Chưa đủ hai lần cân trong khoảng này.")).toBeVisible();
  await chart.getByRole("button", { name: "90 ngày" }).click();
  await expect(chart.getByRole("img")).toBeVisible();
  await expect(chart.getByText(/Cân ít nhất 4 lần/)).toBeVisible();
});

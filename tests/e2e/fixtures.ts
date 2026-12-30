import { expect, type Page, test as base } from "@playwright/test";

import {
  createTestUser,
  deleteTestUser,
  readLocalSupabase,
  signInTestUser,
  type TestUser,
} from "../support/local-supabase";
import { FOODS } from "../support/seed-foods";

/** `signedInPage`: a page of a new user with a few foods, on the Today screen. */
export const test = base.extend<{ user: TestUser; signedInPage: Page }>({
  user: async ({}, use) => {
    const local = readLocalSupabase();
    const user = await createTestUser(local);
    const client = await signInTestUser(local, user);
    const { error } = await client.from("foods").insert(
      FOODS.map(({ isAnimal, dailyMax, ...food }) => ({
        ...food,
        is_animal: isAnimal,
        daily_max: dailyMax,
      })),
    );
    if (error) throw error;
    await use(user);
    await deleteTestUser(local, user.id);
  },
  signedInPage: async ({ page, user }, use) => {
    await page.goto("/");
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Mật khẩu").fill(user.password);
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await page.getByRole("button", { name: "Thêm món" }).waitFor();
    await use(page);
  },
});

export { expect };

const KEY_NAMES: Record<string, string> = {
  "-": "Trừ",
  "+": "Cộng",
  "×": "Nhân",
  "÷": "Chia",
  ",": "Dấu phẩy",
};

/** Types on the calculator keypad, e.g. "2,65-1,2". */
export async function typeQuantity(page: Page, text: string): Promise<void> {
  const keypad = page.getByRole("group", { name: "Bàn phím số" });
  for (const key of text) {
    await keypad.getByRole("button", { name: KEY_NAMES[key] ?? key, exact: true }).click();
  }
}

/**
 * Goes to the goal screen through the menu. After `page.goto`, text typed before React has started
 * would be lost.
 */
export async function openGoal(page: Page): Promise<void> {
  await page.getByRole("link", { name: "Thêm", exact: true }).click();
  await page.getByRole("link", { name: /Mục tiêu/ }).click();
  await page.getByLabel("Năm sinh").waitFor();
}

/** The drawer grows and slides for a moment, and a tap on a moving row can miss it. */
async function waitForDrawerAtRest(page: Page): Promise<void> {
  await page.getByRole("dialog").evaluate(async (drawer) => {
    await Promise.allSettled(drawer.getAnimations().map(({ finished }) => finished));
  });
}

/** Opens the list, picks the food and saves the quantity. The list stays open. */
export async function addFood(
  page: Page,
  food: string,
  quantity: string,
  as: "Đã ăn" | "Dự định",
): Promise<void> {
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: new RegExp(`^${food}`) }).click();
  await typeQuantity(page, quantity);
  await dialog.getByRole("button", { name: as }).click();
  await dialog.getByLabel("Tìm món").waitFor();
  await waitForDrawerAtRest(page);
}

/** Closes the open drawer and waits until it is gone: it slides out for a moment. */
export async function closeDrawer(page: Page): Promise<void> {
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
}

/** The service worker has kept the Today page with its files. */
export async function waitForKeptPage(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const kept = await caches.match("/", { cacheName: "home-v2" });
        return kept !== undefined && navigator.serviceWorker.controller !== null;
      }),
    )
    .toBe(true);
}

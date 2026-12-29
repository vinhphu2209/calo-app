import type { Metadata } from "next";
import type { ReactElement } from "react";

import { ManualFoodScreen } from "@/components/foods/manual-food-screen";

export const metadata: Metadata = { title: "Tự nhập món" };

export default function ManualFoodPage(): ReactElement {
  return <ManualFoodScreen />;
}

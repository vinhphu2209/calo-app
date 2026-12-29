import type { ReactElement } from "react";

import { type DayKey, formatQuantity, type WeekSummary } from "@/lib/domain";

import { WeekTableHead } from "./week-table-head";

export type FoodsTableProps = {
  summary: WeekSummary;
  today: DayKey;
};

export function FoodsTable({ summary, today }: FoodsTableProps): ReactElement {
  const { days, foods } = summary;
  const columnCount = days.length + 2;

  return (
    <div className="relative w-full overflow-x-auto rounded-2xl border bg-card">
      <table className="w-max min-w-full border-separate border-spacing-0">
        <WeekTableHead
          firstLabel="Món ăn"
          lastLabel="Tổng"
          lastTitle="Tổng trong tuần"
          days={days.map((entry) => entry.day)}
          today={today}
        />
        <tbody className="[&_tr:last-child>*]:border-b-0">
          {foods.length === 0 ? (
            <tr>
              <td
                colSpan={columnCount}
                className="px-4 py-8 text-center text-sm text-muted-foreground"
              >
                Tuần này chưa có món nào.
              </td>
            </tr>
          ) : (
            foods.map((row) => (
              <tr key={row.food.id}>
                <th
                  scope="row"
                  className="sticky left-0 z-10 max-w-36 border-r border-b bg-card px-2.5 py-2 text-left font-normal"
                >
                  <span className="block truncate text-xs leading-tight font-medium">
                    {row.food.name}
                  </span>
                  <span className="block truncate text-[11px] leading-tight text-muted-foreground">
                    {row.food.unit}
                  </span>
                </th>
                {days.map((entry, index) => {
                  const quantity = row.quantities[index] ?? null;
                  return (
                    <td
                      key={entry.day}
                      className="border-b px-1.5 py-2 text-right text-xs whitespace-nowrap tabular-nums"
                    >
                      {quantity === null ? (
                        <span className="text-muted-foreground">–</span>
                      ) : (
                        formatQuantity(quantity)
                      )}
                    </td>
                  );
                })}
                <td className="border-b border-l bg-muted/40 px-1.5 py-2 text-right text-xs font-semibold whitespace-nowrap tabular-nums">
                  {formatQuantity(row.totalQuantity)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

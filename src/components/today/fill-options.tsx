import { CalendarDays, History, type LucideIcon, NotebookText } from "lucide-react";
import type { ReactElement } from "react";

import type { PlannedItem } from "@/lib/domain";

export type FillSource = {
  key: string;
  kind: "yesterday" | "last-week" | "template";
  label: string;
  items: PlannedItem[];
};

export type FillOptionsProps = {
  sources: readonly FillSource[];
  isPending: boolean;
  onFill: (source: FillSource) => void;
};

const ICONS: Record<FillSource["kind"], LucideIcon> = {
  yesterday: History,
  "last-week": CalendarDays,
  template: NotebookText,
};

/** Ways to fill in a day: earlier days and saved templates. */
export function FillOptions({ sources, isPending, onFill }: FillOptionsProps): ReactElement {
  return (
    <ul className="divide-y rounded-2xl border">
      {sources.map((source) => {
        const Icon = ICONS[source.kind];
        return (
          <li key={source.key}>
            <button
              type="button"
              disabled={isPending || source.items.length === 0}
              onClick={() => onFill(source)}
              className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left active:bg-muted disabled:opacity-50"
            >
              <Icon aria-hidden className="size-5 text-muted-foreground" />
              <span className="flex-1 font-medium">{source.label}</span>
              <span className="text-sm text-muted-foreground">
                {source.items.length === 0 ? "trống" : `${source.items.length} món`}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

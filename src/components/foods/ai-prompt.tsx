"use client";

import { ClipboardCopy, TriangleAlert } from "lucide-react";
import type { ReactElement } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  formatAmount,
  NUTRIENT_KEYS,
  NUTRIENTS,
  type Nutrients,
  type PasteResult,
} from "@/lib/domain";

/** Copies the text for any AI chat (ADR-0004), and shows it for copying by hand. */
export function CopyPrompt({
  prompt,
  isSecondary = false,
}: {
  prompt: string;
  /** Next to a button that does more, such as sharing a photo as well. */
  isSecondary?: boolean;
}): ReactElement {
  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(prompt);
      toast.success("Đã chép prompt, bạn dán vào AI nhé");
    } catch {
      toast.error("Không chép được. Bạn mở phần xem prompt rồi chép tay nhé.");
    }
  }

  return (
    <>
      <Button
        variant={isSecondary ? "outline" : "default"}
        className="h-12 text-base"
        onClick={copy}
      >
        <ClipboardCopy aria-hidden className="size-5" />
        Chép prompt cho AI
      </Button>
      <details className="text-sm text-muted-foreground">
        <summary className="flex min-h-11 items-center">Xem prompt</summary>
        <pre className="max-h-60 overflow-auto rounded-xl bg-muted p-3 text-xs whitespace-pre-wrap select-text">
          {prompt}
        </pre>
      </details>
    </>
  );
}

export type AnswerFieldProps = {
  value: string;
  onChange: (value: string) => void;
  result: PasteResult;
};

export function AnswerField({ value, onChange, result }: AnswerFieldProps): ReactElement {
  const { foods, problems } = result;
  return (
    <section className="flex flex-col gap-2">
      <Label htmlFor="answer" className="text-base">
        2. Dán câu trả lời của AI
      </Label>
      <Textarea
        id="answer"
        rows={5}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Tên | Nhóm | Đơn vị | …"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className="max-h-60 font-mono text-base"
      />
      {problems.map(({ line, message }) => (
        <p key={line} role="alert" className="text-sm text-destructive">
          Dòng {line}: {message}
        </p>
      ))}
      {value.trim() !== "" && foods.length === 0 && problems.length === 0 ? (
        <p role="alert" className="text-sm text-destructive">
          Chưa thấy dòng nào có dấu | để đọc.
        </p>
      ) : null}
    </section>
  );
}

export function FoodNotes({ notes }: { notes: readonly string[] }): ReactElement {
  return (
    <>
      {notes.map((note) => (
        <p
          key={note}
          className="mt-2 flex gap-1.5 text-sm font-medium text-amber-700 dark:text-amber-400"
        >
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {note}
        </p>
      ))}
    </>
  );
}

/** The amounts that are known. */
export function NutrientAmounts({ nutrients }: { nutrients: Nutrients }): ReactElement {
  return (
    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm tabular-nums">
      {NUTRIENT_KEYS.filter((key) => nutrients[key] !== undefined).map((key) => (
        <div key={key} className="flex justify-between gap-2">
          <dt className="truncate text-muted-foreground">{NUTRIENTS[key].label}</dt>
          <dd>
            {formatAmount(nutrients[key] ?? 0)} {NUTRIENTS[key].unit}
          </dd>
        </div>
      ))}
    </dl>
  );
}

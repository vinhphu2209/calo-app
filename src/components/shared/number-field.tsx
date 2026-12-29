"use client";

import { type ReactElement, useId } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { selectAllOnFocus } from "./input-caret";

export type NumberFieldProps = {
  label: string;
  unit?: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
};

/** A text field with the decimal keyboard of iOS. Read it with `readNumberField`. */
export function NumberField({
  label,
  unit,
  value,
  placeholder,
  onChange,
}: NumberFieldProps): ReactElement {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>
        {label}
        {unit ? <span className="font-normal text-muted-foreground"> ({unit})</span> : null}
      </Label>
      <Input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        aria-invalid={Number.isNaN(readNumberField(value))}
        onFocus={selectAllOnFocus}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 text-base tabular-nums"
      />
    </div>
  );
}

/** Null when empty, NaN when it is not a number. Accepts a decimal comma. */
export function readNumberField(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  return /^\d+(?:[.,]\d*)?$/.test(trimmed) ? Number(trimmed.replace(",", ".")) : NaN;
}

export function toNumberField(value: number | null | undefined): string {
  return value === null || value === undefined ? "" : String(value).replace(".", ",");
}

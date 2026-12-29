"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, type ReactElement, type ReactNode, useId, useState } from "react";
import { toast } from "sonner";

import { BackHeader } from "@/components/shared/back-header";
import { errorMessage } from "@/components/shared/error-message";
import { NumberField } from "@/components/shared/number-field";
import { readNumberField, toNumberField } from "@/components/shared/number-text";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useAction } from "@/hooks/use-action";
import {
  computeTargets,
  type DayKey,
  DEFAULT_GOAL,
  formatNumber,
  type Goal,
  GOAL_MODES,
  type GoalMode,
  GoalSchema,
  NUTRIENT_KEYS,
  type NutrientKey,
  NUTRIENTS,
  type Profile,
  ProfileSchema,
  type Range,
  type Targets,
  WeightSchema,
} from "@/lib/domain";
import { cn } from "@/lib/utils";
import { saveGoal } from "@/server/actions/body";

export type GoalScreenProps = {
  today: DayKey;
  profile: Profile | null;
  goal: Goal | null;
  kg: number | null;
};

const MODES: Record<GoalMode, string> = { cut: "Giảm cân", maintain: "Giữ cân", bulk: "Tăng cân" };
const ACTIVITY: readonly { factor: number; label: string }[] = [
  { factor: 1.2, label: "Ngồi nhiều, không tập" },
  { factor: 1.3, label: "Ngồi nhiều, có đi lại" },
  { factor: 1.375, label: "Tập nhẹ 1–3 buổi/tuần" },
  { factor: 1.55, label: "Tập vừa 3–5 buổi/tuần" },
  { factor: 1.725, label: "Tập nặng 6–7 buổi/tuần" },
];

type RangeText = { min: string; max: string };

export function GoalScreen({ today, ...saved }: GoalScreenProps): ReactElement {
  const router = useRouter();
  const { isPending, run } = useAction();
  const initial = saved.goal ?? DEFAULT_GOAL;
  const [sex, setSex] = useState(saved.profile?.sex ?? "male");
  const [birthYear, setBirthYear] = useState(toNumberField(saved.profile?.birthYear));
  const [height, setHeight] = useState(toNumberField(saved.profile?.heightCm));
  // Next keeps this screen in memory. What was typed counts only while it would replace the same
  // weight: a newer one from the weight screen must not be overwritten.
  const [typedKg, setTypedKg] = useState<{ text: string; replaces: number | null } | null>(null);
  const kg = typedKg?.replaces === saved.kg ? typedKg.text : toNumberField(saved.kg);
  const [mode, setMode] = useState(initial.mode);
  const [adjustPct, setAdjustPct] = useState(toNumberField(initial.adjustPct));
  const [activity, setActivity] = useState(String(initial.activityFactor));
  const [proteinPerKg, setProteinPerKg] = useState(toNumberField(initial.proteinPerKg));
  const [fatPct, setFatPct] = useState(toNumberField(initial.fatPct));
  const [custom, setCustom] = useState<Partial<Record<NutrientKey, RangeText>>>(() =>
    Object.fromEntries(
      Object.entries(saved.profile?.targets ?? {}).map(([key, range]) => [
        key,
        { min: toNumberField(range.min), max: toNumberField(range.max) },
      ]),
    ),
  );

  const profile = ProfileSchema.safeParse({
    sex,
    birthYear: readNumberField(birthYear),
    heightCm: readNumberField(height),
    targets: Object.fromEntries(
      Object.entries(custom).flatMap(([key, text]) => {
        const range = { min: readNumberField(text.min), max: readNumberField(text.max) };
        return range.min === null && range.max === null ? [] : [[key, range]];
      }),
    ),
  });
  const goal = GoalSchema.safeParse({
    mode,
    // Not used and not shown when maintaining, so what is left in the field must not matter.
    adjustPct: mode === "maintain" ? initial.adjustPct : readNumberField(adjustPct),
    activityFactor: Number(activity),
    proteinPerKg: readNumberField(proteinPerKg),
    fatPct: readNumberField(fatPct),
  });
  const weight = WeightSchema.shape.kg.safeParse(readNumberField(kg));
  const input =
    profile.success && goal.success && weight.success
      ? { profile: profile.data, goal: goal.data, kg: weight.data }
      : null;
  const targets = input ? computeTargets(input.profile, input.goal, input.kg, today) : null;
  // What the ranges would be without the user's own, as a hint in the empty fields.
  const defaults = input
    ? computeTargets({ ...input.profile, targets: {} }, input.goal, input.kg, today).ranges
    : {};
  const isKnownFactor = ACTIVITY.some(({ factor }) => String(factor) === activity);

  function submit(event: FormEvent): void {
    event.preventDefault();
    if (!input) {
      toast.error(errorMessage("invalid_input"));
      return;
    }
    run(
      () => saveGoal({ ...input, kg: input.kg === saved.kg ? null : input.kg }),
      "Đã lưu mục tiêu",
      () => router.push("/"),
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6 px-4 py-4">
      <BackHeader title="Mục tiêu" href="/more" />

      <Segments
        label="Bạn muốn"
        options={GOAL_MODES.map((key) => ({ key, label: MODES[key] }))}
        value={mode}
        onChange={setMode}
      />
      {mode === "maintain" ? null : (
        <NumberField
          label={mode === "cut" ? "Ăn ít hơn mức tiêu hao" : "Ăn nhiều hơn mức tiêu hao"}
          unit="%"
          value={adjustPct}
          onChange={setAdjustPct}
        />
      )}

      <Section title="Cơ thể">
        <Segments
          label="Giới tính"
          options={[
            { key: "male", label: "Nam" },
            { key: "female", label: "Nữ" },
          ]}
          value={sex}
          onChange={setSex}
        />
        <div className="grid grid-cols-3 gap-3">
          <NumberField label="Năm sinh" value={birthYear} onChange={setBirthYear} />
          <NumberField label="Cao" unit="cm" value={height} onChange={setHeight} />
          <NumberField
            label="Nặng"
            unit="kg"
            value={kg}
            onChange={(text) => setTypedKg({ text, replaces: saved.kg })}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="activity">Mức vận động</Label>
          <NativeSelect
            id="activity"
            value={activity}
            onChange={(event) => setActivity(event.target.value)}
            className="w-full [&_select]:h-12 [&_select]:text-base"
          >
            {isKnownFactor ? null : (
              <NativeSelectOption value={activity}>Hệ số {activity}</NativeSelectOption>
            )}
            {ACTIVITY.map(({ factor, label }) => (
              <NativeSelectOption key={factor} value={String(factor)}>
                {label} ({toNumberField(factor)})
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="Đạm"
            unit="g mỗi kg"
            value={proteinPerKg}
            onChange={setProteinPerKg}
          />
          <NumberField label="Béo" unit="% calo" value={fatPct} onChange={setFatPct} />
        </div>
      </Section>

      <Result targets={targets} />

      <details>
        <summary className="flex min-h-11 items-center font-medium">
          Ngưỡng riêng cho từng chất
        </summary>
        <p className="mb-3 text-sm text-muted-foreground">
          Để trống cả hai ô thì app dùng ngưỡng mặc định đang ghi mờ.
        </p>
        <div className="flex flex-col gap-3">
          {NUTRIENT_KEYS.map((key) => {
            const text = custom[key] ?? { min: "", max: "" };
            const { label, unit } = NUTRIENTS[key];
            const change = (part: Partial<RangeText>) =>
              setCustom((current) => ({ ...current, [key]: { ...text, ...part } }));
            return (
              <div key={key} className="grid grid-cols-2 gap-3">
                <NumberField
                  label={`${label} từ`}
                  unit={unit}
                  value={text.min}
                  placeholder={hintOf(defaults[key], "min")}
                  onChange={(min) => change({ min })}
                />
                <NumberField
                  label="đến"
                  unit={unit}
                  value={text.max}
                  placeholder={hintOf(defaults[key], "max")}
                  onChange={(max) => change({ max })}
                />
              </div>
            );
          })}
        </div>
      </details>

      <Button type="submit" className="h-12 text-base" disabled={isPending}>
        Lưu
      </Button>
      <p className="-mt-3 text-center text-sm text-muted-foreground">
        Mục tiêu và cân nặng áp dụng từ hôm nay; các ngày trước giữ mục tiêu cũ. Riêng giới tính,
        năm sinh, chiều cao và ngưỡng riêng tính lại cho mọi ngày.
      </p>
    </form>
  );
}

function hintOf(range: Range | undefined, side: keyof Range): string {
  const value = range?.[side] ?? null;
  return value === null ? "Không giới hạn" : formatNumber(value);
}

function Result({ targets }: { targets: Targets | null }): ReactElement {
  if (!targets) {
    return (
      <p className="rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">
        Điền năm sinh, chiều cao và cân nặng để xem mục tiêu.
      </p>
    );
  }
  return (
    <section aria-label="Kết quả" className="rounded-2xl bg-muted px-4 py-3">
      <p className="text-2xl font-semibold tabular-nums">{formatNumber(targets.kcal)} kcal/ngày</p>
      <p className="text-sm text-muted-foreground tabular-nums">
        Đạm {formatNumber(targets.protein)} g · Carbs {formatNumber(targets.carbs)} g · Béo{" "}
        {formatNumber(targets.fat)} g
      </p>
      <p className="mt-1 text-sm text-muted-foreground tabular-nums">
        Cơ thể tiêu hao khoảng {formatNumber(targets.tdee)} kcal (lúc nghỉ{" "}
        {formatNumber(targets.bmr)})
      </p>
    </section>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }): ReactElement {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-medium">{title}</h2>
      {children}
    </section>
  );
}

type SegmentsProps<T extends string> = {
  label: string;
  options: readonly { key: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

function Segments<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentsProps<T>): ReactElement {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="text-sm font-medium">
        {label}
      </span>
      <div role="group" aria-labelledby={id} className="flex gap-1 rounded-xl bg-muted p-1">
        {options.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={option.key === value}
            onClick={() => onChange(option.key)}
            className={cn(
              "h-11 flex-1 rounded-lg text-sm",
              option.key === value
                ? "bg-background font-semibold shadow-sm"
                : "text-muted-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

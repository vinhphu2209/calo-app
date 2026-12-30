# PLAN — Calo App

> Source of truth for **what to build**. Business rules come from Phú. Technical decisions are recorded in [`docs/adr/`](adr/).

## 0. Goal

Replace the "Calo" tab of a personal Google Sheet with a **PWA for iPhone** that makes logging a day of food as fast as typing a number into a cell, and keeps history (the sheet is overwritten every week).

### Non-goals

- Multi-user features, native app, App Store.
- Calling an AI API from the app. New foods come from a prompt that Phú runs in the AI chat of his choice ([ADR-0004](adr/0004-paste-ai-answers.md)).
- Workout tracking (the `FBEOD` and `GYM` tabs). Possible later; not in this plan.

## 1. What the sheet does, and what the app does with it

| In the sheet | In the app |
| --- | --- |
| A column per weekday, overwritten each week | One day per date, kept forever |
| Numbers filled in ahead, corrected after eating | Portions are *planned* or *eaten*; both count in the day's total |
| `Done` column: how much of the day's food is eaten so far | Eating a part splits the portion: 0.62 of 1.25 eaten, 0.63 left |
| `=2.65-1.2`, `=0.875*3` typed into cells | The quantity keypad is a calculator |
| Most foods in `lạng` (100 g), some in scoops, pills, packs | Every food has its own unit; nutrients are per 1 unit |
| Nutrient table per food, with empty cells | An empty value means **unknown**, never 0. Totals say which foods lack data |
| Limits per food ("200-300g") | Optional daily maximum per food, with a warning |
| Totals coloured by target range | Same, with every target editable |
| BMR → TDEE → goal, protein, fat, carbs | Same formulas, recalculated from the latest weight |
| Cost per food | Optional price per unit, total per day |

## 2. Rules

### 2.1 Day and portions

- A day is a calendar date in `Asia/Ho_Chi_Minh`.
- A **portion** is `(day, food, quantity, eaten_at)`. `eaten_at = null` means planned.
- The screen shows one line per food: the sum of its portions, and how much of it is eaten.
- A new day is **empty**. It offers: yesterday, the same weekday last week, or a saved template. Copied portions are planned.
- A food added by hand to today or a past day is eaten; added to a future day it is planned.
- No meal has to be chosen. The time of eating is stored, so a view by meal can be added later.

### 2.2 Nutrients

Calories, protein, carbs, fibre, fat, omega-3, Mg, Zn, Ca, D3, Fe, K, Na, cholesterol, and nine amino acids (leucine, isoleucine, valine, lysine, histidine, threonine, tryptophan, methionine, phenylalanine). Units: kcal, g, mg, and IU for D3.

Correcting a food corrects its history as well, as in the sheet.

### 2.3 Targets

```text
BMR    = 10 × kg + 6.25 × cm − 5 × age + 5   (male; −161 instead of +5 for female)   Mifflin-St Jeor
TDEE   = BMR × activity factor
Goal   = TDEE × (1 − pct)  when cutting | TDEE  when maintaining | TDEE × (1 + pct)  when bulking
Protein (g) = factor × kg      Fat (g) = fat share × Goal / 9
Carbs (g)   = (Goal − 4 × protein − 9 × fat) / 4
```

- The weight used for a day is the latest one logged on or before it (the first one for earlier days).
- The goal settings used for a day are the ones in force on that day.
- Other nutrients have a default range (minimum, maximum or both) that can be changed. Amino-acid minimums are in mg per kg of body weight.
- Animal protein should be 60–70% of protein.

### 2.4 Adding a food with AI

The app gives a prompt to copy. The answer has one line per food, values separated by `|`, `?` for unknown. The app reads it, shows a preview with warnings (such as calories that do not match the macros), and saves only after confirmation.

### 2.5 Eating out

Nobody weighs a meal that is eaten out, so it is an estimate of one portion per dish, added straight to the day that is shown.

- **Photo and AI:** the photo and a prompt for whole portions go to an AI app through the share sheet of the phone. The app never uploads the photo. The answer is read as in 2.4.
- **Quick entry:** name and calories; protein and price are optional. The rest is unknown.
- A dish is hidden from the food list unless the user wants to use it again. It always stays in the diary.
- A name that exists already gets the date, such as "Phở (30/12)".

## 3. Screens

| # | Screen | Content |
| --- | --- | --- |
| S1 | **Today** `/` | Calories and macros against the goal, one line per food, add, tick as eaten, copy, all nutrients |
| S1a | **Eating out** `/eat-out` | Photo and prompt for an AI, or quick entry, for the day that is shown |
| S2 | **Week** `/week` | Nutrients × 7 days with the target colours, averages, foods × days |
| S3 | **Foods** `/foods` | Search, edit, archive, add by pasting an AI answer |
| S4 | **Weight** `/weight` | Log the weight, trend line, average calories next to it |
| S5 | **More** `/more` | Goal and targets, templates, backup export and import, sign out |

## 4. Roadmap

| ID | Work | State |
| --- | --- | --- |
| P0-01 | Bootstrap: skeleton, CI, conventions | Done |
| P1-01 | Database schema with RLS | Done |
| P1-02 | Nutrition domain logic | Done |
| P1-03 | Today screen: log, tick, copy, templates | Done |
| P1-04 | Foods: list, edit, paste AI answers | Done |
| P1-05 | Goal, targets and weight | Done |
| P1-06 | Week view | Done |
| P1-07 | Backup export and import; move the sheet's data | Done |
| P2-01 | Offline logging | Done |
| P2-02 | Hosted environments in the shared Supabase projects, first release | Done |
| P2-03 | Log a meal that is eaten out | Done |

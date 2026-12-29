# ADR-0002: A portion is planned or eaten

- **Status:** Accepted
- **Date:** 2026-12-29
- **Deciders:** Phú (behaviour), Claude Code (model)

## Context

In the sheet, a day is filled in ahead and corrected afterwards, and a `Done` column tracks how much is already eaten. Phú wants no meals to choose from, but the time should be kept.

## Decision

`day_portions` holds `(day, food, quantity, eaten_at)`. A food can have several portions in a day. Eating a part of a planned portion splits it.

The client always sends **all portions of one food on one day**, and `calo.fn_save_food_day` replaces them in one transaction.

## Consequences

- Saving is idempotent: sending the same state twice changes nothing, which also makes an offline queue simple (the last state per food and day wins).
- A view by meal needs no migration: `eaten_at` is there.
- Two phones editing the same food on the same day overwrite each other. Acceptable for one user.

# ADR-0004: New foods come from a pasted AI answer

- **Status:** Accepted
- **Date:** 2026-12-29
- **Deciders:** Phú

## Context

A food has more than twenty nutrient values. Typing them on a phone is slow. Calling an AI API from the app needs a key and costs money.

## Decision

The app offers a prompt to copy. Phú runs it in any AI chat and pastes the answer. Values are separated by `|`, because a comma can also be a decimal separator; commas are still accepted when the number of columns is unambiguous. `?` means unknown.

Nothing is saved before the preview is confirmed. The preview warns when calories differ from the macros by more than 20%.

## Consequences

- No API key, no cost, any AI works.
- AI values are estimates. A food remembers that it came from AI.

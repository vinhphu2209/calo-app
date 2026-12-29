# ADR-0005: Offline changes keep the last state per food and day

- **Status:** Accepted
- **Date:** 2026-12-29
- **Deciders:** Claude Code, on behalf of Phú

## Context

Food is often logged where the connection is bad. Every change on the Today screen already sends all
portions of one food on one day (ADR-0002), so sending it twice gives the same result.

## Decision

- A change is first written to `localStorage` under user, day and food, then sent, then removed. A
  later change of the same food and day replaces the earlier one; there is no list of operations.
- The screen lays waiting changes over what the server sent. They are sent again when the app opens,
  comes to the front, gets a connection, and every 30 seconds.
- The service worker keeps only `/`. This page carries the planned foods of the next seven days: it
  can be opened offline on a later day, and a change must not erase what was planned for that day.
- Filling a day, templates, foods, weights and goals need a connection.

## Consequences

- With two phones, the last change that reaches the server wins, per food and day.
- A change that the server refuses is dropped with a message, because it would be refused every time.
- Signing out deletes the kept page. Changes that wait stay on the phone for the same user.

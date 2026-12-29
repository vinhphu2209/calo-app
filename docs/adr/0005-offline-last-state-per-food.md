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
- The kept page is as old as the last full page load. A change that starts from it would erase what was
  logged after that, so the phone also remembers the newest data that the server has confirmed, with
  the server time of its page. Each part of the screen comes from the page or from that memory,
  whichever is newer. The kept page is marked, and is loaded again once the server can be reached.
- Only `/` is answered with the kept page, never another day.
- When the session has ended, waiting changes stay and the screen asks to sign in.
- Filling a day, templates, foods, weights and goals need a connection.

## Consequences

- With two phones, the last change that reaches the server wins, per food and day.
- A change that the server refuses is dropped with a message, because it would be refused every time.
- The memory follows the pages this phone has seen, not what another phone logs while this one is
  offline.
- Signing out deletes the kept page and the memory. Changes that wait stay on the phone for the same user.

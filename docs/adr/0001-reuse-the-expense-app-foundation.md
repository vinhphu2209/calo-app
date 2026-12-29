# ADR-0001: Reuse the foundation of expense-app

- **Status:** Accepted
- **Date:** 2026-12-29
- **Deciders:** Phú

## Context

Phú already runs [expense-app](https://github.com/vinhphu2209/expense-app), a personal iPhone PWA, and asked for something similar.

## Decision

A separate public repository with the same stack (Next.js, Supabase, Tailwind, PWA on iPhone), the same GitFlow and PR process, and the same language rule: Vietnamese UI, English code and docs. Claude Code and Antigravity are peers.

The conventions are one short file instead of eight.

## Consequences

- Fixes to shared parts (auth, drawer, CI) have to be copied by hand between the two repositories.
- Personal data (weight, menus, prices) never enters this repository. It is imported in the app.

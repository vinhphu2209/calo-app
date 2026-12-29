# Changelog

Format: [Keep a Changelog](https://keepachangelog.com). Versions: [SemVer](https://semver.org).

## [Unreleased]

### Fixed

- Offline: the app opens with everything that was logged before, so adding to a food no longer replaces an earlier entry. It loads the newest data when the connection returns.
- Offline: another day no longer shows the page of today.
- When the session has ended, waiting changes ask to sign in instead of waiting for a connection.
- A quantity above 10,000 is refused on the keypad, not reported as a network problem.

## [0.1.1] - 2026-12-29

### Changed

- Built with TypeScript 6, newer icons and the types of Node 22. Nothing looks or works differently.

### Security

- The setup of the hosted database no longer has a sample password; the role `calo_owner` cannot sign in until a later migration needs it.

## [0.1.0] - 2026-12-29

### Added

- Today screen: add foods with a calculator keypad, mark them as planned or eaten, eat a part, copy earlier days, save templates, and see every nutrient against its target.
- Foods: add them from the pasted answer of any AI chat, or by hand; correct, hide and delete them.
- Goal and weight: cut, maintain or bulk; targets follow the newest weight; trend line.
- Week: every nutrient and every food per day, with averages.
- Backup: export and import everything as one file.
- Offline: the app opens and logs food without a connection, and sends it later.

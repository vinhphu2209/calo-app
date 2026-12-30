# Changelog

Format: [Keep a Changelog](https://keepachangelog.com). Versions: [SemVer](https://semver.org).

## [Unreleased]

## [0.4.1] - 2026-12-30

### Changed

- Above the goal, a progress bar stands for the whole total, with a mark at the goal, and only the part above it is red. Eaten and planned calories are named under the bar, and planned food is "Dự kiến vượt" instead of "Vượt".

## [0.4.0] - 2026-12-30

### Added

- "Ăn ngoài" logs a meal that is eaten out straight to the day that is shown. A photo and a prompt go to any AI app through the share sheet, and the answer is pasted back; or only the name and calories are typed. A dish eaten once can stay out of the food list.

### Fixed

- The "Thêm món" drawer is closed after coming back from a page that it links to.

## [0.3.0] - 2026-12-30

### Added

- A partly eaten food opens at the eaten amount, with one tap for half or all of what is left.
- Offline: the days from a week ago to a week ahead can be opened. A day that the phone does not know says so.
- Offline: a day can be filled in from the day before, the week before or a template. It is sent when the connection returns, and can be undone.
- A template can be edited: its name, its quantities and its foods, with the calories and protein it adds up to.
- The weight chart shows 30 days, 90 days or everything, with the average of 7 days as a line and each weighing as a dot. It tells the pace in kg per week once there is enough data.

### Changed

- Filling in a day and "all eaten" send one request instead of one per food.

## [0.2.0] - 2026-12-30

### Added

- One tap adds a food with its last quantity, as planned or as eaten.
- While typing a quantity, the app shows what is left of calories and protein after this food, and offers the quantity that reaches the goal.
- One button marks everything of the day as eaten.
- Undo, for a one-tap add, a removed food, "all eaten", and a deleted weight or template.
- Missing nutrients of existing foods can be filled in from the pasted answer of any AI chat. Known values never change; a food with very different calories is left out until it is chosen.

### Changed

- Deleting a food for good asks first, because it also leaves the templates.

## [0.1.2] - 2026-12-29

### Fixed

- Offline: the app opens with everything that was logged before, so adding to a food no longer replaces an earlier entry. It loads the newest data when the connection returns.
- Offline: another day no longer shows the page of today.
- When the session has ended, waiting changes ask to sign in instead of waiting for a connection.
- A quantity above 10,000 is refused on the keypad, not reported as a network problem.
- Saving the goal no longer overwrites a newer weight, and an empty percentage no longer blocks "maintain".
- The date on the weight screen moves on to the new day when the app stays open overnight.
- Changing a food shows how much counts as eaten before it is saved. Typing 0 in total and an amount in eaten no longer removes the food.
- A price typed as `15.000` or `15,000` is fifteen thousand, not 15.
- Pasted AI answers: `1,200` is read as 1200; doubtful numbers, skipped columns and a missing unit are pointed out.
- A nutrient that a food has no data for is shown as `?` or `≥`, and is no longer coloured as too low. This also holds for the Today card, the averages of the week and the cost.
- Dark mode follows the phone.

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

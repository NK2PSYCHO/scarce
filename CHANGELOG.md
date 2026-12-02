# Changelog

All notable changes to the "scarce" extension are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
Versions below `0.1.0` are alpha: behaviour and the stored data format may
change without notice.

## [Unreleased]

## [0.0.1] - 2026-12-02

### Added

- Add as Cairn: capture selected code, file path (relative to a chosen root), and line range
  from the editor context menu.
- Sidebar webview (React) with a reusable add/edit form, severity (`normal`, `high`,
  `critical`) and a required comment.
- Change the root folder a cairn's path is relative to; remembered per workspace folder.
- Local persistence of cairns as JSON in the extension's global storage, with atomic writes.
- Scoped sidebar views: global open cairns grouped by repository; workspace repo view grouped
  by file and severity; active-file view with **This file** and **Repo** tabs.
- Edit a cairn's comment and severity in every scope using the same form as add.
- Delete a cairn in every scope, with native confirmation.
- Resolve a cairn one-way (`resolved: true` and `resolvedAt`); show resolved cairns in an
  expanded **Resolved** section on **This file**, with **Remove** as the only action.
- Click behaviour: snippets longer than 3 lines expand/collapse; other card clicks navigate
  to the associated lines; buttons never navigate.
- Open cairns outside the active workspace in a new window and navigate to their recorded lines.
- Refresh the sidebar when the window regains focus, so changes from another window appear.
- Preserve a corrupt `cairns.json` and show a red sidebar error instead of overwriting the file.
- Manual test plan (`docs/MANUAL_TESTING.md`) and architecture notes.
- Extension icon.

[Unreleased]: https://github.com/NK2PSYCHO/scarce/compare/v0.0.1...HEAD
[0.0.1]: https://github.com/NK2PSYCHO/scarce/releases/tag/v0.0.1

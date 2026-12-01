# Alpha scope

Alpha is the first usable release: a **personal, local-only** cairn workflow
with complete CRUD, scoped views and navigation. It proves the save, view, jump,
edit, resolve and delete loop. Everything else in the [roadmap](#roadmap) comes later.

## In scope

| Area     | Behaviour                                                                                              |
| -------- | ------------------------------------------------------------------------------------------------------ |
| Create   | Select code, **Add as Cairn**, fill comment and severity, Save. Path, lines and snippet are read-only. |
| Read     | Scoped views: global by repo, repo by file/severity, or **This file** / **Repo** tabs.                 |
| Navigate | Open a cairn's file and select its lines; outside-workspace cairns open a new window.                  |
| Update   | Edit comment and severity with the add form, in every scope.                                           |
| Delete   | Delete in every scope, with native confirmation.                                                       |
| Resolve  | One-way, no Reopen; resolved cairns appear under **Resolved**. **Remove** deletes them.                |
| Click    | Snippets over 3 lines expand/collapse; other card clicks navigate; buttons never navigate.             |
| Storage  | One JSON file in the extension's global storage. See [ARCHITECTURE.md](ARCHITECTURE.md).               |

### Scoped views

- No workspace: open cairns are grouped by repository (`rootPath`); repo groups
  are collapsed by default. There are no tabs.
- Workspace open, no active file: the repo view is grouped by file, then severity.
  File and severity groups are expanded by default.
- Active `file:` text editor: **This file** is the default tab; **Repo** shows the
  workspace view. Output panels and diff editors use the repo view.
- Resolved cairns are hidden from repo and global views. A file with no cairns
  shows an empty state; empty groups are not rendered. Collapse state is not saved.

### Resolve

Resolve is a one-way operation (`resolved: true` and `resolvedAt` in one patch).
There is no Reopen action. Resolved cairns appear in an expanded **Resolved**
section in **This file** only. **Remove** is their only action and deletes them
after native confirmation. Clicking a resolved card follows the same snippet/card
click rules.

See [Known limitations](ARCHITECTURE.md#known-limitations) for current constraints.

## Out of scope (deliberately)

- Notifications (toast/modal, frequency setting and active-file-only) (Beta).
- Editing the snippet or line range (Beta).
- Drift detection: shifted, stale, renamed or deleted files (v0.1).
- Export, settings page and marketplace listing (v0.2).
- Shared/team cairns, authorship and collision handling (v0.3, v0.4).

## Definition of done

Alpha is releasable when all of the following hold:

1. Every item in "In scope" works end to end in the Extension Development Host.
2. Every test in [MANUAL_TESTING.md](MANUAL_TESTING.md) marked **Alpha** passes
   on the release candidate, and its "Last verified" line is updated.
3. `pnpm check-types`, `pnpm lint`, `pnpm format:check`,
   `pnpm --filter scarce-ui test` and `pnpm test` pass locally and in CI.
4. `CHANGELOG.md` is up to date and the release steps in
   [RELEASING.md](RELEASING.md) are done.

## Roadmap

| Release | Theme                                                            |
| ------- | ---------------------------------------------------------------- |
| Alpha   | Personal local CRUD, scoped views and navigation (this document) |
| Beta    | Notifications and snippet/line-range editing                     |
| v0.1    | Drift detection (shifted, stale, renamed, deleted)               |
| v0.2    | Export, settings, marketplace polish                             |
| v0.3    | Shared/team cairns, phase 1                                      |
| v0.4    | Team collision handling and ownership                            |
| v1.0    | Stability pass, merge-conflict behaviour, full docs              |

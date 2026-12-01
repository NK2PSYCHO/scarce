# Scarce

Context-based to-do and notes for VS Code. Attach a comment to a piece of code
(a **cairn**) and find it again later, right where it matters.

> **Status:** Alpha (`0.0.x`). Personal, local-only cairns; the alpha feature scope is
> implemented. See the [changelog](CHANGELOG.md) and [alpha scope](docs/ALPHA.md).

## Features (alpha)

- Capture selected code as a cairn with a comment, severity (`normal`, `high`,
  `critical`), file path, and line range.
- Browse open cairns in three scopes:
  - No workspace: global view grouped by repository.
  - Workspace, no active file: repo view grouped by file and severity.
  - Active `file:` text editor: **This file** and **Repo** tabs, with **This file**
    selected by default.
- Edit comments and severity, or delete cairns with native confirmation, in every
  scope.
- Resolve cairns one-way from **This file**. Resolved cairns appear in **Resolved**
  and are hidden from repo and global views. **Remove** permanently deletes them;
  there is no Reopen action.
- Expand/collapse snippets longer than three lines; click elsewhere on a card to
  navigate to its lines. Action buttons do not navigate.

## Usage

### Add a cairn

1. In an active text file, select the code to remember.
2. Right-click the selection and choose **Add as Cairn**.
3. Enter a comment, choose a severity, and click Save.

The file path, line range, and captured snippet are recorded with the cairn.

### Browse and navigate

Open **Scarce** from the Activity Bar. The sidebar scope follows the active editor:

- With no workspace open, it shows open cairns grouped by repository.
- With a workspace but no active file, it shows the repo view grouped by file and
  severity.
- With an active `file:` text editor, **This file** shows that file's cairns and
  **Repo** shows the workspace's cairns. **This file** is selected by default.
- Output panels and diff editors use the repo view.

Click a card outside its snippet area to open the file and select the recorded
lines. For cairns outside the open workspace, Scarce opens the repository in a
new window and navigates to the recorded lines. Clicking a snippet longer than
three lines expands or collapses it without navigating.

### Edit, delete, and resolve

- **Edit** changes a cairn's comment and severity and is available in every scope.
- **Delete** is available in every scope and uses native confirmation.
- **Resolve** is available only in **This file**. It is one-way; resolved cairns
  move to the **Resolved** section. Use **Remove** to permanently delete one.

### Known limitations

- Notifications and editing the captured snippet or line range are planned for Beta.
- Cairn locations are not drift-tracked when code moves or changes; drift
  tracking is planned for v0.1.
- Concurrent writes from separate VS Code windows can overwrite one another
  (last-write-wins); delete and resolve are not atomic. See the
  [architecture notes](docs/ARCHITECTURE.md#known-limitations) for details and
  the planned v1.0 fix.
- Choosing a subfolder as the repository root can show one repository as two
  groups, and navigation opens the selected subfolder.
- The selected tab stays selected when switching active files.
- Behavior when the repository is already open in another VS Code window is
  still being verified.

## Development

### Prerequisites

- [Node.js](https://nodejs.org/) 22
- [pnpm](https://pnpm.io/) (the exact version is pinned in `package.json`
  under `packageManager`; use [Corepack](https://nodejs.org/api/corepack.html):
  `corepack enable`)
- VS Code `^1.134.0`
- Git

### Setup

```bash
git clone https://github.com/NK2PSYCHO/scarce.git
cd scarce
pnpm install
```

### Run locally

1. Build the webview UI: `pnpm build:ui`
2. Open the repo in VS Code and press **F5** to launch the Extension
   Development Host.
3. In the new window, open a folder, select some code, right-click, and choose
   **Add as Cairn**. Open the Scarce icon in the activity bar to see the sidebar.

For a rebuild-on-save loop, run `pnpm watch` (extension bundle and type-check)
and `pnpm watch:ui` (webview) in separate terminals, then reload the
Extension Development Host (**Developer: Reload Window**) after changes.

### Test

| What                              | Command                                                 |
| --------------------------------- | ------------------------------------------------------- |
| Type-check (extension + UI)       | `pnpm check-types`                                      |
| Lint                              | `pnpm lint`                                             |
| Formatting                        | `pnpm format:check` (fix with `pnpm format`)            |
| UI unit tests (Vitest)            | `pnpm --filter scarce-ui test`                          |
| Extension tests (VS Code host)    | `pnpm test`                                             |
| Manual checks (theme, layout, UX) | follow [docs/MANUAL_TESTING.md](docs/MANUAL_TESTING.md) |

`pnpm test` downloads and launches a real VS Code instance. On Linux without a
display, run it under `xvfb-run -a pnpm test`.

**WSL without a login session:** if `pnpm test` fails with
`listen EACCES ... /run/user/<uid>/vscode-...sock`, `/run/user/<uid>` does not
exist. Either enable lingering (requires systemd enabled in `/etc/wsl.conf`):

```bash
sudo loginctl enable-linger "$USER"
```

or do a one-off run with a private runtime dir:

```bash
mkdir -p ~/.xdg-runtime && chmod 700 ~/.xdg-runtime
XDG_RUNTIME_DIR="$HOME/.xdg-runtime" pnpm test
```

Contributing? See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)

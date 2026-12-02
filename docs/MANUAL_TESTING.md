# Manual test plan

Automated tests (Vitest for the UI, `pnpm test` for the extension host) cover
logic. This plan covers what only a human sees: theme, layout, flow, real files,
and behaviour across VS Code windows.

## How to use

1. Prepare: `pnpm install && pnpm build:ui`.
2. Open the repo in VS Code and press **F5** (Extension Development Host).
3. In the new window, open a scratch folder containing at least two text files
   with several lines of code each.
4. Follow each test's steps exactly. Report failures as
   "fails MT-05 step 3" with the observed result.

**Reset between runs:** close the Extension Development Host, delete `cairns.json`
from the extension's global storage folder (`globalStorage/nk2psycho.scarce/` inside
the Extension Development Host's user data directory), then press **F5** again.

After a release candidate passes, update every "Last verified" line.

## Tests

### MT-01: Empty state in each scope (Alpha)

Preconditions: fresh storage with no `cairns.json` or saved cairns.
Steps:

1. Close the workspace folder and open the Scarce sidebar.
2. Open an empty scratch workspace folder without opening a file, then open the Scarce sidebar.
3. Open an empty text file in that workspace and open the Scarce sidebar.

Expected: step 1 shows the global-view empty message; step 2 shows the repo-view
empty message; step 3 selects **This file** by default and shows the file-view
empty message. The empty message is appropriate to each scope and differs
between the three scopes. No scope shows fixture or sample cairns.
Last verified: not yet verified

### MT-02: Add form shows captured context (Alpha)

Preconditions: an active `file:` text editor has lines 3 to 5 selected.
Steps:

1. Right-click the selection and choose **Add as Cairn**.

Expected: the sidebar replaces the current view with the form. Root and file
path (relative, forward slashes) are shown, and the captured snippet includes
"(3 - 5)". The captured file path and snippet are read-only. Comment is empty
and severity is Normal. Save and Cancel are shown.
Last verified: not yet verified

### MT-03: Add and save a cairn (Alpha)

Preconditions: MT-02 form open.
Steps:

1. Type a comment.
2. Choose severity High.
3. Click Save.

Expected: the form closes, the previous scope is restored, and the new cairn
appears in that scope with its file, "Lines 3–5", High badge, comment, and
snippet.
Last verified: not yet verified

### MT-04: Comment is required (Alpha)

Preconditions: add form open.
Steps:

1. Leave the comment empty, or type only spaces, and click Save.

Expected: "Comment is required" appears; nothing is saved; the form stays open.
Last verified: not yet verified

### MT-05: Cancel discards the draft (Alpha)

Preconditions: add form open with some text typed; note the current scope and tab.
Steps:

1. Click Cancel.

Expected: the form closes and returns to the same scope and selected tab; no
cairn was added.
Last verified: not yet verified

### MT-06: Empty selection is rejected (Alpha)

Preconditions: an active `file:` text editor has nothing selected (or only whitespace selected).
Steps:

1. Run **Add as Cairn**.

Expected: an error message says to select some code; the sidebar view does not
change and no cairn is added.
Last verified: not yet verified

### MT-07: Change root when adding a cairn (Alpha)

Preconditions: add form open for a file in a subfolder.
Steps:

1. On the add form, click **Change...** and pick a parent folder that contains the file.
2. Click **Change...** again and pick a folder that does NOT contain the file.

Expected: step 1 updates root and relative path without clearing the comment.
Step 2 shows an error and keeps the previous root. The remembered root is
reused for the next cairn in the same workspace folder. This control is not
available when editing an existing cairn.
Last verified: not yet verified

### MT-08: Severity groups and ordering (Alpha)

Preconditions: in one workspace file, save at least one Normal, one Critical,
and one High cairn; include another file with cairns of different severities.
Steps:

1. Open the **Repo** view and expand a file group.
2. Open **This file** for a file containing cairns of different severities.

Expected: cairns are grouped by file and then severity in the repo view, and
by severity in **This file**. Severity groups appear in Critical, High, Normal
order. Empty severity groups are not rendered; this is not a flat, globally
sorted cairn list.
Last verified: not yet verified

### MT-09: Snippet click versus card click (Alpha)

Preconditions: a cairn exists with a snippet longer than 3 lines.
Steps:

1. Click the snippet area of the cairn.
2. Click the snippet area again.
3. Click another part of the same card outside the snippet.

Expected: steps 1 and 2 expand and collapse the snippet without navigating.
Step 3 opens the associated file and navigates to the cairn's recorded lines.
Last verified: not yet verified

### MT-10: Navigate to a missing file (Alpha)

Preconditions: a cairn exists; then delete or rename its file on disk.
Steps:

1. Click the cairn card outside the snippet area.

Expected: a warning is shown; the cairn remains in the list and is unchanged;
there is no crash.
Last verified: not yet verified

### MT-11: Edit a cairn and return to the current scope (Alpha)

Preconditions: at least one cairn exists in the current scope; note the current
scope and selected tab.
Steps:

1. Click **Edit** on a cairn.
2. Confirm the existing comment and severity are pre-filled.
3. Change the comment and severity, then Save.
4. Edit the cairn again and click Cancel.

Expected: after Save, the form closes and the same scope and tab are shown with
the updated comment and severity; the cairn is regrouped if its severity
changed. Cancel leaves the cairn unchanged and also returns to the same scope
and tab.
Last verified: not yet verified

### MT-12: Delete a cairn and return to the current scope (Alpha)

Preconditions: at least two cairns exist in the current scope; note the current
scope and selected tab.
Steps:

1. Click **Delete** on one cairn.
2. Dismiss the native confirmation dialog.
3. Click **Delete** again and confirm.

Expected: step 2 changes nothing. Step 3 removes only that cairn, closes the
dialog, and leaves the sidebar in the same scope and selected tab.
Last verified: not yet verified

### MT-13: Resolve and remove a cairn (Alpha)

Preconditions: at least two unresolved cairns exist for the active file, and
**This file** is selected.
Steps:

1. Click **Resolve** on one cairn.
2. Expand or inspect the **Resolved** section.
3. Confirm there is no **Reopen** action.
4. Click **Remove** on the resolved cairn and confirm the native dialog.

Expected: step 1 marks the cairn resolved; it is not deleted. It appears in the
expanded **Resolved** section, separate from unresolved severity groups. There
is no Reopen action. Step 4 permanently deletes that resolved cairn.
Last verified: not yet verified

### MT-14: Resolved state persists across reloads (Alpha)

Preconditions: several cairns exist, including at least one resolved cairn.
Steps:

1. Run **Developer: Reload Window** in the Extension Development Host.
2. Open the Scarce sidebar and select the file containing the resolved cairn.

Expected: comments, severities, unresolved/resolved state, and resolved
cairns' presence in the **Resolved** section are intact. No Reopen action is
available.
Last verified: not yet verified

### MT-15: Corrupt storage file shows a recoverable list error (Alpha)

Preconditions: stop the extension, then replace the contents of `cairns.json`
with `not json`.
Steps:

1. Start the extension and open the Scarce sidebar.
2. Verify the error is visible in the list view.
3. Fix `cairns.json` by restoring a valid copy, then return focus to the window.

Expected: step 1 shows a red list error; the corrupt file is NOT overwritten
(verify its contents are still `not json` before repairing it). After step 3,
the error clears and the list becomes usable again.
Last verified: not yet verified

### MT-16: Narrow sidebar and themes (Alpha)

Preconditions: several cairns including a very long file path and long comment.
Steps:

1. Drag the sidebar to its minimum width.
2. Switch to a light theme, a dark theme, and a high-contrast theme.

Expected: no horizontal scrolling of the page, long paths truncate or wrap
inside the card, buttons remain reachable, and text is legible in every theme.
Last verified: not yet verified

### MT-17: Sidebar hidden and shown mid-form (Alpha)

Preconditions: add form open with text typed.
Steps:

1. Switch to the Explorer view, then back to Scarce.

Expected: the form and typed text are still there; the view retains its context.
Last verified: not yet verified

### MT-18: Three scoped views (Alpha)

Preconditions: at least two repositories are available, with open cairns in
multiple files and at least one cairn for the active file.
Steps:

1. Close the workspace folder and open the Scarce sidebar.
2. Open one of the repositories as a workspace, without opening a file.
3. Open a file that has cairns.

Expected: step 1 shows the global view, grouped by repository (`rootPath`),
with repo groups collapsed by default and no tabs. Step 2 shows the repo view,
grouped by file and then severity, with file and severity groups expanded by
default and no file tabs. Step 3 shows **This file** and **Repo** tabs, with
**This file** selected by default.
Last verified: not yet verified

### MT-19: Tabs and default tab (Alpha)

Preconditions: an active `file:` text editor is open in a workspace that has
cairns for the active file and for other files.
Steps:

1. Open the Scarce sidebar.
2. Select **Repo**.
3. Select **This file**.

Expected: both tabs are available only for an active `file:` text editor.
**This file** is selected by default and shows only the active file's cairns;
**Repo** shows the workspace's cairns grouped by file and severity. Switching
tabs does not alter or resolve any cairns.
Last verified: not yet verified

### MT-20: Selected tab is kept when switching files (Alpha)

Preconditions: two files in the workspace both have cairns; **Repo** is selected.
Steps:

1. Switch the active editor from the first file to the second file.
2. Select **This file**, then switch back to the first file.

Expected: after step 1, **Repo** remains selected. After step 2, **This file**
remains selected. The selected tab is retained when the active file changes.
Last verified: not yet verified

### MT-21: Output panel and diff editor use the repo view (Alpha)

Preconditions: a workspace is open and contains cairns; at least one text file
has been opened.
Steps:

1. Focus the Output panel.
2. Open a diff editor and make it the active editor.

Expected: neither context is treated as an active file. The sidebar shows the
repo view, not file-scoped tabs or **This file** content.
Last verified: not yet verified

### MT-22: Refresh when the window regains focus (Alpha)

Preconditions: the same workspace is open in two VS Code windows; the first
window's Scarce sidebar is visible.
Steps:

1. In the second window, add and save a cairn.
2. Return focus to the first window.

Expected: the first window refreshes its sidebar and shows the new cairn
without requiring a manual reload.
Last verified: not yet verified

### MT-23: Edit in every scope and handle a missing cairn (Alpha)

Preconditions: cairns exist in the global view, repo view, and **This file** view.
Steps:

1. In each scope, click **Edit** on a cairn.
2. Inspect the form, then Cancel; repeat and save a comment or severity change.
3. Confirm the edit form has no **Change...** control for changing the root.
4. In one window, open Edit for a cairn. Before saving, remove that cairn from
   another window, then attempt to Save in the first window.
5. Click Cancel after the not-found error.

Expected: Edit is available in all three scopes and changes only comment and
severity. The edit form shows the existing path, lines, and snippet as read-only
and has no **Change...** control. On step 4, a "was not found" error is shown
and no replacement cairn is created. Cancel closes the form and returns to the
same scope and selected tab.
Last verified: not yet verified

### MT-24: Delete in every scope and handle an already-removed cairn (Alpha)

Preconditions: multiple cairns exist in the global view, repo view, and
**This file** view.
Steps:

1. In each scope, click **Delete** on a cairn and inspect the confirmation.
2. Cancel the dialog; verify the cairn remains. Repeat and confirm deletion.
3. In one window, open the delete confirmation for a cairn. Before confirming,
   delete the same cairn from another window, then confirm in the first window.

Expected: Delete is available in every scope and uses the native confirmation
dialog. Cancel leaves the cairn unchanged; confirmation deletes it and returns
to the same scope and selected tab. Step 3 shows an already-removed warning
without crashing or deleting another cairn.
Last verified: not yet verified

### MT-25: Resolve is limited to This file (Alpha)

Preconditions: the active file has unresolved cairns; other cairns exist in
the workspace and in another repository.
Steps:

1. Select **Repo** while a file is active.
2. Switch to the repo view with no active file.
3. Close the workspace folder to show the global view.
4. Reopen the workspace, open the file, and select **This file**.
5. Resolve all unresolved cairns for that file.
6. Inspect the file view after all its cairns are resolved.

Expected: **Resolve** is not available in **Repo**, repo, or global views. It is
available only in **This file**. Resolved cairns are hidden from repo and global
views. In a file with only resolved cairns, the file view shows the resolved
state hint and the expanded **Resolved** section; it does not show unresolved
severity groups. The **Resolved** section is expanded by default.
Last verified: not yet verified

### MT-26: Card, snippet, and button click behaviour (Alpha)

Preconditions: an unresolved and a resolved cairn exist for an open file; at
least one snippet is longer than 3 lines.
Steps:

1. Click a long snippet to expand it, then click it again to collapse it.
2. Click another part of the card outside the snippet.
3. Click the Edit, Delete, Resolve, or Remove button on the applicable cards.
4. Repeat the snippet and card clicks on a resolved cairn.

Expected: snippets longer than 3 lines expand/collapse without navigation.
Clicking elsewhere on a card navigates to its recorded lines. Buttons perform
their own action and never trigger card navigation. The same snippet/card
behaviour applies to resolved cards.
Last verified: not yet verified

### MT-27: Global-view navigation opens a new window on the recorded lines (Alpha)

Preconditions: no workspace is open; a global-view cairn exists for a file in
a repository that is not open in the current window.
Steps:

1. In the global view, click the cairn card outside its snippet area.

Expected: the repository opens in a new VS Code window and the target file
opens at the cairn's recorded lines. The new window treats the file as active,
with **This file** selected.
Last verified: not yet verified

### MT-28: Missing repository folder warns (Alpha)

Preconditions: a global-view cairn exists for a repository folder that has
since been moved or deleted.
Steps:

1. In the global view, click the cairn card outside its snippet area.

Expected: a warning explains that the repository folder is missing. No window
or navigation failure crashes the extension, and the cairn remains stored.
Last verified: not yet verified

### MT-29: Navigation works when the new window's sidebar is closed (Alpha)

Preconditions: no workspace is open; a global-view cairn exists for a
repository that is not open in the current window.
Steps:

1. In the current window, show the global view and click the cairn card outside
   its snippet area.
2. In the new window, leave the Scarce sidebar closed while navigation completes.
3. Open the Scarce sidebar in the new window.

Expected: the new window opens the repository and navigates to the recorded
lines even though its sidebar was closed. Opening the sidebar afterward shows
the correct file scope.
Last verified: not yet verified

### MT-30: Repository already open in another window (Alpha)

Preconditions: the same repository is open in one VS Code window; a second
window has no workspace open and shows the global view for that repository's
cairn.
Steps:

1. In the second window, click the cairn card outside its snippet area.
2. Observe which window receives focus, whether another window opens, and
   whether the target file's recorded lines are selected.

Expected: record the observed result, including the focused window and final
file/line selection. Do not assume a particular existing-window reuse or
new-window behaviour; this test documents the result for the known limitation.
Last verified: not yet verified

### MT-31: Navigate to a file that has shrunk (Alpha)

Preconditions: a file has at least 10 lines and contains a saved cairn whose
recorded range is lines 8-10.
Steps:

1. Remove all lines after line 4 from the file and save it.
2. In the Scarce sidebar, click the cairn card outside its snippet area.

Expected: the file opens without an error and the selection is clamped to the
last remaining line (line 4). The cairn remains stored with its original
recorded line range; navigation does not rewrite it.
Last verified: not yet verified

# Security Policy

## Supported versions

Scarce is in alpha. Only the latest release receives fixes.

## Reporting a vulnerability

Please do **not** open a public issue. Report privately through GitHub:
**Security tab > Report a vulnerability** on
<https://github.com/NK2PSYCHO/scarce>.

Include the affected version, steps to reproduce, and the impact. You can
expect an acknowledgement within a few days. Fixes are released as soon as
practical and credited in the changelog unless you prefer otherwise.

## Scope notes

Scarce stores Cairns, including copied code snippets and comments, as plain text
in `cairns.json` under VS Code's extension global storage directory. Scarce does
not encrypt this data or make network requests. Do not store secrets in Cairn
comments or snippets.

## File paths

Each Cairn stores an absolute root-folder path (`rootPath`) and a file path
relative to that root (`filePath`). Together, these values identify the source
file's absolute path and can reveal local directory structure, including folder
and project names.

## Cross-window pending navigation

When a Cairn is opened in a new window, Scarce writes a temporary
pending-navigation record to VS Code's global state. The record contains only
the Cairn ID (`id`) and the creation timestamp (`at`, in milliseconds since
the Unix epoch). It does not contain the Cairn's code snippet, comment, or file
path. The record expires after two minutes.

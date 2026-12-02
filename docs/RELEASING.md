# Releasing

Scarce follows [Semantic Versioning](https://semver.org/). Versions below
`0.1.0` are alpha. The Marketplace listing is planned for v0.2; until then,
releases are GitHub releases with an attached `.vsix`.

## Checklist

1. Confirm [ALPHA.md](ALPHA.md) "Definition of done" is met.
2. Run the full manual plan ([MANUAL_TESTING.md](MANUAL_TESTING.md)) on the
   release candidate and update every "Last verified" line.
3. Confirm that the local checks in [ALPHA.md](ALPHA.md)'s
   "Definition of done" pass. Verify CI for the release commit after pushing
   it in step 8.
4. In `CHANGELOG.md`, rename `[Unreleased]` to `[x.y.z] - YYYY-MM-DD`, add a
   fresh empty `[Unreleased]` above it, and update the compare links. Point
   `[Unreleased]` to `compare/vX.Y.Z...HEAD` and the new version to
   `compare/vPREVIOUS...vX.Y.Z` (use its GitHub release page for the first
   tagged release).
5. Bump `version` in `package.json` (no `v` prefix there).
6. Build the package:

   ```bash
   pnpm install --frozen-lockfile
   pnpm dlx @vscode/vsce package --no-dependencies
   ```

   `@vscode/vsce` is not a project dependency, so `pnpm dlx` runs it without
   changing `package.json` or the lockfile. VSCE runs `vscode:prepublish`
   before packaging; here that script runs `pnpm run package`, which builds
   the UI, checks types, runs lint, and creates the production extension bundle.

7. Install the `.vsix` in a clean VS Code profile
   (**Extensions: Install from VSIX...**) and run MT-01 to MT-03 as a smoke test.
8. Commit and push the version and changelog update to `main`:

   ```bash
   git add package.json CHANGELOG.md
   git commit -m "chore(release): vX.Y.Z"
   git push origin main
   ```

   The current CI workflow runs on pushes and pull requests targeting `main`,
   and on manual dispatch. It checks types, lint, formatting and UI tests,
   builds the production bundles, and runs extension tests on Linux, Windows,
   and macOS. It does not publish a release, and tag pushes do not trigger CI.
   Wait for the CI run on this release commit to pass before creating the tag.

   ```bash
   git tag -a vX.Y.Z -m "vX.Y.Z"
   git push origin vX.Y.Z
   ```

9. Create a GitHub release from the tag, mark it **pre-release** while below
   `0.1.0`, paste the changelog section, and attach the `.vsix`.

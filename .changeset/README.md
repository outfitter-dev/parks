# Changesets

Add a changeset with `bun run changeset` when a pull request changes `@outfitter/parks` in a way its users would notice.

The summary becomes the package changelog, so write it for someone deciding whether and how to upgrade:

- Start with the consumer-visible impact, not the implementation or issue number.
- Include the migration when an import, prop, callback, token, class, command or required setup changes. Say that no migration is required when that would otherwise be ambiguous.
- Use `patch` for a compatible fix or refinement, `minor` for a new capability or an intentional breaking change while Parks is below 1.0, and `major` only for the eventual 1.0 boundary or a post-1.0 breaking change.
- Keep internal tooling, tests, showcase-only work and release machinery out of Changesets when they do not change the published package.

Run `bun run changeset:check` on pull requests. The guard requires a Changeset for published package files and for the version-matched authoring guides and notices that `prepack` includes, and validates each new or corrected entry with the Changesets parser.

Releases are cut from the changesets on `main`:

1. Each push to `main` updates a "chore: version packages" pull request that bumps the version and writes the changelog.
2. Once CI passes on it, the Queue version PR workflow verifies and queues the Outfitter app's own pull request at the commit CI tested. It accepts only removed Changesets, the changelog and the version lines in `package.json` and `bun.lock`; anything else stops for a person. The merge queue runs CI on the proposed merge before squash-merging it.
3. The push that merges it runs the Release workflow's checks and creates the GitHub tag and release. This workflow never writes to npm.
4. An authorized `forge release start` dispatches `npm-forge-publish.yml`, which builds and verifies the tarball, then publishes the exact GitHub release version to npm with provenance.

GitHub releases record the repository's version history, but they do not prove that a version was published to npm. Check `npm view @outfitter/parks versions --json` before giving an install command. When GitHub-only versions sit between two npm versions, write one cumulative upgrade note from the last installable version to the next one in [`docs/releases.md`](../docs/releases.md).

If GitHub release creation fails, re-run its failed jobs from the Actions tab. A re-run builds the commit that was merged, so it works even after `main` has moved on. Starting the Release workflow by hand from `main` also works while `main` holds no new Changesets. npm publication and recovery remain Forge-owned; do not publish manually from this repository.

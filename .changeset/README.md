# Changesets

Add a changeset with `bun run changeset` when a pull request changes `@outfitter/parks` in a way its users would notice.

Releases are cut from the changesets on `main`:

1. Each push to `main` updates a "chore: version packages" pull request that bumps the version and writes the changelog.
2. Merging that pull request needs the maintainer's go-ahead.
3. The push that merges it runs the Release workflow's `publish` job. It checks the repo, stages the version on npm through trusted publishing with provenance, and tags the release. The version becomes installable only when the maintainer approves it on npm with 2FA.

If that run fails, re-run its failed jobs from the Actions tab. A re-run builds the commit that was merged, so it works even after `main` has moved on. Starting the Release workflow by hand from `main` also works while `main` holds no new changesets. It fails with the reason when there is nothing to stage.

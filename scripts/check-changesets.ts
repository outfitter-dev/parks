import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

import { parseChangesetFile } from "@changesets/parse";

export type ChangedFile = { path: string; status?: string };

type PullRequestEvent = {
  pull_request?: {
    base?: { sha?: string };
    head?: { ref?: string; repo?: { full_name?: string }; sha?: string };
  };
  repository?: { full_name?: string };
};

const repo = path.dirname(import.meta.dirname);

export function isConsumerChange(filePath: string) {
  return (
    (filePath.startsWith("packages/parks/") &&
      filePath !== "packages/parks/CHANGELOG.md" &&
      filePath !== "packages/parks/components.json") ||
    ["docs/authoring.md", "docs/ui.md", "THIRD_PARTY_NOTICES.md"].includes(
      filePath
    )
  );
}

export function validateChangeset(source: string) {
  let changeset: ReturnType<typeof parseChangesetFile>;
  try {
    changeset = parseChangesetFile(source);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  if (
    changeset.releases.length !== 1 ||
    changeset.releases[0]?.name !== "@outfitter/parks" ||
    changeset.releases[0].type === "none"
  ) {
    return 'must target only "@outfitter/parks" with a patch, minor or major bump';
  }
  return changeset.summary ? null : "must include a consumer-facing summary";
}

export function evaluateChangesetCoverage(
  changedFiles: readonly ChangedFile[],
  readChangeset: (filePath: string) => string = (filePath) =>
    readFileSync(path.join(repo, filePath), "utf8")
) {
  const consumerChanges = changedFiles.filter((file) =>
    isConsumerChange(file.path)
  );
  const changesets = changedFiles.filter(
    (file) =>
      /^\.changeset\/[^/]+\.md$/u.test(file.path) &&
      file.path !== ".changeset/README.md" &&
      file.status !== "D"
  );
  const errors: string[] = [];
  if (consumerChanges.length > 0 && changesets.length === 0) {
    errors.push(
      `Consumer-facing changes require a .changeset/*.md entry: ${consumerChanges.map((file) => file.path).join(", ")}`
    );
  }
  for (const changeset of changesets) {
    const error = validateChangeset(readChangeset(changeset.path));
    if (error) {
      errors.push(`${changeset.path} ${error}`);
    }
  }
  return errors;
}

function changedFilesForPullRequest() {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath) {
    return;
  }
  const event = JSON.parse(readFileSync(eventPath, "utf8")) as PullRequestEvent;
  const pullRequest = event.pull_request;
  if (!pullRequest) {
    return;
  }
  if (
    pullRequest.head?.ref === "changeset-release/main" &&
    pullRequest.head.repo?.full_name === event.repository?.full_name
  ) {
    return [];
  }

  const base = pullRequest.base?.sha;
  const head = pullRequest.head?.sha;
  if (!base || !head) {
    throw new Error("pull request event is missing base or head SHA");
  }
  return execFileSync(
    "git",
    ["diff", "--no-renames", "--name-status", `${base}...${head}`],
    { cwd: repo, encoding: "utf8" }
  )
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [status, filePath] = line.split("\t");
      return { path: filePath ?? line, status };
    });
}

if (import.meta.main) {
  try {
    const changedFiles = changedFilesForPullRequest();
    if (changedFiles) {
      const errors = evaluateChangesetCoverage(changedFiles);
      for (const error of errors) {
        console.error(`parks: ${error}`);
      }
      process.exitCode = errors.length > 0 ? 1 : 0;
    } else {
      console.error("parks: changeset coverage skipped outside a source PR");
    }
  } catch (error) {
    console.error(
      `parks: ${error instanceof Error ? error.message : String(error)}`
    );
    process.exitCode = 1;
  }
}

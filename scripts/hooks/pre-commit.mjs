// The pre-commit hook, run by lefthook (lefthook.yml). It formats the staged
// files, then runs the lint and type checks through the same scripts as
// npm run check, so the two can't drift apart, then scans the staged changes
// for secrets. It skips the tests to stay quick; npm run check and CI run them.
// Like npm run check, it runs every step even when one fails, then prints a
// summary.
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { runAll } from "../test-all.mjs";

export const PRE_COMMIT_STEPS = [
  { name: "format", script: "hook:format-staged", what: "Prettier and ruff format on the staged files" },
  { name: "eslint", script: "check:eslint", what: "ESLint: frontend, end-to-end tests and scripts" },
  { name: "ruff", script: "check:ruff", what: "ruff check: lint, complexity and security rules for the backend" },
  { name: "types", script: "test:types", what: "TypeScript type check of the frontend and end-to-end tests" },
  { name: "ty", script: "check:ty", what: "ty: type check of the backend" },
  { name: "secrets", script: "check:secrets-staged", what: "gitleaks: secrets in the staged changes" },
];

export const GITLEAKS_MISSING =
  "The pre-commit hook needs gitleaks to scan for secrets, and it isn't installed. " +
  "On a Mac: brew install gitleaks. Otherwise: https://github.com/gitleaks/gitleaks/releases. Then commit again.";

function defaultHasCommand(command) {
  const result = spawnSync(command, ["version"], { stdio: "ignore", shell: process.platform === "win32" });
  return !result.error && result.status === 0;
}

// Returns the exit code: 0 lets the commit go ahead.
export function preCommit({ hasCommand = defaultHasCommand, error = console.error, ...options } = {}) {
  if (!hasCommand("gitleaks")) {
    error(GITLEAKS_MISSING);
    return 1;
  }
  return runAll({ suites: PRE_COMMIT_STEPS, title: "Pre-commit summary", noun: "checks", ...options });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exit(preCommit());
}

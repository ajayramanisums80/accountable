// npm run check: every check a tool can make (docs/STANDARDS.md section 1).
// Like npm test, it runs every step even when one fails, prints a summary,
// and exits with 1 if any step failed. The test steps are npm test's suites,
// so the TypeScript type check runs once. npm run check:quick leaves out the
// end-to-end tests, which take the longest.
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { runAll, SUITES } from "./test-all.mjs";

export const CHECKS = [
  {
    name: "prettier",
    script: "check:prettier",
    what: "Prettier: formatting of the TypeScript, JavaScript, CSS and JSON",
  },
  { name: "eslint", script: "check:eslint", what: "ESLint: frontend, end-to-end tests and scripts" },
  { name: "ruff-format", script: "check:ruff-format", what: "ruff format: formatting of the backend" },
  { name: "ruff", script: "check:ruff", what: "ruff check: lint, complexity and security rules for the backend" },
  { name: "ty", script: "check:ty", what: "ty: type check of the backend" },
  { name: "secrets-history", script: "check:secrets-history", what: "gitleaks: secrets in the git history" },
  {
    name: "secrets-folder",
    script: "check:secrets-folder",
    what: "gitleaks: secrets in the working folder, ignored files included",
  },
];

export function steps({ quick = false } = {}) {
  const tests = quick ? SUITES.filter((s) => s.name !== "e2e") : SUITES;
  return [...CHECKS, ...tests];
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const quick = process.argv.includes("--quick");
  process.exit(runAll({ suites: steps({ quick }), title: "Check summary", noun: "checks" }));
}

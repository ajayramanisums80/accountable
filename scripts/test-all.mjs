// Runs every test suite, even when an earlier one fails, then prints a summary
// and exits with 1 if any suite failed. Chaining the suites with && would stop
// at the first failure and hide whether the others pass. scripts/check.mjs
// runs the checks the same way, through runAll.
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, spawnOptions } from "./install-if-needed.mjs";

export const SUITES = [
  { name: "types", script: "test:types", what: "TypeScript type check of the frontend and end-to-end tests" },
  { name: "scripts", script: "test:scripts", what: "Node tests for the start scripts" },
  { name: "backend", script: "test:backend", what: "pytest" },
  { name: "frontend", script: "test:frontend", what: "Vitest" },
  { name: "e2e", script: "test:e2e", what: "Playwright in Chrome" },
];

function defaultRun(script) {
  const result = spawnSync("npm", ["run", script], { cwd: ROOT, ...spawnOptions() });
  return result.status ?? 1;
}

function seconds(ms) {
  return `${(ms / 1000).toFixed(1)}s`;
}

// Returns the exit code: 0 when every suite passed, 1 otherwise.
export function runAll({
  suites = SUITES,
  run = defaultRun,
  log = console.log,
  clock = Date.now,
  title = "Test summary",
  noun = "suites",
} = {}) {
  const results = [];
  for (const suite of suites) {
    log(`\n=== ${suite.name}: ${suite.what} ===\n`);
    const started = clock();
    const status = run(suite.script);
    results.push({ ...suite, passed: status === 0, time: clock() - started });
  }

  const width = Math.max(...suites.map((s) => s.name.length));
  log(`\n=== ${title} ===`);
  for (const r of results) {
    log(`  ${r.passed ? "passed" : "FAILED"}  ${r.name.padEnd(width)}  ${seconds(r.time)}`);
  }
  const failed = results.filter((r) => !r.passed);
  log(
    failed.length === 0
      ? `All ${results.length} ${noun} passed.`
      : `${failed.length} of ${results.length} ${noun} failed: ${failed.map((r) => r.name).join(", ")}.`,
  );
  return failed.length === 0 ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exit(runAll());
}

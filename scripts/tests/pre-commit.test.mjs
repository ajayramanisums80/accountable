import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GITLEAKS_MISSING, PRE_COMMIT_STEPS, preCommit } from "../hooks/pre-commit.mjs";
import { CHECKS } from "../check.mjs";
import { ROOT } from "../install-if-needed.mjs";

const packageJson = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

function fakeRun(statuses = {}) {
  const calls = [];
  return {
    calls,
    run: (script) => {
      calls.push(script);
      return statuses[script] ?? 0;
    },
  };
}

test("the hook formats first, then lints, type checks and scans the staged changes", () => {
  assert.deepEqual(
    PRE_COMMIT_STEPS.map((s) => s.script),
    ["hook:format-staged", "check:eslint", "check:ruff", "test:types", "check:ty", "check:secrets-staged"],
  );
});

test("its lint and type steps are the same scripts as npm run check's, so they can't drift apart", () => {
  const checkScripts = new Set([...CHECKS.map((c) => c.script), "test:types"]);
  for (const script of ["check:eslint", "check:ruff", "test:types", "check:ty"]) assert.ok(checkScripts.has(script));
  for (const step of PRE_COMMIT_STEPS) assert.ok(packageJson.scripts[step.script], `${step.script} is missing`);
});

test("it runs no tests, so it stays quick", () => {
  const tests = ["test:scripts", "test:backend", "test:frontend", "test:e2e"];
  for (const step of PRE_COMMIT_STEPS) assert.ok(!tests.includes(step.script), step.script);
});

test("the secret scan covers only the staged changes, redacted", () => {
  assert.equal(
    packageJson.scripts["check:secrets-staged"],
    "gitleaks git --pre-commit --staged --redact --verbose --no-banner",
  );
});

test("every step passing lets the commit go ahead", () => {
  const { run, calls } = fakeRun();
  assert.equal(preCommit({ hasCommand: () => true, run, log: () => {} }), 0);
  assert.equal(calls.length, PRE_COMMIT_STEPS.length);
});

test("a failing step refuses the commit, and the later steps still run", () => {
  const { run, calls } = fakeRun({ "check:eslint": 1 });
  const lines = [];
  assert.equal(preCommit({ hasCommand: () => true, run, log: (l) => lines.push(l), clock: () => 0 }), 1);
  assert.equal(calls.length, PRE_COMMIT_STEPS.length);
  assert.ok(lines.includes("\n=== Pre-commit summary ==="));
  assert.equal(lines.at(-1), "1 of 6 checks failed: eslint.");
});

test("without gitleaks it says where to get it, and refuses the commit", () => {
  const { run, calls } = fakeRun();
  const errors = [];
  assert.equal(preCommit({ hasCommand: (c) => c !== "gitleaks", run, error: (m) => errors.push(m) }), 1);
  assert.deepEqual(errors, [GITLEAKS_MISSING]);
  assert.match(GITLEAKS_MISSING, /brew install gitleaks/);
  assert.equal(calls.length, 0);
});

test("npm install sets the hooks up, and lefthook runs this script", () => {
  assert.equal(packageJson.scripts.prepare, "lefthook install");
  assert.match(readFileSync(join(ROOT, "lefthook.yml"), "utf8"), /run: node scripts\/hooks\/pre-commit\.mjs/);
});

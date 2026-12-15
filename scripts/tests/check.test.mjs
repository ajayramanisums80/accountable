import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { steps } from "../check.mjs";
import { AUDITS } from "../audit.mjs";
import { runAll, SUITES } from "../test-all.mjs";
import { ROOT } from "../install-if-needed.mjs";

const packageScripts = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).scripts;

function fakeRun(statuses) {
  const calls = [];
  const run = (script) => {
    calls.push(script);
    return statuses[script] ?? 0;
  };
  return { run, calls };
}

test("the full check runs every check and then all of npm test's suites", () => {
  const names = steps().map((s) => s.name);
  assert.deepEqual(names, [
    "prettier",
    "eslint",
    "ruff-format",
    "ruff",
    "ty",
    "secrets-history",
    "secrets-folder",
    ...SUITES.map((s) => s.name),
  ]);
});

test("the type check runs once", () => {
  const scripts = steps().map((s) => s.script);
  assert.equal(scripts.filter((s) => s === "test:types").length, 1);
});

test("the quick check runs the same steps without the end-to-end tests", () => {
  const quick = steps({ quick: true }).map((s) => s.name);
  assert.deepEqual(
    quick,
    steps()
      .map((s) => s.name)
      .filter((n) => n !== "e2e"),
  );
});

test("a failing check fails the run, and the later steps still run", () => {
  const { run, calls } = fakeRun({ "check:eslint": 1 });
  const lines = [];
  const code = runAll({
    suites: steps(),
    run,
    log: (l) => lines.push(l),
    clock: () => 0,
    title: "Check summary",
    noun: "checks",
  });
  assert.equal(code, 1);
  assert.equal(calls.length, steps().length);
  assert.ok(lines.includes("\n=== Check summary ==="));
  assert.equal(lines.at(-1), "1 of 12 checks failed: eslint.");
});

test("every check names a script that exists in package.json", () => {
  for (const step of steps()) assert.ok(packageScripts[step.script], `${step.script} is missing`);
  assert.equal(packageScripts.check, "node scripts/check.mjs");
  assert.equal(packageScripts["check:quick"], "node scripts/check.mjs --quick");
});

test("the dependency scans stay out of the check, because they need the internet", () => {
  for (const step of steps()) assert.doesNotMatch(packageScripts[step.script], /audit/);
});

test("the audit runs both dependency scans, each a script in package.json", () => {
  assert.deepEqual(
    AUDITS.map((a) => packageScripts[a.script]),
    [
      "npm audit --audit-level=high",
      "npm audit --audit-level=high --prefix tools/eslint",
      "uv run --with pip-audit pip-audit",
    ],
  );
  assert.equal(packageScripts.audit, "node scripts/audit.mjs");
});

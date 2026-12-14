import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runAll, SUITES } from "../test-all.mjs";
import { ROOT } from "../install-if-needed.mjs";

function fakeRun(statuses) {
  const calls = [];
  const run = (script) => {
    calls.push(script);
    return statuses[script] ?? 0;
  };
  return { run, calls };
}

const quiet = () => {};

test("every suite passing gives exit code 0", () => {
  const { run, calls } = fakeRun({});
  assert.equal(runAll({ run, log: quiet }), 0);
  assert.deepEqual(calls, ["test:types", "test:scripts", "test:backend", "test:frontend", "test:e2e"]);
});

test("a failing suite gives exit code 1, and the later suites still run", () => {
  const { run, calls } = fakeRun({ "test:backend": 1 });
  assert.equal(runAll({ run, log: quiet }), 1);
  assert.deepEqual(calls, ["test:types", "test:scripts", "test:backend", "test:frontend", "test:e2e"]);
});

test("a type error fails the run", () => {
  const { run } = fakeRun({ "test:types": 2 });
  assert.equal(runAll({ run, log: quiet }), 1);
});

test("only the last suite failing still fails the run", () => {
  const { run } = fakeRun({ "test:e2e": 1 });
  assert.equal(runAll({ run, log: quiet }), 1);
});

test("the summary names the failed suites", () => {
  const lines = [];
  const { run } = fakeRun({ "test:frontend": 2, "test:e2e": 1 });
  runAll({ run, log: (line) => lines.push(line), clock: () => 0 });
  assert.ok(lines.includes("  FAILED  frontend  0.0s"));
  assert.ok(lines.includes("  passed  backend   0.0s"));
  assert.equal(lines.at(-1), "2 of 5 suites failed: frontend, e2e.");
});

test("every suite names a script that exists in package.json", () => {
  const scripts = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).scripts;
  for (const suite of SUITES) assert.ok(scripts[suite.script], `${suite.script} is missing`);
  assert.equal(scripts.test, "node scripts/test-all.mjs");
});

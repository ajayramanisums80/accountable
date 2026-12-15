// Checks what the security scans workflow runs and when (harness practice 4,
// step 4c). workflows.test.mjs checks the settings every workflow shares.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "../install-if-needed.mjs";
import { readWorkflow } from "./workflow.mjs";

const { code, jobs } = readWorkflow("security.yml");
const job = (name) => jobs.find((j) => j.name === name);

test("the scans run on every push to any branch, every week, and by hand", () => {
  assert.match(code, /^ {2}push:\n {4}branches: \["\*\*"\]$/m);
  assert.match(code, /^ {2}schedule:\n {4}- cron: "\d+ \d+ \* \* \d"$/m);
  assert.match(code, /^ {2}workflow_dispatch:$/m);
});

test("there are two jobs, the dependency scan and CodeQL, and neither waits for the other", () => {
  assert.deepEqual(
    jobs.map((j) => j.name),
    ["dependencies", "sast"],
  );
  assert.doesNotMatch(code, /^ {4}needs:/m);
});

test("the dependency scan runs npm run audit, and a finding fails the run", () => {
  assert.match(job("dependencies").body, /^ {8}run: npm run audit$/m);
  assert.doesNotMatch(job("dependencies").body, /continue-on-error|\|\| true/);
  assert.match(job("dependencies").body, /^ {6}UV_LOCKED: "1"$/m);
});

// check.test.mjs checks which scans npm run audit runs.
test("pip-audit's version comes from uv.lock, so CI never runs an unreviewed release", () => {
  assert.match(readFileSync(join(ROOT, "uv.lock"), "utf8"), /^name = "pip-audit"$/m);
});

test("CodeQL covers the frontend and scripts, the backend, and the workflows themselves", () => {
  const { body } = job("sast");
  assert.match(body, /^ {8}language: \[javascript-typescript, python, actions\]$/m);
  assert.match(body, /^ {10}queries: security-extended$/m);
});

test("a high or critical CodeQL finding fails the run, after the findings are posted", () => {
  const { body, steps } = job("sast");
  const analyze = steps.findIndex((step) => step.body.includes("github/codeql-action/analyze@"));
  const gate = steps.findIndex((step) => step.body.includes("scripts/codeql-gate.mjs"));
  assert.ok(analyze >= 0 && gate > analyze, "the gate comes after the analysis");
  assert.match(steps[analyze].body, /^ {8}id: analyze$/m);
  assert.match(steps[gate].body, /^ {10}RESULTS: \$\{\{ steps\.analyze\.outputs\.sarif-output \}\}$/m);
  assert.match(steps[gate].body, /^ {8}run: node scripts\/codeql-gate\.mjs "\$RESULTS"$/m);
  assert.doesNotMatch(body, /continue-on-error|\|\| true|^ {8}if:|upload: (never|false)/m);
});

test("CodeQL leaves out only the course material and other students' work", () => {
  const ignored = job("sast").body.match(/paths-ignore:\n((?: {14}- .+\n)+)/);
  assert.ok(ignored, "no paths-ignore list");
  assert.deepEqual(
    ignored[1]
      .trim()
      .split("\n")
      .map((line) => line.trim().slice(2)),
    ["course", "community_contributions"],
  );
});

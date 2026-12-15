// The security settings every GitHub Actions workflow must keep
// (docs/security/security_applicability.md, section 3.5). It reads every file
// in .github/workflows/, so a new workflow is covered without a new test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readWorkflow, WORKFLOW_FILES } from "./workflow.mjs";

// The only write permission any job has, and the action that needs it.
const ALLOWED_WRITE = "security-events: write";
const NEEDS_WRITE = "github/codeql-action/analyze@";

test("the workflows are found", () => {
  assert.deepEqual([...WORKFLOW_FILES].sort(), ["ci.yml", "security.yml"]);
});

for (const file of WORKFLOW_FILES) {
  const { code, jobs } = readWorkflow(file);

  test(`${file}: each run's title starts with the workflow's name, so two runs of one push differ`, () => {
    const name = code.match(/^name: (.+)$/m)?.[1];
    const title = code.match(/^run-name: "(.+)"$/m)?.[1];
    assert.ok(name && title, "name or run-name is missing");
    assert.ok(title.startsWith(`${name}: `), title);
  });

  test(`${file}: every action is pinned to a full commit SHA, with its version in a comment`, () => {
    const uses = code.split("\n").filter((line) => /^\s*(- )?uses:/.test(line));
    assert.ok(uses.length > 0, "no actions found");
    for (const line of uses) {
      assert.match(line, /uses: [\w.-]+(\/[\w.-]+)+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/, line.trim());
    }
  });

  test(`${file}: uv is pinned to an exact version`, () => {
    const steps = jobs.flatMap((job) => job.steps).filter((step) => step.body.includes("astral-sh/setup-uv@"));
    assert.ok(steps.length > 0, "no step sets up uv");
    for (const step of steps) assert.match(step.body, /^ {10}version: \d+\.\d+\.\d+$/m);
  });

  test(`${file}: no secrets are used, and no trigger runs outside code with extra rights`, () => {
    assert.doesNotMatch(code, /\bsecrets(\.|\[|: inherit)/);
    assert.doesNotMatch(code, /pull_request_target|workflow_run/);
  });

  test(`${file}: the token can only read, unless a job posts CodeQL findings`, () => {
    assert.match(code, /^permissions:\n {2}contents: read\n\n/m);
    assert.doesNotMatch(code, /write-all/);
    const writes = code.match(/[\w-]+: write\b/g) ?? [];
    const jobWrites = jobs.flatMap((job) => {
      const found = job.body.match(/[\w-]+: write\b/g) ?? [];
      if (found.length > 0) {
        assert.deepEqual(found, [ALLOWED_WRITE], `job ${job.name}`);
        assert.ok(job.body.includes(NEEDS_WRITE), `job ${job.name} can write but doesn't post findings`);
      }
      return found;
    });
    assert.deepEqual(writes, jobWrites, "a write permission is set for the whole workflow");
  });

  test(`${file}: every checkout drops the token`, () => {
    const checkouts = jobs.flatMap((job) => job.steps).filter((step) => step.body.includes("actions/checkout@"));
    assert.equal(checkouts.length, jobs.length, "expected one checkout in each job");
    for (const checkout of checkouts) assert.match(checkout.body, /persist-credentials: false$/m);
  });

  test(`${file}: every job has a time limit and a named image, and gives way to a newer push`, () => {
    assert.ok(jobs.length > 0, "no jobs found");
    for (const job of jobs) {
      assert.match(job.body, /^ {4}runs-on: ubuntu-\d+\.\d+$/m, job.name);
      assert.match(job.body, /^ {4}timeout-minutes: \d+$/m, job.name);
    }
    assert.match(code, /^concurrency:\n {2}group: .+\n {2}cancel-in-progress: true$/m);
  });
}

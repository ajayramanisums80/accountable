import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "../install-if-needed.mjs";
import { blockingFindings, gate, summarize } from "../codeql-gate.mjs";

// The layout CodeQL writes with the action's --sarif-group-rules-by-pack: no
// rules on the driver, and each query pack's rules under extensions.
const RULES = [
  ["py/command-line-injection", "Uncontrolled command line", "9.8"],
  ["py/path-injection", "Uncontrolled data used in path expression", "7.5"],
  ["py/just-high", "Exactly on the line", "7.0"],
  ["py/medium", "Just under the line", "6.9"],
  ["py/unused-import", "Unused import", undefined],
].map(([id, text, score]) => ({ id, shortDescription: { text }, properties: score && { "security-severity": score } }));

function sarif(...ruleIds) {
  return {
    version: "2.1.0",
    runs: [
      {
        tool: { driver: { name: "CodeQL", rules: [] }, extensions: [{ name: "codeql/python-queries", rules: RULES }] },
        results: ruleIds.map((ruleId) => ({
          ruleId,
          locations: [{ physicalLocation: { artifactLocation: { uri: "backend/secret_place.py" } } }],
        })),
      },
    ],
  };
}

function folderWith(t, files) {
  const folder = mkdtempSync(join(tmpdir(), "accountable-codeql-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(folder, name), typeof content === "string" ? content : JSON.stringify(content));
  }
  return folder;
}

function run(folder) {
  const lines = [];
  const code = gate({ folder, log: (m) => lines.push(m), error: (m) => lines.push(m) });
  return { code, output: lines.join("\n") };
}

const levels = (...ids) => blockingFindings(sarif(...ids)).map((finding) => finding.level);

test("high and critical findings block, and anything lower doesn't", () => {
  assert.deepEqual(levels("py/command-line-injection"), ["critical"]);
  assert.deepEqual(levels("py/path-injection"), ["high"]);
  assert.deepEqual(levels("py/just-high"), ["high"]);
  assert.deepEqual(levels("py/medium"), []);
  assert.deepEqual(levels("py/unused-import"), []);
});

test("clean results pass", (t) => {
  const { code, output } = run(folderWith(t, { "python.sarif": sarif() }));
  assert.equal(code, 0);
  assert.equal(output, "CodeQL found nothing rated high or critical.");
});

test("a high finding fails, and says what it is but not where, since the log is public", (t) => {
  const { code, output } = run(folderWith(t, { "python.sarif": sarif("py/path-injection", "py/medium") }));
  assert.equal(code, 1);
  assert.match(output, /high: Uncontrolled data used in path expression \(py\/path-injection\), 1 finding$/m);
  assert.match(output, /Security tab/);
  assert.doesNotMatch(output, /secret_place|Just under/);
});

test("every results file counts, not just the first", (t) => {
  const folder = folderWith(t, { "a.sarif": sarif(), "b.sarif": sarif("py/command-line-injection"), "notes.txt": "x" });
  assert.equal(run(folder).code, 1);
});

test("the summary puts critical first and counts repeats", () => {
  const findings = blockingFindings(sarif("py/path-injection", "py/command-line-injection", "py/path-injection"));
  assert.deepEqual(summarize(findings), [
    "critical: Uncontrolled command line (py/command-line-injection), 1 finding",
    "high: Uncontrolled data used in path expression (py/path-injection), 2 findings",
  ]);
});

const noScore = sarif("py/bad");
noScore.runs[0].tool.extensions[0].rules = [{ id: "py/bad", properties: { "security-severity": "unknown" } }];
const otherTool = sarif();
otherTool.runs[0].tool.driver.name = "Something else";
const noResults = sarif();
delete noResults.runs[0].results;

for (const [what, files] of [
  ["there's no results file", {}],
  ["the file isn't JSON", { "a.sarif": "not json" }],
  ["the file has no runs", { "a.sarif": { runs: [] } }],
  ["the file has no results list", { "a.sarif": noResults }],
  ["the file is another tool's", { "a.sarif": otherTool }],
  ["a finding's rule is missing", { "a.sarif": sarif("py/not-listed") }],
  ["a rule's score isn't a number", { "a.sarif": noScore }],
]) {
  test(`it fails when ${what}`, (t) => {
    const { code, output } = run(folderWith(t, files));
    assert.equal(code, 1);
    assert.match(output, /^Couldn't read CodeQL's results, so this counts as a failure: /);
  });
}

test("run as the workflow runs it, its exit code is what fails the step", (t) => {
  const script = join(ROOT, "scripts", "codeql-gate.mjs");
  const exit = (...args) => spawnSync(process.execPath, [script, ...args]).status;
  assert.equal(exit(folderWith(t, { "python.sarif": sarif() })), 0);
  assert.equal(exit(folderWith(t, { "python.sarif": sarif("py/path-injection") })), 1);
  assert.equal(exit(join(tmpdir(), "accountable-no-such-folder")), 1);
  assert.equal(exit(), 1);
});

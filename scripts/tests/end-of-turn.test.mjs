import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  CHECK_COMMAND,
  endOfTurn,
  failureMessage,
  folderState,
  LINES_PER_STEP,
  MAX_MESSAGE,
  stampPath,
} from "../hooks/end-of-turn.mjs";

function repo(t) {
  const root = mkdtempSync(join(tmpdir(), "accountable-stop-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd: root, stdio: "pipe" });
  git("init", "-q");
  git("config", "user.email", "test@example.com");
  git("config", "user.name", "Test");
  writeFileSync(join(root, ".gitignore"), "ignored/\n");
  writeFileSync(join(root, "a.txt"), "one\n");
  git("add", ".");
  git("commit", "-q", "-m", "start");
  return { root, git };
}

function checkRuns(status, output = "") {
  const runs = [];
  return {
    runs,
    runCheck: (root) => {
      runs.push(root);
      return { status, output };
    },
  };
}

const FAILED_OUTPUT = [
  "=== prettier: Prettier: formatting ===",
  "All matched files use Prettier code style!",
  "=== eslint: ESLint: frontend ===",
  "\u001b[4m/repo/frontend/src/x.ts\u001b[24m",
  "  3:1  error  'unused' is assigned a value but never used  no-unused-vars",
  "=== backend: pytest ===",
  ...Array.from({ length: 200 }, (_, i) => `test_${i} PASSED`),
  "FAILED backend/tests/test_x.py::test_the_rule - assert 1 == 2",
  "",
  "=== Check summary ===",
  "  passed  prettier  0.7s",
  "  FAILED  eslint    2.6s",
  "  FAILED  backend   8.4s",
  "2 of 3 checks failed: eslint, backend.",
].join("\n");

test("when the agent is already carrying on because of this hook, it lets it stop without running", (t) => {
  const { root } = repo(t);
  const check = checkRuns(1, FAILED_OUTPUT);
  assert.deepEqual(endOfTurn({ stop_hook_active: true }, { root, runCheck: check.runCheck }), { code: 0 });
  assert.equal(check.runs.length, 0);
});

test("a failing check blocks once, with the failing steps, and records no pass", (t) => {
  const { root } = repo(t);
  const check = checkRuns(1, FAILED_OUTPUT);
  const result = endOfTurn({ stop_hook_active: false }, { root, runCheck: check.runCheck });
  assert.equal(result.code, 2);
  assert.match(result.message, /no-unused-vars/);
  assert.match(result.message, /test_the_rule - assert 1 == 2/);
  assert.match(result.message, /2 of 3 checks failed: eslint, backend\./);
  assert.ok(!existsSync(stampPath(root)));
  // The agent carries on to fix it, and next time it's let go.
  assert.equal(endOfTurn({ stop_hook_active: true }, { root, runCheck: check.runCheck }).code, 0);
  assert.equal(check.runs.length, 1);
});

test("a passing check lets the turn end, and the same folder isn't checked again", (t) => {
  const { root } = repo(t);
  const check = checkRuns(0);
  assert.deepEqual(endOfTurn({}, { root, runCheck: check.runCheck }), { code: 0 });
  assert.deepEqual(endOfTurn({}, { root, runCheck: check.runCheck }), { code: 0 });
  assert.equal(check.runs.length, 1);
  assert.equal(readFileSync(stampPath(root), "utf8"), folderState(root));
});

test("after a pass, a change to the folder is checked again", (t) => {
  const { root } = repo(t);
  const check = checkRuns(0);
  endOfTurn({}, { root, runCheck: check.runCheck });
  writeFileSync(join(root, "a.txt"), "two\n");
  endOfTurn({}, { root, runCheck: check.runCheck });
  assert.equal(check.runs.length, 2);
});

test("the fingerprint changes with edits, staged changes, new files and commits, and not with ignored files", (t) => {
  const { root, git } = repo(t);
  const states = [folderState(root)];
  writeFileSync(join(root, "a.txt"), "two\n");
  states.push(folderState(root));
  git("add", "a.txt");
  writeFileSync(join(root, "a.txt"), "three\n");
  states.push(folderState(root));
  writeFileSync(join(root, "new.txt"), "new\n");
  states.push(folderState(root));
  writeFileSync(join(root, "new.txt"), "newer\n");
  states.push(folderState(root));
  git("add", ".");
  git("commit", "-q", "-m", "more");
  states.push(folderState(root));
  assert.equal(new Set(states).size, states.length);

  mkdirSync(join(root, "ignored"));
  writeFileSync(join(root, "ignored", "x.txt"), "x\n");
  assert.equal(folderState(root), states.at(-1));
});

test("the message keeps only the failing steps, the end of each, and the summary", () => {
  const message = failureMessage(FAILED_OUTPUT);
  assert.doesNotMatch(message, /Prettier code style/);
  assert.doesNotMatch(message, /test_0 PASSED/);
  assert.ok(!message.includes("\u001b["), "colour codes are removed");
  assert.match(message, /earlier lines left out/);
  const backend = message.slice(message.indexOf("=== backend:"), message.indexOf("=== Check summary"));
  assert.ok(backend.trim().split("\n").length <= LINES_PER_STEP + 2);
});

test("a very long failure is cut to a size the agent can read", () => {
  const huge = ["=== eslint: ESLint ===", "x".repeat(MAX_MESSAGE * 2), "=== Check summary ===", "  FAILED  eslint  1s"];
  assert.ok(failureMessage(huge.join("\n")).length <= MAX_MESSAGE + 20);
});

test("output without a summary still gives the agent its last lines", () => {
  assert.match(failureMessage("npm ERR! missing script: check:quick"), /missing script/);
});

test("the check's errors are merged into its output, so they stay in order and the summary comes last", () => {
  assert.equal(CHECK_COMMAND, "npm run check:quick 2>&1");
});

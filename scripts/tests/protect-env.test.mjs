import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { decide, envFileForTool, envFileTouchedBy, isEnvName } from "../hooks/protect-env.mjs";
import { ROOT } from "../install-if-needed.mjs";

const BLOCKED = {
  "reading with cat": "cat .env",
  "reading with less, head and tail": "less .env; head -1 .env; tail .env",
  "reading with grep": "grep KEY .env",
  "loading with source": "source .env",
  "loading with a dot": ". .env",
  "reading with < redirection": "sort < .env",
  "reading inside $( )": "echo $(cat .env)",
  "writing with >": "echo KEY=1 > .env",
  "appending with >>": "echo KEY=1 >> .env",
  "writing stderr to it": "npm run dev 2>.env",
  "writing with tee": "echo KEY=1 | tee .env",
  "editing with sed -i": "sed -i 's/a/b/' .env",
  "copying over it": "cp .env.example .env",
  "copying it away": "cp .env /tmp/keys",
  "moving it": "mv .env .env.old",
  "deleting it": "rm .env",
  "emptying it": "truncate -s 0 .env",
  "a .env.* file": "cat .env.local",
  "a .env in another folder": "cat frontend/.env.production",
  "a quoted name": 'cat ".env"',
  "a glob that matches it": "cat .en*",
  "a shell running a command": 'bash -c "cat .env"',
  "inline code that opens it": "node -e \"require('fs').readFileSync('.env')\"",
  "git showing its changes": "git diff .env",
  "git staging it": "git add -f .env",
  "find running a command on it": "find . -name .env -exec cat {} +",
  "after another command": "ls && cat .env",
  "after a variable and sudo": "FOO=1 sudo cat .env",
};

const ALLOWED = {
  "listing it": "ls .env",
  "listing with options": "ls -la .env",
  "testing that it exists": "test -e .env",
  "testing in brackets": "[ -f .env ] && echo yes",
  "git status": "git status",
  "git check-ignore": "git check-ignore .env",
  "finding it by name": "find . -name .env",
  "echoing its name": "echo .env",
  "reading .env.example": "cat .env.example",
  "grep for the text .env in another file": "grep -n .env .gitignore",
  "a name that only starts with .env": "cat .envrc",
  "process.env in code": "node -e 'console.log(process.env.HOME)'",
  "copying stderr to stdout": "npm test 2>&1",
  "a here-string": "cat <<< hello",
  "nothing about .env": "npm run check:quick",
};

for (const [what, command] of Object.entries(BLOCKED)) {
  test(`blocks a shell command ${what}: ${command}`, () => {
    assert.ok(envFileTouchedBy(command), `${command} should be blocked`);
  });
}

for (const [what, command] of Object.entries(ALLOWED)) {
  test(`allows a shell command ${what}: ${command}`, () => {
    assert.equal(envFileTouchedBy(command), null);
  });
}

test("the env files are .env and .env.*, apart from .env.example, as in .gitignore", () => {
  for (const name of [".env", ".env.local", ".env.production"]) assert.ok(isEnvName(name), name);
  for (const name of [".env.example", ".envrc", "env", "x.env"]) assert.ok(!isEnvName(name), name);
});

test("the file tools can't read, edit or write an env file", () => {
  const path = join(ROOT, ".env");
  for (const tool of ["Read", "Edit", "MultiEdit", "Write"]) {
    assert.equal(envFileForTool(tool, { file_path: path }), path, tool);
  }
  assert.ok(envFileForTool("NotebookEdit", { notebook_path: "backend/.env.local" }));
  assert.ok(envFileForTool("Grep", { pattern: "KEY", path: ".env" }));
  assert.ok(envFileForTool("Grep", { pattern: "KEY", glob: ".env*" }));
});

test("the file tools can still work on other files, .env.example included", () => {
  assert.equal(envFileForTool("Edit", { file_path: join(ROOT, ".env.example") }), null);
  assert.equal(envFileForTool("Write", { file_path: join(ROOT, "backend", "config.py") }), null);
  assert.equal(envFileForTool("Grep", { pattern: "KEY", path: "backend" }), null);
  assert.equal(envFileForTool("Glob", { pattern: ".env" }), null);
});

test("a blocked call gets a denial that says the person edits .env by hand", () => {
  const answer = decide({ tool_name: "Bash", tool_input: { command: "cat .env" } });
  assert.equal(answer.hookSpecificOutput.hookEventName, "PreToolUse");
  assert.equal(answer.hookSpecificOutput.permissionDecision, "deny");
  assert.match(answer.hookSpecificOutput.permissionDecisionReason, /the person edits \.env by hand/);
  assert.equal(decide({ tool_name: "Bash", tool_input: { command: "ls .env" } }), null);
});

function runHook(input) {
  return spawnSync("node", [join(ROOT, "scripts", "hooks", "protect-env.mjs")], { input, encoding: "utf8" });
}

test("as a process it prints the denial for a blocked call, and nothing otherwise", () => {
  const blocked = runHook(JSON.stringify({ tool_name: "Write", tool_input: { file_path: ".env", content: "x" } }));
  assert.equal(blocked.status, 0);
  assert.equal(JSON.parse(blocked.stdout).hookSpecificOutput.permissionDecision, "deny");
  const allowed = runHook(JSON.stringify({ tool_name: "Bash", tool_input: { command: "ls .env" } }));
  assert.equal(allowed.status, 0);
  assert.equal(allowed.stdout, "");
});

test("input it can't read lets the call go on", () => {
  const result = runHook("not json");
  assert.equal(result.status, 0);
  assert.equal(result.stdout, "");
});

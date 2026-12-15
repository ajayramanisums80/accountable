import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { installIfNeeded, installSteps, isCI, LINT_TOOLS, lockHash, stampPath } from "../install-if-needed.mjs";

const ALL_INSTALLS = ["npm install", `npm install --prefix ${LINT_TOOLS}`, "uv sync"];

function project() {
  const root = mkdtempSync(join(tmpdir(), "accountable-install-"));
  writeFileSync(join(root, "package-lock.json"), '{"lockfileVersion": 3}');
  writeFileSync(join(root, "uv.lock"), "version = 1");
  mkdirSync(join(root, LINT_TOOLS), { recursive: true });
  writeFileSync(join(root, LINT_TOOLS, "package-lock.json"), '{"lockfileVersion": 3}');
  return root;
}

function standIns(root) {
  const calls = [];
  const messages = [];
  return {
    calls,
    messages,
    options: {
      root,
      nodeVersion: "26.1.0",
      // An empty environment, so these tests behave the same inside CI.
      env: {},
      hasCommand: () => true,
      run: (command, args) => {
        calls.push([command, ...args].join(" "));
        if (command === "uv") mkdirSync(join(root, ".venv"), { recursive: true });
        if (args.includes("--prefix")) mkdirSync(join(root, LINT_TOOLS, "node_modules"), { recursive: true });
        return 0;
      },
      log: (m) => messages.push(m),
      error: (m) => messages.push(m),
    },
  };
}

test("with no stamp it runs both installs and writes the stamp", (t) => {
  const root = project();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const s = standIns(root);
  assert.equal(installIfNeeded(s.options), 0);
  assert.deepEqual(s.calls, ALL_INSTALLS);
  assert.equal(readFileSync(stampPath(root), "utf8"), lockHash(root));
  assert.match(s.messages[0], /Installing for the first time\. This takes a few minutes\./);
});

test("with a matching stamp it runs nothing, so it works offline", (t) => {
  const root = project();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  installIfNeeded(standIns(root).options);
  const s = standIns(root);
  assert.equal(installIfNeeded(s.options), 0);
  assert.deepEqual(s.calls, []);
});

for (const lockFile of ["package-lock.json", "uv.lock", join(LINT_TOOLS, "package-lock.json")]) {
  test(`when ${lockFile} changes it installs again`, (t) => {
    const root = project();
    t.after(() => rmSync(root, { recursive: true, force: true }));
    installIfNeeded(standIns(root).options);
    writeFileSync(join(root, lockFile), "changed");
    const s = standIns(root);
    assert.equal(installIfNeeded(s.options), 0);
    assert.deepEqual(s.calls, ALL_INSTALLS);
    assert.equal(readFileSync(stampPath(root), "utf8"), lockHash(root));
  });
}

test("when .venv is missing but the stamp matches it installs again", (t) => {
  const root = project();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  installIfNeeded(standIns(root).options);
  rmSync(join(root, ".venv"), { recursive: true });
  assert.ok(existsSync(stampPath(root)));
  const s = standIns(root);
  assert.equal(installIfNeeded(s.options), 0);
  assert.deepEqual(s.calls, ALL_INSTALLS);
});

test("when the lint tools are missing but the stamp matches it installs again", (t) => {
  const root = project();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  installIfNeeded(standIns(root).options);
  rmSync(join(root, LINT_TOOLS, "node_modules"), { recursive: true });
  const s = standIns(root);
  assert.equal(installIfNeeded(s.options), 0);
  assert.deepEqual(s.calls, ALL_INSTALLS);
});

test("when uv is missing it says where to get it and fails", (t) => {
  const root = project();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const s = standIns(root);
  s.options.hasCommand = (c) => c !== "uv";
  assert.equal(installIfNeeded(s.options), 1);
  assert.deepEqual(s.calls, []);
  assert.match(s.messages.join("\n"), /needs uv/);
  assert.match(s.messages.join("\n"), /https:\/\/docs\.astral\.sh\/uv/);
});

test("with a Node.js older than 24 it says so and where to get a newer one", (t) => {
  const root = project();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const s = standIns(root);
  s.options.nodeVersion = "22.11.0";
  assert.equal(installIfNeeded(s.options), 1);
  assert.deepEqual(s.calls, []);
  assert.deepEqual(s.messages, [
    "Accountable needs Node.js 24 or later, and this computer has 22.11.0. " +
      "Get a newer one from https://nodejs.org, then try again.",
  ]);
});

test("a failed install says so and writes no stamp", (t) => {
  const root = project();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const s = standIns(root);
  s.options.run = () => 1;
  assert.equal(installIfNeeded(s.options), 1);
  assert.ok(!existsSync(stampPath(root)));
  assert.match(s.messages.join("\n"), /npm install failed/);
});

test("a failed install of the lint tools says so and writes no stamp", (t) => {
  const root = project();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const s = standIns(root);
  s.options.run = (command, args) => (args.includes("--prefix") ? 1 : 0);
  assert.equal(installIfNeeded(s.options), 1);
  assert.ok(!existsSync(stampPath(root)));
  assert.match(s.messages.join("\n"), /npm install of the lint tools failed/);
});

test("in CI it installs exactly what the lock files say", (t) => {
  const root = project();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const s = standIns(root);
  s.options.env = { CI: "true" };
  assert.equal(installIfNeeded(s.options), 0);
  assert.deepEqual(s.calls, ["npm ci", `npm ci --prefix ${LINT_TOOLS}`, "uv sync --locked"]);
  assert.equal(readFileSync(stampPath(root), "utf8"), lockHash(root));
});

test("in CI a failed install points to a lock file out of step and writes no stamp", (t) => {
  const root = project();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const s = standIns(root);
  s.options.env = { CI: "true" };
  s.options.run = (command) => (command === "uv" ? 1 : 0);
  assert.equal(installIfNeeded(s.options), 1);
  assert.ok(!existsSync(stampPath(root)));
  assert.match(s.messages.join("\n"), /uv sync --locked failed/);
  assert.match(s.messages.join("\n"), /lock file is out of step/);
});

test("isCI reads the CI variable the way CI services set it", () => {
  assert.equal(isCI({ CI: "true" }), true);
  assert.equal(isCI({ CI: "1" }), true);
  assert.equal(isCI({ CI: "false" }), false);
  assert.equal(isCI({ CI: "0" }), false);
  assert.equal(isCI({ CI: "" }), false);
  assert.equal(isCI({}), false);
});

test("installSteps uses npm ci and uv sync --locked only in CI", () => {
  const names = (ci) => installSteps(ci).map((step) => [step.command, ...step.args].join(" "));
  assert.deepEqual(names(false), ALL_INSTALLS);
  assert.deepEqual(names(true), ["npm ci", `npm ci --prefix ${LINT_TOOLS}`, "uv sync --locked"]);
});

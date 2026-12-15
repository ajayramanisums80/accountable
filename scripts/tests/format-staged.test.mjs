import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { formatStaged, formatterFor, stagedFiles } from "../hooks/format-staged.mjs";

// A small repo with a committed, formatted file. Prettier's defaults apply
// here, since the repo has no Prettier config of its own.
function repo(t) {
  const root = mkdtempSync(join(tmpdir(), "accountable-format-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" });
  git("init", "-q");
  git("config", "user.email", "test@example.com");
  git("config", "user.name", "Test");
  writeFileSync(join(root, "a.ts"), "export const a = 1;\n\nexport const b = 2;\n");
  git("add", ".");
  git("commit", "-q", "-m", "start");
  return { root, git, read: (path) => readFileSync(join(root, path), "utf8") };
}

const quiet = { log: () => {}, error: () => {} };

test("a staged file is formatted, in what's committed and in the working copy", async (t) => {
  const { root, git, read } = repo(t);
  writeFileSync(join(root, "a.ts"), "export const a   =  1\n\nexport const b = 2;\n");
  git("add", "a.ts");
  assert.equal(await formatStaged({ root, ...quiet }), 0);
  assert.equal(git("show", ":a.ts"), "export const a = 1;\n\nexport const b = 2;\n");
  assert.equal(read("a.ts"), "export const a = 1;\n\nexport const b = 2;\n");
});

test("a partly staged file has its staged lines formatted, and its unstaged lines stay out of the commit", async (t) => {
  const { root, git, read } = repo(t);
  // Stage a badly formatted change to a, then change b without staging it.
  writeFileSync(join(root, "a.ts"), "export const a   =  10\n\nexport const b = 2;\n");
  git("add", "a.ts");
  writeFileSync(join(root, "a.ts"), "export const a   =  10\n\nexport const b   =  20\n");
  assert.equal(await formatStaged({ root, ...quiet }), 0);
  assert.equal(git("show", ":a.ts"), "export const a = 10;\n\nexport const b = 2;\n");
  // The unstaged change is still in the working copy, formatted, and still unstaged.
  assert.equal(read("a.ts"), "export const a = 10;\n\nexport const b = 20;\n");
  assert.match(git("diff", "a.ts"), /\+export const b = 20;/);
});

// A formatter that fixes the spacing, after something else has touched the
// working copy, as an editor can while a real formatter runs.
function formatterDuring(touch) {
  return () => (_root, _path, text) => {
    touch();
    return Promise.resolve(text.replaceAll("   =  ", " = "));
  };
}

test("an edit saved while the file is being formatted is kept", async (t) => {
  const { root, git, read } = repo(t);
  const edit = "export const a = 1;\n\nexport const b = 3; // saved during the commit\n";
  writeFileSync(join(root, "a.ts"), "export const a   =  1;\n\nexport const b = 2;\n");
  git("add", "a.ts");
  const formatter = formatterDuring(() => writeFileSync(join(root, "a.ts"), edit));
  assert.equal(await formatStaged({ root, formatter, ...quiet }), 0);
  assert.equal(git("show", ":a.ts"), "export const a = 1;\n\nexport const b = 2;\n");
  assert.equal(read("a.ts"), edit);
});

test("an edit saved while a partly staged file is being formatted is kept", async (t) => {
  const { root, git, read } = repo(t);
  const edit = "export const a = 1;\n\nexport const b = 4; // saved during the commit\n";
  writeFileSync(join(root, "a.ts"), "export const a   =  1;\n\nexport const b = 2;\n");
  git("add", "a.ts");
  writeFileSync(join(root, "a.ts"), "export const a   =  1;\n\nexport const b   =  3;\n");
  const formatter = formatterDuring(() => writeFileSync(join(root, "a.ts"), edit));
  assert.equal(await formatStaged({ root, formatter, ...quiet }), 0);
  assert.equal(read("a.ts"), edit);
});

test("a file deleted while it's being formatted isn't brought back", async (t) => {
  const { root, git } = repo(t);
  writeFileSync(join(root, "a.ts"), "export const a   =  1;\n\nexport const b = 2;\n");
  git("add", "a.ts");
  const formatter = formatterDuring(() => rmSync(join(root, "a.ts"), { force: true }));
  assert.equal(await formatStaged({ root, formatter, ...quiet }), 0);
  assert.equal(existsSync(join(root, "a.ts")), false);
});

test("formatting that makes a file shorter leaves nothing of the old text behind", async (t) => {
  const { root, git, read } = repo(t);
  writeFileSync(join(root, "a.ts"), `export const a   =  "caf\u00e9";${" ".repeat(200)}\n`);
  git("add", "a.ts");
  assert.equal(await formatStaged({ root, ...quiet }), 0);
  assert.equal(read("a.ts"), 'export const a = "caf\u00e9";\n');
});

test("a file that doesn't parse fails, and is left as it was", async (t) => {
  const { root, git } = repo(t);
  writeFileSync(join(root, "a.ts"), "export const a = (\n");
  git("add", "a.ts");
  const errors = [];
  assert.equal(await formatStaged({ root, log: () => {}, error: (m) => errors.push(m) }), 1);
  assert.match(errors[0], /Couldn't format a\.ts/);
  assert.equal(git("show", ":a.ts"), "export const a = (\n");
});

test("deleted files and files Prettier can't read are skipped", async (t) => {
  const { root, git } = repo(t);
  writeFileSync(join(root, "notes.bin"), "\u0000\u0001");
  git("add", "notes.bin");
  git("rm", "-q", "a.ts");
  assert.deepEqual(stagedFiles(root), ["notes.bin"]);
  assert.equal(await formatStaged({ root, ...quiet }), 0);
});

test("Python is formatted by ruff only in the backend, as npm run check does", () => {
  assert.notEqual(formatterFor("backend/main.py"), null);
  assert.equal(formatterFor("course/example.py"), null);
  assert.notEqual(formatterFor("frontend/src/App.tsx"), formatterFor("backend/main.py"));
});

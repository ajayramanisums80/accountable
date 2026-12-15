// Formats the files staged for a commit, the first step of the pre-commit hook.
// It formats the staged copy (git's index) and the working copy separately, so
// a partly staged file gets its staged lines formatted, and its unstaged lines
// stay out of the commit. Files Prettier ignores, and Python outside backend/,
// are left alone, the same as npm run check.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import * as prettier from "prettier";
import { ROOT } from "../install-if-needed.mjs";

function git(root, args, input) {
  const result = spawnSync("git", args, { cwd: root, input, maxBuffer: 64 * 1024 * 1024 });
  if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${String(result.stderr).trim()}`);
  return result.stdout;
}

// The files added, copied, changed or renamed in the index. Deleted files have
// nothing to format.
export function stagedFiles(root) {
  return git(root, ["diff", "--cached", "--name-only", "-z", "--diff-filter=ACMR"])
    .toString("utf8")
    .split("\0")
    .filter(Boolean);
}

async function prettierFormat(root, path, text) {
  const file = join(root, path);
  const info = await prettier.getFileInfo(file, { ignorePath: join(root, ".prettierignore") });
  if (info.ignored || !info.inferredParser) return text;
  const options = await prettier.resolveConfig(file);
  return prettier.format(text, { ...options, filepath: file });
}

function ruffFormat(root, path, text) {
  const result = spawnSync("uv", ["run", "ruff", "format", "--force-exclude", "--stdin-filename", path, "-"], {
    cwd: root,
    input: text,
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) throw new Error(`ruff format ${path}: ${result.stderr.trim()}`);
  return result.stdout;
}

// How a file is formatted, matching npm run check: Prettier for what it
// handles, and ruff for the backend's Python.
export function formatterFor(path) {
  if (path.endsWith(".py")) return path.startsWith("backend/") ? ruffFormat : null;
  return prettierFormat;
}

// Replaces a file's staged copy, keeping its mode (such as executable).
function stage(root, path, text) {
  const mode = git(root, ["ls-files", "-s", "--", path]).toString("utf8").split(" ")[0];
  const blob = git(root, ["hash-object", "-w", "--stdin"], text).toString("utf8").trim();
  git(root, ["update-index", "--cacheinfo", `${mode},${blob},${path}`]);
}

async function formatWorkingCopy(root, path, format) {
  const file = join(root, path);
  if (!existsSync(file)) return;
  const text = readFileSync(file, "utf8");
  try {
    const formatted = await format(root, path, text);
    if (formatted !== text) writeFileSync(file, formatted);
  } catch {
    // The unstaged lines may not parse yet. They aren't being committed, so
    // the working copy is left as it is.
  }
}

// Formats one staged file. Returns true when its staged copy changed.
async function formatOne(root, path, format) {
  const staged = git(root, ["show", `:${path}`]).toString("utf8");
  const file = join(root, path);
  const partlyStaged = !existsSync(file) || readFileSync(file, "utf8") !== staged;
  const formatted = await format(root, path, staged);
  if (formatted !== staged) stage(root, path, formatted);
  if (partlyStaged) await formatWorkingCopy(root, path, format);
  else if (formatted !== staged) writeFileSync(file, formatted);
  return formatted !== staged;
}

// Returns 0 when every staged file is formatted, 1 when one couldn't be, such
// as a file that doesn't parse.
export async function formatStaged({
  root = ROOT,
  formatter = formatterFor,
  log = console.log,
  error = console.error,
} = {}) {
  let failed = 0;
  for (const path of stagedFiles(root)) {
    const format = formatter(path);
    if (!format) continue;
    try {
      if (await formatOne(root, path, format)) log(`formatted ${path}`);
    } catch (err) {
      failed += 1;
      error(`Couldn't format ${path}: ${err.message}`);
    }
  }
  return failed === 0 ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exit(await formatStaged());
}

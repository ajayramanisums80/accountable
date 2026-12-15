// The coding agent's end-of-turn hook (a Claude Code Stop hook, set up in
// .claude/settings.json). It runs npm run check:quick when the agent finishes
// a turn. On failure it exits with 2, which sends the failing steps back to
// the agent to fix. It blocks only once: when the agent is already carrying
// on because of this hook, it lets it stop, so it can't loop. It skips the run
// when nothing in the working folder changed since the last run that passed.
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT } from "../install-if-needed.mjs";

// Enough of each failing step for the agent to see the errors, and not so
// much that the passing tests crowd them out.
export const LINES_PER_STEP = 60;
export const MAX_MESSAGE = 12_000;

function git(root, args) {
  const result = spawnSync("git", args, { cwd: root, maxBuffer: 256 * 1024 * 1024 });
  if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${String(result.stderr).trim()}`);
  return result.stdout;
}

// A fingerprint of the working folder: the commit, every change to tracked
// files (staged or not), and the untracked files that aren't ignored.
export function folderState(root) {
  const hash = createHash("sha256");
  hash.update(git(root, ["rev-parse", "HEAD"]));
  hash.update(git(root, ["diff", "HEAD", "--binary"]));
  const untracked = git(root, ["ls-files", "--others", "--exclude-standard", "-z"]).toString("utf8").split("\0");
  for (const path of untracked.filter(Boolean)) {
    hash.update(`\0${path}\0`);
    const file = join(root, path);
    if (existsSync(file)) hash.update(readFileSync(file));
  }
  return hash.digest("hex");
}

// Kept inside .git, so it's never committed and doesn't change the fingerprint.
export function stampPath(root) {
  return resolve(root, git(root, ["rev-parse", "--git-path", "accountable-check-passed"]).toString("utf8").trim());
}

function readStamp(root) {
  const path = stampPath(root);
  return existsSync(path) ? readFileSync(path, "utf8").trim() : null;
}

function writeStamp(root, state) {
  writeFileSync(stampPath(root), state);
}

// The check's output and its errors in one stream (2>&1, which works in sh
// and on Windows), so they stay in order and the summary comes last.
export const CHECK_COMMAND = "npm run check:quick 2>&1";

function defaultRunCheck(root) {
  const result = spawnSync(CHECK_COMMAND, { cwd: root, encoding: "utf8", maxBuffer: 256 * 1024 * 1024, shell: true });
  const output = `${result.stdout ?? ""}${result.error ? String(result.error) : ""}`;
  return { status: result.status ?? 1, output };
}

const ANSI = new RegExp(String.raw`\u001b\[[0-9;]*[A-Za-z]`, "g");

// One step's part of the output, from its "=== name:" heading to the next.
function section(lines, name) {
  const start = lines.findIndex((line) => line.startsWith(`=== ${name}: `));
  if (start < 0) return [];
  const end = lines.findIndex((line, i) => i > start && line.startsWith("=== "));
  const body = lines.slice(start + 1, end < 0 ? undefined : end).filter((line) => line.trim() !== "");
  const kept = body.slice(-LINES_PER_STEP);
  const cut = body.length - kept.length;
  return [lines[start], ...(cut > 0 ? [`(${cut} earlier lines left out)`] : []), ...kept];
}

// The message for the agent: the failing steps' output and the summary.
export function failureMessage(output) {
  const lines = output.replace(ANSI, "").split(/\r?\n/);
  const summaryAt = lines.findIndex((line) => line.startsWith("=== Check summary ==="));
  const summary = summaryAt < 0 ? lines.slice(-LINES_PER_STEP) : lines.slice(summaryAt);
  const failed = summary.map((line) => /^\s+FAILED\s+(\S+)/.exec(line)?.[1]).filter(Boolean);
  const parts = [
    "npm run check:quick failed at the end of your turn. Fix each failure at its cause, without loosening a test or a rule, then run npm run check:quick to confirm. This hook sends a failure back only once.",
    ...failed.map((name) => section(lines, name).join("\n")),
    summary.join("\n").trim(),
  ];
  const message = parts.join("\n\n");
  return message.length <= MAX_MESSAGE ? message : `${message.slice(0, MAX_MESSAGE)}\n(cut short)`;
}

// Returns { code, message }. Code 2 blocks the end of the turn and sends the
// message to the agent; 0 lets it end.
export function endOfTurn(input, { root = ROOT, runCheck = defaultRunCheck } = {}) {
  if (input?.stop_hook_active) return { code: 0 };
  const state = folderState(root);
  if (readStamp(root) === state) return { code: 0 };
  const { status, output } = runCheck(root);
  if (status === 0) {
    writeStamp(root, state);
    return { code: 0 };
  }
  return { code: 2, message: failureMessage(output) };
}

function readInput() {
  try {
    return JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    return {};
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { code, message } = endOfTurn(readInput());
  if (message) process.stderr.write(`${message}\n`);
  process.exit(code);
}

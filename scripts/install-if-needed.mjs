// Installs the npm and Python dependencies, but only when they're missing or
// a lock file has changed since the last install. Uses built-in modules only,
// so it can run before anything is installed.
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const MIN_NODE_MAJOR = 24;
// ESLint has its own install here, with the TypeScript 6 that typescript-eslint
// needs, apart from the project's TypeScript 7 (tools/eslint/package.json).
export const LINT_TOOLS = join("tools", "eslint");

export function stampPath(root) {
  return join(root, "node_modules", ".accountable-install-stamp");
}

export function nodeVersionOk(version) {
  const major = Number.parseInt(String(version).replace(/^v/, "").split(".")[0], 10);
  return Number.isFinite(major) && major >= MIN_NODE_MAJOR;
}

function readOrEmpty(path) {
  return existsSync(path) ? readFileSync(path) : Buffer.alloc(0);
}

export function lockHash(root) {
  const hash = createHash("sha256");
  hash.update(readOrEmpty(join(root, "package-lock.json")));
  hash.update("\0");
  hash.update(readOrEmpty(join(root, "uv.lock")));
  hash.update("\0");
  hash.update(readOrEmpty(join(root, LINT_TOOLS, "package-lock.json")));
  return hash.digest("hex");
}

export function needsInstall(root) {
  if (!existsSync(join(root, ".venv"))) return true;
  if (!existsSync(join(root, LINT_TOOLS, "node_modules"))) return true;
  const stamp = stampPath(root);
  if (!existsSync(stamp)) return true;
  return readFileSync(stamp, "utf8").trim() !== lockHash(root);
}

export function spawnOptions(platform = process.platform) {
  return { stdio: "inherit", shell: platform === "win32" };
}

function defaultRun(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, ...spawnOptions() });
  return result.status ?? 1;
}

function defaultHasCommand(command) {
  const result = spawnSync(command, ["--version"], { stdio: "ignore", shell: process.platform === "win32" });
  return !result.error && result.status === 0;
}

// Returns 0 when everything is installed, 1 when something is missing or failed.
export function installIfNeeded({
  root = ROOT,
  nodeVersion = process.versions.node,
  hasCommand = defaultHasCommand,
  run = defaultRun,
  log = console.log,
  error = console.error,
} = {}) {
  if (!nodeVersionOk(nodeVersion)) {
    error(
      `Accountable needs Node.js ${MIN_NODE_MAJOR} or later, and this computer has ${nodeVersion}. ` +
        "Get a newer one from https://nodejs.org, then try again.",
    );
    return 1;
  }
  if (!hasCommand("uv")) {
    error(
      "Accountable needs uv, the Python package manager, and it isn't installed. " +
        "Get it from https://docs.astral.sh/uv/getting-started/installation/, then try again.",
    );
    return 1;
  }
  if (!needsInstall(root)) return 0;

  const firstTime = !existsSync(stampPath(root));
  log(
    firstTime
      ? "Installing for the first time. This takes a few minutes."
      : "The dependencies have changed. Installing the new ones.",
  );
  if (run("npm", ["install"], root) !== 0) {
    error("npm install failed. Check your internet connection, then try again.");
    return 1;
  }
  if (run("npm", ["install", "--prefix", LINT_TOOLS], root) !== 0) {
    error("npm install of the lint tools failed. Check your internet connection, then try again.");
    return 1;
  }
  if (run("uv", ["sync"], root) !== 0) {
    error("uv sync failed. Check your internet connection, then try again.");
    return 1;
  }
  mkdirSync(dirname(stampPath(root)), { recursive: true });
  writeFileSync(stampPath(root), lockHash(root));
  log("Installed.");
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exit(installIfNeeded());
}

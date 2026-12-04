import { spawn } from "node:child_process";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const backendHost = process.env.ACCOUNTABLE_BACKEND_HOST || "127.0.0.1";
const backendPort = process.env.ACCOUNTABLE_BACKEND_PORT || "8000";
const frontendPort = process.env.ACCOUNTABLE_FRONTEND_PORT || "5173";
const reloadFlag = process.env.ACCOUNTABLE_NO_RELOAD === "1" ? [] : ["--reload"];

const sharedEnv = {
  ...process.env,
  ACCOUNTABLE_BACKEND_HOST: backendHost,
  ACCOUNTABLE_BACKEND_PORT: backendPort,
  ACCOUNTABLE_FRONTEND_PORT: frontendPort,
  VITE_API_TARGET: `http://${backendHost}:${backendPort}`,
};

const children = [];
let shuttingDown = false;
let exitRequested = false;
let pendingExitCode = 0;

function allExited() {
  return children.every((c) => c._ended || c.exitCode !== null || c.signalCode !== null);
}

function initiateExit(code) {
  if (shuttingDown) return;
  shuttingDown = true;
  exitRequested = true;
  pendingExitCode = code;
  stopAll("SIGTERM");
  if (allExited()) {
    process.exit(pendingExitCode);
  }
  setTimeout(() => {
    stopAll("SIGKILL");
    process.exit(pendingExitCode);
  }, 2000).unref();
}

function spawnChild(command, args, name) {
  const isWindows = process.platform === "win32";
  const child = spawn(command, args, {
    cwd: rootDir,
    env: sharedEnv,
    stdio: "inherit",
    shell: isWindows,
  });

  child._ended = false;

  child.on("exit", (code, signal) => {
    child._ended = true;
    if (shuttingDown) {
      if (exitRequested && allExited()) {
        process.exit(pendingExitCode);
      }
      return;
    }
    initiateExit(code !== null && code !== 0 ? code : signal ? 1 : 0);
  });

  child.on("error", (err) => {
    child._ended = true;
    console.error(`[${name}] Failed to start:`, err.message);
    if (shuttingDown) {
      if (exitRequested && allExited()) {
        process.exit(pendingExitCode);
      }
      return;
    }
    initiateExit(1);
  });

  children.push(child);
  return child;
}

function stopChild(child, sig = "SIGTERM") {
  if (!child || child._ended || child.exitCode !== null || child.signalCode !== null) return;
  try {
    if (process.platform === "win32" && child.pid) {
      spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore" });
    } else {
      child.kill(sig);
    }
  } catch {
    // Ignore already exited child
  }
}

function stopAll(sig = "SIGTERM") {
  for (const child of children) {
    stopChild(child, sig);
  }
}

function handleShutdown() {
  initiateExit(0);
}

process.on("SIGINT", handleShutdown);
process.on("SIGTERM", handleShutdown);

spawnChild(
  "uv",
  [
    "run",
    "uvicorn",
    "backend.app.main:app",
    "--host",
    backendHost,
    "--port",
    backendPort,
    ...reloadFlag,
  ],
  "backend"
);

spawnChild(
  "npm",
  [
    "--workspace=frontend",
    "run",
    "dev",
    "--",
    "--host",
    "127.0.0.1",
    "--port",
    frontendPort,
    "--strictPort",
  ],
  "frontend"
);

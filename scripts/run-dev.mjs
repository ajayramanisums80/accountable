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

function allExited() {
  return children.every((c) => c.exitCode !== null || c.signalCode !== null);
}

function spawnChild(command, args, name) {
  const isWindows = process.platform === "win32";
  const child = spawn(command, args, {
    cwd: rootDir,
    env: sharedEnv,
    stdio: "inherit",
    shell: isWindows,
  });

  child.on("exit", (code, signal) => {
    if (shuttingDown) {
      if (exitRequested && allExited()) {
        process.exit(0);
      }
      return;
    }
    shuttingDown = true;
    exitRequested = true;
    stopAll();
    const exitCode = code !== null && code !== 0 ? code : signal ? 1 : 0;
    setTimeout(() => process.exit(exitCode), 500).unref();
  });

  child.on("error", (err) => {
    console.error(`[${name}] Failed to start:`, err.message);
    if (!shuttingDown) {
      shuttingDown = true;
      exitRequested = true;
      stopAll();
      process.exit(1);
    }
  });

  children.push(child);
  return child;
}

function stopChild(child, sig = "SIGTERM") {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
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
  if (shuttingDown) return;
  shuttingDown = true;
  exitRequested = true;
  stopAll("SIGTERM");
  if (allExited()) {
    process.exit(0);
  }
  setTimeout(() => {
    stopAll("SIGKILL");
    process.exit(0);
  }, 2000).unref();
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

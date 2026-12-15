// npm run dev: installs if needed, checks the ports, then starts the backend
// and the frontend together. Built-in modules only until the install has run.
import { createServer } from "node:net";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, installIfNeeded } from "./install-if-needed.mjs";

export const BACKEND_PORT = 8000;
export const FRONTEND_PORT = 5173;

function canListen(port, host) {
  return new Promise((done) => {
    const server = createServer();
    server.once("error", (err) => {
      // A host this computer doesn't have (such as IPv6 switched off) can't be busy.
      done(err.code === "EADDRNOTAVAIL" || err.code === "EAFNOSUPPORT");
    });
    server.once("listening", () => server.close(() => done(true)));
    server.listen({ port, host, exclusive: true });
  });
}

export async function portFree(port) {
  return (await canListen(port, "127.0.0.1")) && (await canListen(port, "::1"));
}

// Returns the first busy port, after printing the message, or null when all are free.
export async function checkPorts(ports = [BACKEND_PORT, FRONTEND_PORT], { error = console.error } = {}) {
  for (const port of ports) {
    if (!(await portFree(port))) {
      error(`Port ${port} is in use. Close the program using it, or a running copy of Accountable, and try again.`);
      return port;
    }
  }
  return null;
}

export function commands() {
  return [
    {
      name: "backend",
      command: `uv run uvicorn backend.main:app --host 127.0.0.1 --port ${BACKEND_PORT}`,
      prefixColor: "cyan",
    },
    {
      name: "frontend",
      command: "npm run dev --workspace frontend -- --bypass-lock",
      env: { ACCOUNTABLE_OPEN_BROWSER: "1", FRONTEND_PORT: String(FRONTEND_PORT), API_PORT: String(BACKEND_PORT) },
      prefixColor: "green",
    },
  ];
}

export function concurrentlyOptions() {
  return { cwd: ROOT, prefix: "name", killOthersOn: ["failure", "success"] };
}

export async function main() {
  if (installIfNeeded() !== 0) return 1;
  if ((await checkPorts()) !== null) return 1;
  const { default: concurrently } = await import("concurrently");
  console.log(
    "Starting Accountable. The browser opens at http://localhost:5173 when it's ready. Press Ctrl+C to stop.",
  );
  const { result } = concurrently(commands(), concurrentlyOptions());
  try {
    await result;
    return 0;
  } catch {
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = await main();
}

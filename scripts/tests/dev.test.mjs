import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { checkPorts, commands, concurrentlyOptions, BACKEND_PORT, FRONTEND_PORT } from "../dev.mjs";
import { spawnOptions } from "../install-if-needed.mjs";

function hold(port) {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

function freePort() {
  return new Promise((resolve) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

test("a busy port gives the plain message naming it, and fails", async (t) => {
  // Use a free port the test holds itself, so a running copy of Accountable doesn't matter.
  const busy = await freePort();
  const server = await hold(busy);
  t.after(() => server.close());
  const messages = [];
  const result = await checkPorts([busy], { error: (m) => messages.push(m) });
  assert.equal(result, busy);
  assert.deepEqual(messages, [
    `Port ${busy} is in use. Close the program using it, or a running copy of Accountable, and try again.`,
  ]);
});

test("the second port is checked too", async (t) => {
  const free = await freePort();
  const busy = await freePort();
  const server = await hold(busy);
  t.after(() => server.close());
  const messages = [];
  assert.equal(await checkPorts([free, busy], { error: (m) => messages.push(m) }), busy);
  assert.match(messages[0], new RegExp(`Port ${busy} is in use`));
});

test("with both ports free the check passes", async () => {
  const ports = [await freePort(), await freePort()];
  const messages = [];
  assert.equal(await checkPorts(ports, { error: (m) => messages.push(m) }), null);
  assert.deepEqual(messages, []);
});

test("the real ports are 8000 and 5173", () => {
  assert.equal(BACKEND_PORT, 8000);
  assert.equal(FRONTEND_PORT, 5173);
});

test("on Windows the spawn options include shell: true", () => {
  assert.equal(spawnOptions("win32").shell, true);
  assert.equal(spawnOptions("darwin").shell, false);
  assert.equal(spawnOptions("linux").shell, false);
});

test("the backend runs on 127.0.0.1:8000 and the frontend opens the browser", () => {
  const [backend, frontend] = commands();
  assert.equal(backend.name, "backend");
  assert.match(backend.command, /^uv run uvicorn backend\.main:app --host 127\.0\.0\.1 --port 8000$/);
  assert.equal(frontend.name, "frontend");
  assert.equal(frontend.command, "npm run dev --workspace frontend -- --bypass-lock");
  assert.equal(frontend.env.ACCOUNTABLE_OPEN_BROWSER, "1");
});

test("stopping one stops both, and output is labelled", () => {
  const options = concurrentlyOptions();
  assert.deepEqual(options.killOthersOn, ["failure", "success"]);
  assert.equal(options.prefix, "name");
});

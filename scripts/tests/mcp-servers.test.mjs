// Every MCP server the repo shares is pinned to an exact version (SEC-AGT-05,
// SEC-WEB-13). It runs on each person's machine, so a new release must be a
// change someone reviews, and not something that arrives on the next start.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "../install-if-needed.mjs";

const { mcpServers } = JSON.parse(readFileSync(join(ROOT, ".mcp.json"), "utf8"));

for (const [name, server] of Object.entries(mcpServers)) {
  test(`the ${name} MCP server is pinned to an exact version`, () => {
    // Another way of running a server needs its own rule here first.
    assert.equal(server.command, "npx", "only npx servers are covered by this test");
    const spec = server.args.find((arg) => !arg.startsWith("-"));
    assert.match(spec, /^(@[\w.-]+\/)?[\w.-]+@\d+\.\d+\.\d+$/, spec);
  });
}

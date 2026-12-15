// npm run audit: scans the npm and Python dependencies for known
// vulnerabilities, failing on high and critical (SEC-WEB-12). It needs the
// internet and its results change daily, so it stays out of npm run check
// (docs/STANDARDS.md section 4, decision 3). Both scans run even when the
// first fails.
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { runAll } from "./test-all.mjs";

export const AUDITS = [
  { name: "npm", script: "audit:npm", what: "npm audit: npm packages, failing on high and critical" },
  {
    name: "lint-tools",
    script: "audit:lint-tools",
    what: "npm audit: the lint tools' own npm packages (tools/eslint), failing on high and critical",
  },
  { name: "python", script: "audit:python", what: "pip-audit: Python packages" },
];

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exit(runAll({ suites: AUDITS, title: "Audit summary", noun: "scans" }));
}

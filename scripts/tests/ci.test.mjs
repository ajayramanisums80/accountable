// Checks what the CI workflow runs, and in what order. GitHub Actions can't
// run on a person's machine, so these tests stop a later edit from quietly
// dropping a step. workflows.test.mjs checks the security settings every
// workflow shares.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MIN_NODE_MAJOR, ROOT } from "../install-if-needed.mjs";
import { readWorkflow } from "./workflow.mjs";

const { text: WORKFLOW, code: CODE, jobs: JOBS } = readWorkflow("ci.yml");
const STEPS = JOBS[0].steps;

function step(namePart) {
  const match = STEPS.find((s) => s.name.includes(namePart));
  assert.ok(match, `no step named like "${namePart}"`);
  return match;
}

function stepIndex(predicate, what) {
  const index = STEPS.findIndex(predicate);
  assert.ok(index >= 0, `no step that ${what}`);
  return index;
}

test("there is one job, named check, on every push to any branch and not on tags", () => {
  assert.match(CODE, /^on:\n {2}push:\n {4}branches: \["\*\*"\]\n/m);
  assert.doesNotMatch(CODE, /^ {2}(schedule|tags):/m);
  assert.deepEqual(
    JOBS.map((job) => job.name),
    ["check"],
  );
});

test("checkout fetches the whole history, so old leaks are found", () => {
  const checkout = STEPS.find((s) => s.body.includes("actions/checkout@"));
  assert.ok(checkout, "no checkout step");
  assert.match(checkout.body, /fetch-depth: 0$/m);
});

test("gitleaks is pinned to a version and checked against its release checksum", () => {
  const version = CODE.match(/^ {6}GITLEAKS_VERSION: (\d+\.\d+\.\d+)$/m);
  assert.ok(version, "GITLEAKS_VERSION is not set to a version");
  assert.match(CODE, /^ {6}GITLEAKS_SHA256: [0-9a-f]{64}$/m);
  assert.match(WORKFLOW, new RegExp(`gitleaks_${version[1].replaceAll(".", "\\.")}_checksums\\.txt`));
  const install = step("Install gitleaks");
  assert.match(install.body, /releases\/download\/v\$\{GITLEAKS_VERSION\}\//);
  assert.match(install.body, /echo "\$GITLEAKS_SHA256 {2}.+" \| sha256sum --check --strict/);
  assert.doesNotMatch(install.body, /\|\s*(ba|z)?sh\b/, "never pipe a download into a shell");
});

test("the secret scans run first, before uv is set up and before npm run check", () => {
  const history = stepIndex((s) => /run: npm run check:secrets-history$/m.test(s.body), "scans the history");
  const folder = stepIndex((s) => /run: npm run check:secrets-folder$/m.test(s.body), "scans the folder");
  const gitleaks = stepIndex((s) => s.name.includes("Install gitleaks"), "installs gitleaks");
  const uv = stepIndex((s) => s.body.includes("astral-sh/setup-uv@"), "sets up uv");
  const check = stepIndex((s) => /run: npm run check$/m.test(s.body), "runs npm run check");
  assert.ok(gitleaks < history && gitleaks < folder, "gitleaks is installed before the scans");
  assert.ok(history < uv && folder < uv, "the scans come before uv");
  assert.ok(uv < check, "uv is set up before npm run check");
  assert.ok(
    !STEPS.some((s) => /npm (ci|install)\b/.test(s.body)),
    "npm run check's precheck installs, not the workflow",
  );
});

test("Node comes from .nvmrc, which names a supported major version", () => {
  assert.match(step("Set up Node").body, /node-version-file: \.nvmrc$/m);
  const major = Number.parseInt(readFileSync(join(ROOT, ".nvmrc"), "utf8").trim(), 10);
  assert.ok(major >= MIN_NODE_MAJOR, `.nvmrc names Node ${major}, older than ${MIN_NODE_MAJOR}`);
});

test("the end-to-end tests use the runner's Chrome, not a downloaded browser", () => {
  assert.doesNotMatch(CODE, /playwright install/);
});

test("the Playwright report is uploaded only when the run fails", () => {
  const upload = STEPS.find((s) => s.body.includes("actions/upload-artifact@"));
  assert.ok(upload, "no upload step");
  assert.match(upload.body, /^ {8}if: failure\(\)$/m);
  assert.match(upload.body, /playwright-report\//);
  assert.match(upload.body, /test-results\//);
  assert.match(upload.body, /retention-days: \d+$/m);
});

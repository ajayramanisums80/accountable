// Reads a GitHub Actions workflow for the tests. It relies on the layout our
// workflows use (two-space indents, every step starting with "- name:"), so
// the project needs no YAML parser.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "../install-if-needed.mjs";

const FOLDER = join(ROOT, ".github", "workflows");

export const WORKFLOW_FILES = readdirSync(FOLDER).filter((file) => /\.ya?ml$/.test(file));

function stepsOf(lines) {
  const steps = [];
  for (const line of lines) {
    const start = line.match(/^ {6}- name: (.+)$/);
    if (start) steps.push({ name: start[1], lines: [] });
    else if (steps.length > 0) steps.at(-1).lines.push(line);
  }
  return steps.map(({ name, lines: body }) => ({ name, body: body.join("\n") }));
}

// Each job's name, its text and its steps.
function jobsOf(lines) {
  const jobs = [];
  for (const line of lines.slice(lines.indexOf("jobs:") + 1)) {
    const start = line.match(/^ {2}([\w-]+):$/);
    if (start) jobs.push({ name: start[1], lines: [] });
    else if (jobs.length > 0) jobs.at(-1).lines.push(line);
  }
  return jobs.map(({ name, lines: body }) => ({ name, body: body.join("\n"), steps: stepsOf(body) }));
}

// `text` is the file as written. `code` and the jobs leave out comment lines,
// so a comment that mentions a command isn't taken for one.
export function readWorkflow(file) {
  const text = readFileSync(join(FOLDER, file), "utf8");
  const lines = text.split("\n").filter((line) => !line.trim().startsWith("#"));
  return { text, code: lines.join("\n"), jobs: jobsOf(lines) };
}

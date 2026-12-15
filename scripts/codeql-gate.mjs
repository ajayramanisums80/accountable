// Fails the security scans workflow when CodeQL finds something rated high or
// critical (docs/STANDARDS.md section 4, decision 5). CodeQL's own action only
// reports. It reads the results files CodeQL writes (SARIF, a JSON format).
//
// When it can't tell, it fails: no results file, a file that isn't CodeQL's, or
// a finding whose rule is missing. A gate that passes because it read nothing
// would look the same as clean code.
//
// The log of a public repo can be read by anyone with a GitHub account, so it
// names the kind of finding and not the file. The Security tab has the rest.
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// GitHub's own bands for CodeQL's score, from 0 to 10.
export const HIGH = 7;
export const CRITICAL = 9;

// CodeQL lists its rules by query pack, under the tool's extensions.
function rulesOf(run) {
  const components = [run.tool.driver, ...(run.tool.extensions ?? [])];
  return new Map(components.flatMap((component) => component.rules ?? []).map((rule) => [rule.id, rule]));
}

// The high and critical findings in one results file, one entry for each.
export function blockingFindings(sarif) {
  const runs = sarif.runs ?? [];
  if (runs.length === 0 || runs.some((run) => run.tool?.driver?.name !== "CodeQL" || !Array.isArray(run.results))) {
    throw new Error("this isn't a CodeQL results file");
  }
  return runs.flatMap((run) => {
    const rules = rulesOf(run);
    return run.results.flatMap((result) => {
      const id = result.ruleId ?? result.rule?.id;
      const rule = rules.get(id);
      if (!rule) throw new Error(`the results file has no rule called ${id}`);
      // Rules that aren't about security have no score.
      const score = Number(rule.properties?.["security-severity"] ?? 0);
      if (Number.isNaN(score)) throw new Error(`the score of ${id} isn't a number`);
      if (score < HIGH) return [];
      return [{ id, level: score >= CRITICAL ? "critical" : "high", title: rule.shortDescription?.text ?? id }];
    });
  });
}

// "high: Title (rule), 2 findings", critical first.
export function summarize(findings) {
  const counts = new Map();
  for (const { id, level, title } of findings) {
    const line = `${level}: ${title} (${id})`;
    counts.set(line, (counts.get(line) ?? 0) + 1);
  }
  return [...counts].sort().map(([line, count]) => `${line}, ${count} finding${count === 1 ? "" : "s"}`);
}

// Returns 0 when nothing high or critical was found, otherwise 1.
export function gate({ folder, log = console.log, error = console.error }) {
  let findings;
  try {
    if (!folder) throw new Error("no results folder was given");
    const files = readdirSync(folder).filter((file) => file.endsWith(".sarif"));
    if (files.length === 0) throw new Error(`there's no results file in ${folder}`);
    findings = files.flatMap((file) => blockingFindings(JSON.parse(readFileSync(join(folder, file), "utf8"))));
  } catch (err) {
    error(`Couldn't read CodeQL's results, so this counts as a failure: ${err.message}`);
    return 1;
  }
  if (findings.length === 0) {
    log("CodeQL found nothing rated high or critical.");
    return 0;
  }
  for (const line of summarize(findings)) error(line);
  error(
    "Fix each one at its cause. The file and line are in the repo's Security tab, under Code scanning, " +
      "with the branch filter set to this branch.",
  );
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exit(gate({ folder: process.argv[2] }));
}

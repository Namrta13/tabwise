#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { audit } from "./audit.js";
import { formatText, renderHtml } from "./report.js";
import { allRules, selectRules } from "./rules/index.js";
import { serveFolder } from "./serve.js";
import { VERSION } from "./version.js";

const HELP = `tabwise ${VERSION}: accessibility audit engine

Usage:
  tabwise audit <url-or-file> [options]   Audit one page
  tabwise rules                           List the rules
  tabwise serve <folder> [--port <n>]     Serve a folder over http for testing

Audit options:
  --out <dir>        Folder for report.json, report.html and screenshot.png (default: reports)
  --rules <a,b>      Run only these rules
  --skip <a,b>       Don't run these rules
  --json             Print the report as JSON instead of the text summary

Other:
  --port <n>         Port for serve (default: 4173)
  -h, --help         Show this help
  -v, --version      Show the version

Exit codes: 0 no problems, 1 problems found, 2 the audit could not run.
`;

function list(value: string | undefined): string[] {
  return (value ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}

async function main(argv: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      out: { type: "string", default: "reports" },
      rules: { type: "string" },
      skip: { type: "string" },
      json: { type: "boolean" },
      port: { type: "string", default: "4173" },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  });

  if (values.version) {
    console.log(VERSION);
    return 0;
  }
  const [command, target] = positionals;
  if (values.help) {
    console.log(HELP);
    return 0;
  }

  if (command === "rules") {
    for (const r of allRules) console.log(`${r.id.padEnd(20)} ${r.wcag.join(", ").padEnd(14)} ${r.description}`);
    return 0;
  }

  if (command === "serve" && target) {
    const server = await serveFolder(target, Number(values.port));
    console.log(`Serving ${resolve(target)} at ${server.url}/ (Ctrl+C to stop)`);
    await new Promise(() => {});
  }

  if (command !== "audit" || !target) {
    console.log(HELP);
    return 2;
  }

  const rules = selectRules(list(values.rules), list(values.skip));
  const outDir = resolve(values.out!);
  const { report } = await audit(target, { outDir, rules });
  const reportPath = join(outDir, "report.html");
  writeFileSync(join(outDir, "report.json"), JSON.stringify(report, null, 2) + "\n");
  writeFileSync(reportPath, renderHtml(report));

  console.log(values.json ? JSON.stringify(report, null, 2) : formatText(report, reportPath));
  return report.findings.length === 0 ? 0 : 1;
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (err: unknown) => {
    console.error(`tabwise: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  },
);

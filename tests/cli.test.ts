import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { allRules } from "../src/rules/index.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = mkdtempSync(join(tmpdir(), "tabwise-cli-"));
afterAll(() => rmSync(out, { recursive: true, force: true }));

// Runs the CLI from source, the way `npm run audit` does.
function tabwise(...args: string[]) {
  const res = spawnSync(process.execPath, ["--import", "tsx", "src/cli.ts", ...args], {
    cwd: root,
    encoding: "utf8",
  });
  return { code: res.status, stdout: res.stdout, stderr: res.stderr };
}

describe("tabwise CLI", () => {
  it("lists every rule", () => {
    const { code, stdout } = tabwise("rules");
    expect(code).toBe(0);
    for (const r of allRules) expect(stdout).toContain(r.id);
  });

  it("exits 0 and writes the reports for a clean page", () => {
    const dir = join(out, "clean");
    const { code, stdout } = tabwise("audit", "fixtures/clean.html", "--out", dir);
    expect(code).toBe(0);
    expect(stdout).toContain("No problems found");
    const report = JSON.parse(readFileSync(join(dir, "report.json"), "utf8"));
    expect(report.findings).toEqual([]);
    expect(readFileSync(join(dir, "report.html"), "utf8")).toContain("No problems found.");
    expect(readFileSync(join(dir, "screenshot.png")).subarray(1, 4).toString()).toBe("PNG");
  });

  it("exits 1 when there are problems and can run only some rules", () => {
    const { code, stdout } = tabwise(
      "audit", "fixtures/links-buttons.html", "--out", join(out, "links"), "--rules", "link-name", "--json",
    );
    expect(code).toBe(1);
    const report = JSON.parse(stdout);
    expect(new Set(report.findings.map((f: { ruleId: string }) => f.ruleId))).toEqual(new Set(["link-name"]));
    expect(report.findings).toHaveLength(3);
  });

  it("exits 2 with a clear message for an unknown rule or a missing file", () => {
    const badRule = tabwise("audit", "fixtures/clean.html", "--out", join(out, "x"), "--rules", "nope");
    expect(badRule.code).toBe(2);
    expect(badRule.stderr).toContain('Unknown rule "nope"');

    const noFile = tabwise("audit", "fixtures/missing.html", "--out", join(out, "y"));
    expect(noFile.code).toBe(2);
    expect(noFile.stderr).toContain("No such file");
  });

  it("shows help and exits 2 without a command", () => {
    const { code, stdout } = tabwise();
    expect(code).toBe(2);
    expect(stdout).toContain("Usage:");
  });
});

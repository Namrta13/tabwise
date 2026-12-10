import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { audit } from "../src/audit.js";
import { launchBrowser } from "../src/loader.js";

// Every fixtures/<name>.html has a <name>.expected.json listing the problems
// it should give. The audit must find exactly those: nothing missed and no
// false alarms.
const dir = fileURLToPath(new URL("../fixtures/", import.meta.url));
const pages = readdirSync(dir).filter((f) => f.endsWith(".html")).sort();

interface Expected {
  ruleId: string;
  selector: string;
}

const key = (f: Expected) => `${f.ruleId} ${f.selector}`;

let browser: Browser;
beforeAll(async () => {
  browser = await launchBrowser();
});
afterAll(async () => {
  await browser?.close();
});

describe("fixture pages", () => {
  it("has a clean page and an expected file for every page", () => {
    expect(pages).toContain("clean.html");
    for (const p of pages) {
      expect(() => readFileSync(dir + p.replace(/\.html$/, ".expected.json"))).not.toThrow();
    }
  });

  for (const file of pages) {
    it(`finds exactly the known problems in ${file}`, async () => {
      const expected = JSON.parse(
        readFileSync(dir + file.replace(/\.html$/, ".expected.json"), "utf8"),
      ) as Expected[];
      const { report } = await audit(dir + file, { browser });
      expect(report.findings.map(key).sort()).toEqual(expected.map(key).sort());
    });
  }
});

import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Browser } from "playwright";
import { collectSnapshot, DEFAULT_VIEWPORT, launchBrowser, loadPage, toUrl } from "./loader.js";
import { allRules, runRules } from "./rules/index.js";
import type { PageSnapshot, Report, Rule } from "./types.js";
import { VERSION } from "./version.js";

export interface AuditOptions {
  /** Folder for the screenshot. No screenshot is taken without it. */
  outDir?: string;
  /** Reuse a running browser (tests start one for the whole run). */
  browser?: Browser;
  rules?: Rule[];
}

export interface AuditResult {
  report: Report;
  snapshot: PageSnapshot;
}

/** Loads one page in Chrome, checks it and returns the report. */
export async function audit(target: string, options: AuditOptions = {}): Promise<AuditResult> {
  const url = toUrl(target);
  const browser = options.browser ?? (await launchBrowser());
  const context = await browser.newContext({ viewport: DEFAULT_VIEWPORT });
  try {
    const page = await context.newPage();
    await loadPage(page, url);
    const snapshot = await collectSnapshot(page);
    const findings = runRules(snapshot, options.rules ?? allRules);

    let screenshot: string | null = null;
    if (options.outDir) {
      mkdirSync(options.outDir, { recursive: true });
      screenshot = "screenshot.png";
      await page.screenshot({ path: join(options.outDir, screenshot), fullPage: true });
    }

    const report: Report = {
      tool: "tabwise",
      version: VERSION,
      target,
      url,
      auditedAt: new Date().toISOString(),
      findings,
      screenshot,
    };
    return { report, snapshot };
  } finally {
    await context.close();
    if (!options.browser) await browser.close();
  }
}

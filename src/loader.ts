import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, type Browser, type Page } from "playwright";
import { parseColor } from "./contrast.js";
import type { ElementSnapshot, NameSource, PageSnapshot, Rgba } from "./types.js";

export const DEFAULT_VIEWPORT = { width: 1280, height: 800 };

/**
 * Starts headless Chrome. Uses Playwright's own Chromium when it is
 * installed, otherwise the Chrome installed on the machine. Set
 * TABWISE_CHROME_CHANNEL (for example "chrome") or TABWISE_CHROME_PATH to
 * choose one yourself.
 */
export async function launchBrowser(): Promise<Browser> {
  const channel = process.env.TABWISE_CHROME_CHANNEL || undefined;
  const executablePath = process.env.TABWISE_CHROME_PATH || undefined;
  if (channel || executablePath) {
    return chromium.launch({ channel, executablePath });
  }
  try {
    return await chromium.launch();
  } catch (first) {
    try {
      return await chromium.launch({ channel: "chrome" });
    } catch {
      throw first;
    }
  }
}

/** Turns a URL or a path to a local HTML file into a URL Chrome can open. */
export function toUrl(target: string): string {
  if (/^(https?|file|about|data):/i.test(target)) return target;
  const path = resolve(target);
  if (!existsSync(path)) {
    throw new Error(`No such file: ${path}. Give a URL (https://...) or a path to an HTML file.`);
  }
  return pathToFileURL(path).href;
}

/** Opens the URL and waits until the page has settled enough to audit. */
export async function loadPage(page: Page, url: string): Promise<void> {
  await page.goto(url, { waitUntil: "load" });
  // Pages that keep a connection open never reach network idle, so this
  // waits a short while and then carries on.
  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {});
  // Font loading changes text size, and with it the large-text rule.
  await page.evaluate("document.fonts.ready.then(() => true)");
}

let collectorSource: string | null = null;

function collector(): string {
  // collect.browser.js sits next to this file in both src/ and dist/.
  collectorSource ??= readFileSync(new URL("./collect.browser.js", import.meta.url), "utf8");
  return `(${collectorSource.trim()})()`;
}

interface RawElement extends Omit<ElementSnapshot, "color" | "backgroundLayers" | "nameSource"> {
  color: string;
  backgroundLayers: string[];
  nameSource: string | null;
}

interface RawSnapshot extends Omit<PageSnapshot, "elements"> {
  elements: RawElement[];
}

/** Reads the rendered page into a PageSnapshot the rules can check. */
export async function collectSnapshot(page: Page): Promise<PageSnapshot> {
  const raw = (await page.evaluate(collector())) as RawSnapshot;
  return fromRaw(raw);
}

export function fromRaw(raw: RawSnapshot): PageSnapshot {
  const elements = raw.elements.map((el): ElementSnapshot => {
    const color = parseColor(el.color);
    const layers = el.backgroundLayers.map(parseColor);
    const unreadable = color === null || layers.some((l) => l === null);
    return {
      ...el,
      nameSource: el.nameSource as NameSource,
      color,
      backgroundLayers: layers.filter((l): l is Rgba => l !== null),
      backgroundComplex: el.backgroundComplex || unreadable,
    };
  });
  return {
    url: raw.url,
    title: raw.title?.trim() || null,
    lang: raw.lang?.trim() || null,
    viewport: raw.viewport,
    viewportMeta: raw.viewportMeta,
    brokenRefs: raw.brokenRefs,
    elements,
  };
}

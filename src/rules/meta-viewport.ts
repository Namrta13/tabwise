import type { Rule } from "../types.js";

/** Reads "width=device-width, initial-scale=1" into a map of lower-case keys. */
export function parseViewport(content: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const part of content.split(/[,;]/)) {
    const [key, value = ""] = part.split("=").map((s) => s.trim().toLowerCase());
    if (key) out.set(key, value);
  }
  return out;
}

/**
 * WCAG 1.4.4: users can zoom text to 200%. A viewport tag that turns off
 * pinch zoom, or caps it below 2, stops that on phones.
 */
export const metaViewport: Rule = {
  id: "meta-viewport",
  wcag: ["1.4.4"],
  description: "The viewport tag doesn't stop zooming.",
  check(page) {
    if (page.viewportMeta === null) return [];
    const viewport = parseViewport(page.viewportMeta);
    const problems: string[] = [];
    const scalable = viewport.get("user-scalable");
    if (scalable === "no" || scalable === "0") problems.push(`user-scalable=${scalable} turns zoom off`);
    const max = viewport.get("maximum-scale");
    if (max !== undefined && max !== "" && Number(max) < 2) {
      problems.push(`maximum-scale=${max} stops zoom below 200%`);
    }
    if (problems.length === 0) return [];
    return [{
      ruleId: this.id,
      wcag: this.wcag,
      selector: 'meta[name="viewport"]',
      message: `The viewport tag blocks zoom: ${problems.join(" and ")}.`,
      box: null,
    }];
  },
};

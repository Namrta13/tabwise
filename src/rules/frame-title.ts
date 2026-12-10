import type { Finding, Rule } from "../types.js";

/** WCAG 4.1.2: every frame has a title, so users know what it holds before entering it. */
export const frameTitle: Rule = {
  id: "frame-title",
  wcag: ["4.1.2"],
  description: "Frames have a title.",
  check(page) {
    const findings: Finding[] = [];
    for (const el of page.elements) {
      if (!el.isFrame || el.hidden || el.name) continue;
      findings.push({
        ruleId: this.id,
        wcag: this.wcag,
        selector: el.selector,
        message: `<${el.tag}> has no title. Add a title that says what it holds.`,
        box: el.box,
      });
    }
    return findings;
  },
};

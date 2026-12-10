import type { Finding, Rule } from "../types.js";

/**
 * WCAG 2.4.4 and 4.1.2: every link has a name. An icon link with no text,
 * alt or aria-label is read out as just "link".
 */
export const linkName: Rule = {
  id: "link-name",
  wcag: ["2.4.4", "4.1.2"],
  description: "Links have a name.",
  check(page) {
    const findings: Finding[] = [];
    for (const el of page.elements) {
      if (!el.isLink || el.hidden || el.name) continue;
      findings.push({
        ruleId: this.id,
        wcag: this.wcag,
        selector: el.selector,
        message: "Link has no name. Give it text, an image with alt text or an aria-label.",
        box: el.box,
      });
    }
    return findings;
  },
};

import type { Finding, Rule } from "../types.js";

/**
 * WCAG 1.3.1 and 4.1.2: every form field has a name a screen reader can
 * announce. A placeholder counts as a name here, as it does in the
 * accessible name rules, even though a visible label is better.
 */
export const formLabel: Rule = {
  id: "form-label",
  wcag: ["1.3.1", "4.1.2"],
  description: "Form fields have a label.",
  check(page) {
    const findings: Finding[] = [];
    for (const el of page.elements) {
      if (!el.isField || el.hidden || el.name) continue;
      findings.push({
        ruleId: this.id,
        wcag: this.wcag,
        selector: el.selector,
        message: `Form field <${el.tag}> has no label. Add a <label for>, aria-label or aria-labelledby.`,
        box: el.box,
      });
    }
    return findings;
  },
};

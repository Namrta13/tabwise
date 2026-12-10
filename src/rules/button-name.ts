import type { Finding, Rule } from "../types.js";

/**
 * WCAG 4.1.2: every button has a name. Image buttons are left to the
 * image-alt rule so the same problem isn't reported twice.
 */
export const buttonName: Rule = {
  id: "button-name",
  wcag: ["4.1.2"],
  description: "Buttons have a name.",
  check(page) {
    const findings: Finding[] = [];
    for (const el of page.elements) {
      if (!el.isButton || el.hidden || el.name) continue;
      const what = el.tag === "input" ? `<input type="${el.inputType}">` : el.tag === "button" ? "<button>" : 'role="button"';
      findings.push({
        ruleId: this.id,
        wcag: this.wcag,
        selector: el.selector,
        message: `Button ${what} has no name. Give it text, a value or an aria-label.`,
        box: el.box,
      });
    }
    return findings;
  },
};

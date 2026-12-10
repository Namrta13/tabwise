import type { Rule } from "../types.js";

/**
 * WCAG 1.3.1 and 4.1.2: labels and descriptions that point at an id that
 * isn't on the page are lost. A misspelt aria-labelledby or label for= is
 * one of the most common ways a field "has a label" in the code but not
 * for a screen reader.
 */
export const ariaRef: Rule = {
  id: "aria-ref",
  wcag: ["1.3.1", "4.1.2"],
  description: "id references point at elements that exist.",
  check(page) {
    return page.brokenRefs.map((ref) => ({
      ruleId: this.id,
      wcag: this.wcag,
      selector: ref.selector,
      message: `${ref.attribute} points at ${ref.missing.map((id) => `"${id}"`).join(", ")}, which ${ref.missing.length === 1 ? "isn't" : "aren't"} on the page.`,
      box: null,
    }));
  },
};

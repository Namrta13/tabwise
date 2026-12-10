import type { ElementSnapshot, Finding, Rule } from "../types.js";

function visibleHeadings(elements: ElementSnapshot[]): (ElementSnapshot & { headingLevel: number })[] {
  return elements.filter(
    (el): el is ElementSnapshot & { headingLevel: number } => el.headingLevel !== null && !el.hidden,
  );
}

/**
 * WCAG 1.3.1: heading levels show the page's structure, so going deeper
 * should not skip a level (an h2 followed by an h4). Going back up by any
 * number of levels is fine, and so is a page that doesn't start at h1.
 */
export const headingOrder: Rule = {
  id: "heading-order",
  wcag: ["1.3.1"],
  description: "Heading levels don't skip when going deeper.",
  check(page) {
    const findings: Finding[] = [];
    let previous: number | null = null;
    for (const el of visibleHeadings(page.elements)) {
      if (previous !== null && el.headingLevel > previous + 1) {
        findings.push({
          ruleId: this.id,
          wcag: this.wcag,
          selector: el.selector,
          message: `Heading level ${el.headingLevel} comes after level ${previous}, skipping level ${previous + 1}.`,
          box: el.box,
        });
      }
      previous = el.headingLevel;
    }
    return findings;
  },
};

/** WCAG 2.4.6 and 1.3.1: a heading with no text gives screen reader users an empty stop. */
export const emptyHeading: Rule = {
  id: "empty-heading",
  wcag: ["1.3.1", "2.4.6"],
  description: "Headings have text.",
  check(page) {
    return visibleHeadings(page.elements)
      .filter((el) => !el.name)
      .map((el) => ({
        ruleId: this.id,
        wcag: this.wcag,
        selector: el.selector,
        message: `Heading level ${el.headingLevel} is empty.`,
        box: el.box,
      }));
  },
};

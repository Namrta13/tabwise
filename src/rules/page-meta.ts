import type { Rule } from "../types.js";

/** WCAG 2.4.2: the page has a title. */
export const pageTitle: Rule = {
  id: "page-title",
  wcag: ["2.4.2"],
  description: "The page has a title.",
  check(page) {
    if (page.title) return [];
    return [{
      ruleId: this.id,
      wcag: this.wcag,
      selector: "html",
      message: "Page has no <title>, or the title is empty.",
      box: null,
    }];
  },
};

// A loose check of a BCP 47 language tag: "en", "en-GB", "zh-Hant-TW".
const LANG_TAG = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i;

/** WCAG 3.1.1: the page says what language it is in. */
export const pageLang: Rule = {
  id: "page-lang",
  wcag: ["3.1.1"],
  description: "The <html> element has a valid lang attribute.",
  check(page) {
    if (page.lang && LANG_TAG.test(page.lang)) return [];
    const message = page.lang
      ? `lang="${page.lang}" is not a valid language tag. Use one like "en" or "en-GB".`
      : 'The <html> element has no lang attribute. Add one, for example lang="en".';
    return [{ ruleId: this.id, wcag: this.wcag, selector: "html", message, box: null }];
  },
};

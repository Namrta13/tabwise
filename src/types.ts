/** A rectangle in CSS pixels, relative to the top-left of the whole page. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A colour with channels 0-255 and alpha 0-1. */
export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** Where an element's accessible name came from, in the order tabwise checks them. */
export type NameSource =
  | "aria-labelledby"
  | "aria-label"
  | "label"
  | "alt"
  | "value"
  | "content"
  | "title"
  | "placeholder"
  | null;

/**
 * One element the rules care about, as collected from the rendered page.
 * An element can be more than one kind at once (a button is a field-like
 * control and also has its own text), so the kinds are flags, not a union.
 */
export interface ElementSnapshot {
  selector: string;
  tag: string;
  role: string | null;
  box: Box;
  /** Not rendered, zero-sized, or inside aria-hidden="true". */
  hidden: boolean;
  disabled: boolean;

  /** Accessible name, trimmed. Empty string when there is none. */
  name: string;
  nameSource: NameSource;

  isImage: boolean;
  /** null when the alt attribute is missing, "" when it is present but empty. */
  alt: string | null;
  /** role="presentation" or role="none". */
  presentational: boolean;

  /** A form field that needs a label (text inputs, checkboxes, selects, textareas and so on). */
  isField: boolean;
  /** The type of an <input>, null for other elements. */
  inputType: string | null;
  /** The autocomplete attribute of a form field, null when it has none. */
  autocomplete: string | null;

  /** An <a href> or role="link". */
  isLink: boolean;
  /** A <button>, an input button or role="button" (image buttons are images). */
  isButton: boolean;
  /** 1 to 6 for headings (aria-level wins over the tag), null otherwise. */
  headingLevel: number | null;
  /** An <iframe> or <frame>. */
  isFrame: boolean;

  /** The element has visible text of its own (not only inside child elements). */
  hasOwnText: boolean;
  text: string;
  /** Computed text colour, or null if Chrome gave a format tabwise doesn't read yet. */
  color: Rgba | null;
  /**
   * Background colour layers from the element up to the first opaque one,
   * nearest first. The page canvas (white) is added when nothing is opaque.
   */
  backgroundLayers: Rgba[];
  /**
   * The background isn't a plain colour: a background image or gradient,
   * opacity below 1, a text shadow, or a colour format tabwise can't read.
   * Plain-colour contrast can't judge these; milestone 2 samples pixels instead.
   */
  backgroundComplex: boolean;
  fontSizePx: number;
  fontWeight: number;
}

export interface PageSnapshot {
  url: string;
  /** Trimmed document title, or null when there is no title or it is empty. */
  title: string | null;
  /** The lang attribute of <html>, or null when missing or empty. */
  lang: string | null;
  viewport: { width: number; height: number };
  /** The content of <meta name="viewport">, or null when there is none. */
  viewportMeta: string | null;
  /** Attributes that point at ids that don't exist on the page. */
  brokenRefs: BrokenRef[];
  elements: ElementSnapshot[];
}

export interface BrokenRef {
  selector: string;
  /** aria-labelledby, aria-describedby, aria-controls, aria-owns or for. */
  attribute: string;
  missing: string[];
}

export interface Finding {
  ruleId: string;
  /** WCAG 2.2 success criteria, for example "1.4.3". */
  wcag: string[];
  /** CSS selector of the element, or "html" for page-level problems. */
  selector: string;
  message: string;
  box: Box | null;
}

export interface Rule {
  id: string;
  wcag: string[];
  description: string;
  check(page: PageSnapshot): Finding[];
}

export interface Report {
  tool: "tabwise";
  version: string;
  target: string;
  url: string;
  auditedAt: string;
  findings: Finding[];
  /** File name of the full-page screenshot, next to the report files. */
  screenshot: string | null;
}

import type { ElementSnapshot, PageSnapshot } from "../src/types.js";

/** A snapshot element with every flag off, for rule tests without a browser. */
export function el(over: Partial<ElementSnapshot> = {}): ElementSnapshot {
  return {
    selector: "#x",
    tag: "div",
    role: null,
    box: { x: 0, y: 0, width: 100, height: 20 },
    hidden: false,
    disabled: false,
    name: "",
    nameSource: null,
    isImage: false,
    alt: null,
    presentational: false,
    isField: false,
    inputType: null,
    autocomplete: null,
    isLink: false,
    isButton: false,
    headingLevel: null,
    isFrame: false,
    hasOwnText: false,
    text: "",
    color: null,
    backgroundLayers: [],
    backgroundComplex: false,
    fontSizePx: 16,
    fontWeight: 400,
    ...over,
  };
}

export function page(elements: ElementSnapshot[], over: Partial<PageSnapshot> = {}): PageSnapshot {
  return {
    url: "file:///test.html",
    title: "Test",
    lang: "en",
    viewport: { width: 1280, height: 800 },
    viewportMeta: null,
    brokenRefs: [],
    elements,
    ...over,
  };
}

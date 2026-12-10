// Runs inside the page through page.evaluate. It is plain JavaScript on
// purpose: the loader sends this file to Chrome as text, so it must not rely
// on helpers a TypeScript build might add. It returns raw strings (colours
// as Chrome computed them); src/loader.ts turns them into a PageSnapshot.
(() => {
  // Input types that are buttons, not fields that need a label.
  const NOT_FIELDS = new Set(["hidden", "submit", "reset", "button", "image"]);
  // Input types that are buttons and get their name from value.
  const INPUT_BUTTONS = new Set(["submit", "reset", "button"]);
  // Elements whose text is never drawn as page text.
  const NO_TEXT = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "TITLE", "OPTION", "OPTGROUP"]);
  // Roles whose accessible name can come from their content (accname 1.2).
  const NAME_FROM_CONTENT = new Set([
    "button", "link", "heading", "menuitem", "menuitemcheckbox", "menuitemradio",
    "option", "tab", "treeitem", "cell", "columnheader", "rowheader", "tooltip",
    "checkbox", "radio", "switch",
  ]);
  // Attributes that point at other elements by id.
  const ID_REF_ATTRS = ["aria-labelledby", "aria-describedby", "aria-controls", "aria-owns", "for"];

  function uniqueId(el) {
    if (!el.id) return null;
    const sel = "#" + CSS.escape(el.id);
    return document.querySelectorAll(sel).length === 1 ? sel : null;
  }

  // A short CSS path: a unique id where there is one, nth-of-type otherwise.
  function cssPath(el) {
    const parts = [];
    let node = el;
    while (node && node.nodeType === 1 && node !== document.documentElement) {
      const id = uniqueId(node);
      if (id) {
        parts.unshift(id);
        return parts.join(" > ");
      }
      let part = node.tagName.toLowerCase();
      const parent = node.parentElement;
      if (parent) {
        const same = Array.from(parent.children).filter((c) => c.tagName === node.tagName);
        if (same.length > 1) part += ":nth-of-type(" + (same.indexOf(node) + 1) + ")";
      }
      parts.unshift(part);
      node = parent;
    }
    parts.unshift("html");
    return parts.join(" > ");
  }

  function clean(s) {
    return (s || "").replace(/\s+/g, " ").trim();
  }

  function isHidden(el) {
    if (el.closest('[aria-hidden="true"]')) return true;
    if (typeof el.checkVisibility === "function" &&
        !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) {
      return true;
    }
    const r = el.getBoundingClientRect();
    return r.width === 0 && r.height === 0;
  }

  // The element's role: the role attribute, or the implicit role of the
  // elements tabwise cares about.
  function roleOf(el) {
    const explicit = clean(el.getAttribute("role")).split(" ")[0];
    if (explicit) return explicit;
    const tag = el.tagName;
    if (tag === "A" && el.hasAttribute("href")) return "link";
    if (tag === "BUTTON") return "button";
    if (tag === "INPUT" && (INPUT_BUTTONS.has(el.type) || el.type === "image")) return "button";
    if (/^H[1-6]$/.test(tag)) return "heading";
    if (tag === "IMG") return el.getAttribute("alt") === "" ? "presentation" : "img";
    return null;
  }

  function isImage(el) {
    if (el.tagName === "IMG") return true;
    if (el.tagName === "INPUT" && el.type === "image") return true;
    return el.getAttribute("role") === "img";
  }

  function isField(el) {
    if (el.tagName === "SELECT" || el.tagName === "TEXTAREA") return true;
    return el.tagName === "INPUT" && !NOT_FIELDS.has(el.type);
  }

  function isLink(el, role) {
    return role === "link";
  }

  // Buttons other than image buttons, which the image rule covers.
  function isButton(el, role) {
    if (el.tagName === "INPUT" && el.type === "image") return false;
    return role === "button";
  }

  function headingLevel(el, role) {
    const m = el.tagName.match(/^H([1-6])$/);
    if (role !== "heading") return null;
    const aria = parseInt(el.getAttribute("aria-level") || "", 10);
    if (aria >= 1) return aria;
    return m ? Number(m[1]) : 2;
  }

  // Text an element gives its parent's name: the "name from content" step.
  // Hidden children are left out; images give their alt; children with
  // their own aria-label give that.
  function nameFromContent(el, depth) {
    if (depth > 20) return "";
    let out = "";
    for (const child of el.childNodes) {
      if (child.nodeType === 3) {
        out += child.textContent;
        continue;
      }
      if (child.nodeType !== 1) continue;
      if (NO_TEXT.has(child.tagName)) continue;
      if (child.getAttribute("aria-hidden") === "true") continue;
      if (typeof child.checkVisibility === "function" &&
          !child.checkVisibility({ checkVisibilityCSS: true })) continue;
      const label = clean(child.getAttribute("aria-label"));
      if (label) {
        out += " " + label + " ";
      } else if (child.tagName === "IMG") {
        out += " " + (child.getAttribute("alt") || "") + " ";
      } else if (child.tagName === "svg" || child.tagName === "SVG") {
        const title = child.querySelector("title");
        out += " " + (title ? title.textContent : "") + " ";
      } else {
        // Block children read as separate words.
        out += " " + nameFromContent(child, depth + 1) + " ";
      }
    }
    return out;
  }

  // A practical part of the accessible name rules (accname 1.2 as HTML-AAM
  // applies it): enough for images, form fields, links, buttons and headings.
  function accessibleName(el, role) {
    const labelledBy = el.getAttribute("aria-labelledby");
    if (labelledBy) {
      const text = clean(labelledBy.split(/\s+/)
        .map((id) => document.getElementById(id))
        .filter(Boolean)
        .map((n) => clean(n.getAttribute("aria-label")) || nameFromContent(n, 0))
        .join(" "));
      if (text) return [text, "aria-labelledby"];
    }
    const ariaLabel = clean(el.getAttribute("aria-label"));
    if (ariaLabel) return [ariaLabel, "aria-label"];
    if (el.labels && el.labels.length) {
      const text = clean(Array.from(el.labels).map((l) => nameFromContent(l, 0)).join(" "));
      if (text) return [text, "label"];
    }
    if (el.tagName === "IMG" || (el.tagName === "INPUT" && el.type === "image")) {
      const alt = clean(el.getAttribute("alt"));
      if (alt) return [alt, "alt"];
    }
    if (el.tagName === "INPUT" && INPUT_BUTTONS.has(el.type)) {
      const value = clean(el.getAttribute("value"));
      if (value) return [value, "value"];
      // Browsers show "Submit" and "Reset" when there is no value.
      if (el.type === "submit") return ["Submit", "value"];
      if (el.type === "reset") return ["Reset", "value"];
    }
    if (el.tagName === "IFRAME" || el.tagName === "FRAME") {
      const title = clean(el.getAttribute("title"));
      if (title) return [title, "title"];
    }
    if (role && NAME_FROM_CONTENT.has(role) && !isField(el)) {
      const text = clean(nameFromContent(el, 0));
      if (text) return [text, "content"];
    }
    const title = clean(el.getAttribute("title"));
    if (title) return [title, "title"];
    if (isField(el)) {
      const placeholder = clean(el.getAttribute("placeholder"));
      if (placeholder) return [placeholder, "placeholder"];
    }
    return ["", null];
  }

  function ownText(el) {
    if (NO_TEXT.has(el.tagName)) return "";
    let text = "";
    for (const child of el.childNodes) {
      if (child.nodeType === 3) text += child.textContent;
    }
    return clean(text);
  }

  function alphaOf(color) {
    if (color === "transparent") return 0;
    const m = color.match(/^rgba?\(([^)]+)\)$/);
    if (!m) return null;
    const parts = m[1].split(/[\s,/]+/).filter(Boolean);
    return parts.length === 4 ? parseFloat(parts[3]) : 1;
  }

  // Background colours from the element up to the first opaque one.
  // Anything that isn't a plain colour marks the element as complex.
  function backgrounds(el) {
    const layers = [];
    let complex = false;
    const own = getComputedStyle(el);
    if (own.textShadow && own.textShadow !== "none") complex = true;
    let node = el;
    while (node && node.nodeType === 1) {
      const cs = getComputedStyle(node);
      if (cs.backgroundImage && cs.backgroundImage !== "none") complex = true;
      if (parseFloat(cs.opacity) < 1) complex = true;
      const alpha = alphaOf(cs.backgroundColor);
      if (alpha === null) {
        complex = true;
        break;
      }
      if (alpha > 0) layers.push(cs.backgroundColor);
      if (alpha >= 1) break;
      node = node.parentElement;
    }
    return { layers, complex };
  }

  // id references that point at nothing, for every attribute that takes ids.
  function brokenRefs() {
    const out = [];
    const selector = ID_REF_ATTRS.map((a) => "[" + a + "]").join(", ");
    for (const el of document.querySelectorAll(selector)) {
      for (const attr of ID_REF_ATTRS) {
        const value = el.getAttribute(attr);
        if (value === null) continue;
        const ids = clean(value).split(" ").filter(Boolean);
        const missing = ids.filter((id) => !document.getElementById(id));
        if (missing.length) out.push({ selector: cssPath(el), attribute: attr, missing });
      }
    }
    return out;
  }

  const elements = [];
  for (const el of document.querySelectorAll("body, body *")) {
    const role = roleOf(el);
    const image = isImage(el);
    const field = isField(el);
    const link = isLink(el, role);
    const button = isButton(el, role);
    const level = headingLevel(el, role);
    const frame = el.tagName === "IFRAME" || el.tagName === "FRAME";
    const text = ownText(el);
    if (!image && !field && !link && !button && level === null && !frame && !text) continue;

    const rect = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const [name, nameSource] = accessibleName(el, role);
    const bg = text ? backgrounds(el) : { layers: [], complex: false };

    elements.push({
      selector: cssPath(el),
      tag: el.tagName.toLowerCase(),
      role: el.getAttribute("role"),
      box: {
        x: rect.left + window.scrollX,
        y: rect.top + window.scrollY,
        width: rect.width,
        height: rect.height,
      },
      hidden: isHidden(el),
      disabled: el.closest(':disabled, [aria-disabled="true"]') !== null,
      name,
      nameSource,
      isImage: image,
      alt: el.tagName === "IMG" ? el.getAttribute("alt") : null,
      presentational: el.getAttribute("role") === "presentation" || el.getAttribute("role") === "none",
      isField: field,
      inputType: el.tagName === "INPUT" ? el.type : null,
      autocomplete: field ? el.getAttribute("autocomplete") : null,
      isLink: link,
      isButton: button,
      headingLevel: level,
      isFrame: frame,
      hasOwnText: text.length > 0,
      text,
      color: cs.color,
      backgroundLayers: bg.layers,
      backgroundComplex: bg.complex,
      fontSizePx: parseFloat(cs.fontSize),
      fontWeight: parseFloat(cs.fontWeight),
    });
  }

  const viewportMeta = document.querySelector('meta[name="viewport"]');

  return {
    url: location.href,
    title: document.title,
    lang: document.documentElement.getAttribute("lang"),
    viewport: { width: window.innerWidth, height: window.innerHeight },
    viewportMeta: viewportMeta ? viewportMeta.getAttribute("content") : null,
    brokenRefs: brokenRefs(),
    elements,
  };
})

# tabwise

An accessibility audit engine. tabwise loads a web page in headless Chrome and checks it against
WCAG 2.2. The aim is to cover what rule-based scanners can't judge from the markup alone: real
keyboard focus order, keyboard traps, whether focus can be seen and text contrast over gradients
and images. Every rule is tabwise's own code, with no audit library underneath.

Started on 10-Dec-2026.

## Done bar

On the fixture suite, tabwise finds at least 90% of the known problems and raises no issues on the
clean pages.

## What it checks today

| Rule | WCAG | What it looks for |
|---|---|---|
| `image-alt` | 1.1.1 | `<img>` with no `alt`, and image buttons or `role="img"` with no name. `alt=""` and `role="presentation"` count as decorative. |
| `form-label` | 1.3.1, 4.1.2 | Inputs, selects and textareas with no name from `aria-labelledby`, `aria-label`, `<label>`, `title` or `placeholder`. |
| `aria-ref` | 1.3.1, 4.1.2 | `aria-labelledby`, `aria-describedby`, `aria-controls`, `aria-owns` or `for` pointing at an id that isn't on the page. |
| `heading-order` | 1.3.1 | Heading levels that skip when going deeper (an h2 followed by an h4). `aria-level` counts. |
| `empty-heading` | 1.3.1, 2.4.6 | Visible headings with no text once hidden content is left out. |
| `autocomplete-valid` | 1.3.5 | `autocomplete` values that don't follow the HTML autofill grammar (`"mail"`, `"work name"`). |
| `text-contrast` | 1.4.3 | Text over a plain background colour below 4.5:1 (3:1 for large text). See-through colours are blended. Text over images, gradients, see-through elements or with a text shadow is skipped for now. |
| `meta-viewport` | 1.4.4 | A viewport tag with `user-scalable=no` or a `maximum-scale` below 2. |
| `page-title` | 2.4.2 | A missing or empty `<title>`. |
| `link-name` | 2.4.4, 4.1.2 | Links with no name: icon links, empty links, links around decorative images. |
| `page-lang` | 3.1.1 | A missing `lang` on `<html>`, or one that isn't a language tag. |
| `button-name` | 4.1.2 | Buttons, input buttons and `role="button"` with no name. |
| `frame-title` | 4.1.2 | Iframes with no title. |

Names follow a practical part of the accessible name rules (accname 1.2): `aria-labelledby`,
`aria-label`, `<label>`, `alt`, button `value`, then the element's own content (with hidden
children left out, image alt text and SVG titles counted), then `title` and `placeholder`.

## Run it

Needs Node 22 or later and Chrome. tabwise uses Playwright's Chromium if it is installed
(`npx playwright install chromium`) and the installed Chrome otherwise. To pick one yourself, set
`TABWISE_CHROME_CHANNEL=chrome` or `TABWISE_CHROME_PATH=/path/to/chrome`.

```bash
npm install
npm test
npm run build
node dist/cli.js audit fixtures/text-contrast.html --out reports/demo
```

Commands:

```bash
tabwise audit <url-or-file> [--out dir] [--rules a,b] [--skip a,b] [--json]
tabwise rules                      # list the rules
tabwise serve fixtures --port 4173 # serve a folder over http
```

`audit` takes a URL or a path to a local HTML file. It writes `report.json`, `report.html` and
`screenshot.png` to the `--out` folder (default `reports`). It exits with 0 when there are no
problems, 1 when there are and 2 when the audit can't run. During development,
`npm run audit -- <url-or-file>` runs it from the TypeScript source.

## How it works

1. **Load** (`src/loader.ts`): opens the page in Chrome at 1280 by 800, waits for load, a short
   network idle and web fonts.
2. **Snapshot** (`src/collect.browser.js`): runs in the page and collects the elements the rules
   need (images, form fields, links, buttons, headings, frames and elements with their own text)
   with their box, accessible name, computed colours and background layers. It also reads the
   viewport tag and finds id references that point at nothing. It is plain JavaScript because it
   is sent to Chrome as text.
3. **Rules** (`src/rules/`): plain functions from a snapshot to findings, so they can be tested
   without a browser.
4. **Report** (`src/report.ts`, `src/cli.ts`): JSON plus a static HTML page grouped by WCAG
   criterion, and a text summary in the terminal. The report page passes tabwise's own audit.
5. **Serve** (`src/serve.ts`): a small static server on 127.0.0.1 for pages that need a real
   origin rather than a `file://` URL. It only reads files inside the folder it serves.

## Fixtures and tests

Each `fixtures/<name>.html` page has a `<name>.expected.json` listing the problems it holds, as
rule and selector. There are 11 pages: 10 with known problems and `clean.html`, which must give no
findings. Every problem page also holds cases that look close but are fine, so false alarms show
up as test failures.

| Test file | What it covers |
|---|---|
| `tests/fixtures.test.ts` | Audits every fixture page in Chrome and fails on anything missed or extra |
| `tests/contrast.test.ts` | Colour parsing, luminance, contrast ratio, blending and the large-text limits |
| `tests/rules.test.ts`, `tests/rules-extra.test.ts` | Each rule on hand-built snapshots, the autofill grammar, the viewport parser and rule selection |
| `tests/serve.test.ts` | The static server, including refusing paths outside its folder, and an audit over http |
| `tests/cli.test.ts` | The CLI: rule list, reports written, `--rules`, `--json` and exit codes |
| `tests/report.test.ts` | The HTML report and the text summary |

All page content in the fixtures is made up.

## What's next

1. **Keyboard: focus order and traps.** Drive the page with real Tab and Shift+Tab presses, find
   traps and unreachable controls, and compare the tab order with the visual order (2.1.1, 2.1.2,
   2.4.3, 2.4.11).
2. **Pixels: contrast over gradients and images, and visible focus.** Read the pixels behind the
   text instead of the CSS colours, and compare each control focused and unfocused (1.4.3, 2.4.7).
3. **Fixture scoring and report UI.** A scorer that prints hits and false alarms per rule against
   the done bar, and a report page with boxes drawn on the screenshot.

Later: live region announcements, reading order from the accessibility tree and auditing several
pages in one run.

## Licence

MIT. See `LICENSE`.

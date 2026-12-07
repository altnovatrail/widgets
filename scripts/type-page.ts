// The page that measures, on the device that opens it, how wide each class of characters of a card
// of cards is in the system's own faces, against the width the drawing reckons it at:
//
//   node scripts/type-page.ts > <file>   prints the page, one file of HTML with nothing to load
//
// just type-page runs it, and just author serves the same page at /type. Its characters, their
// widths as reckoned and its faces are the drawing's own, read from drawing/cards/picture.ts and
// drawing/cards/style.css, so the page measures what a card lays and nothing copied by hand.

import { readFileSync } from "node:fs";
import { TYPE_CLASSES, type TypeClass, typeSizes } from "../drawing/cards/picture.ts";
import { hashSource } from "./bundle.ts";

/** The weights a card's lines are written at, those of its ID, its words and a task's text. */
export const WEIGHTS = [600, 700] as const;

/**
 * The sizes the characters are measured at, in CSS px: a large one, which the measurement in the
 * engines took, and each a card's lines are laid at, where an engine may round a character's width
 * to the pixel. A width is given in the type's size, the widest at any.
 */
export const SIZES: readonly number[] = [100, ...typeSizes()];

/** The faces a card's look names, from the font-family of its document. */
export function faces(css: string): string {
  // Plain index arithmetic instead of one pattern over the whole sheet, which would backtrack.
  const head = /html,\s*body\s*\{/.exec(css);
  const open = head === null ? -1 : head.index + head[0].length;
  const block = open < 0 ? "" : css.slice(open, css.indexOf("}", open));
  const key = block.indexOf("font-family:");
  const end = key < 0 ? -1 : block.indexOf(";", key);
  if (end < 0) throw new Error("the look of cards names no faces for its document");
  return block.slice(key + "font-family:".length, end).trim();
}

/** One class as the page measured it: its widest character at either weight, by either means. */
export interface Measured {
  readonly name: string;
  readonly reckoned: number;
  /** The widest character of the class. */
  readonly widest: string;
  /** Its widest in the type's size at any size, laid in the document as a card's lines are. */
  readonly laid: number;
  /** Its widest in the type's size at any size, by a canvas's measureText. */
  readonly drawn: number;
}

// The page's script: plain JavaScript, which no build touches, run as it is. It measures each
// character at each size in a span laid in the document, as a card's lines are, and by a canvas, as
// the measurement in the engines did, keeps the widest of a class by either, fills the rows the
// page lays as skeletons with it, and writes its text to copy. `measured` and the root's data-done
// are what a test reads.
const SCRIPT = `
const FACES = __FACES__;
const WEIGHTS = __WEIGHTS__;
const SIZES = __SIZES__;
const CLASSES = __CLASSES__;
const round = (n) => Math.round(n * 1000) / 1000;
async function run() {
  await document.fonts.ready;
  const context = document.createElement("canvas").getContext("2d");
  const probe = document.createElement("span");
  probe.className = "probe";
  probe.style.fontFamily = FACES;
  document.body.append(probe);
  const rows = CLASSES.map((c) => {
    let widest = "";
    let laid = 0;
    let drawn = 0;
    for (const character of Array.from(c.characters)) {
      for (const size of SIZES) {
        for (const weight of WEIGHTS) {
          probe.style.fontSize = size + "px";
          probe.style.fontWeight = String(weight);
          probe.textContent = character;
          const inDocument = probe.getBoundingClientRect().width / size;
          context.font = weight + " " + size + "px " + FACES;
          const onCanvas = context.measureText(character).width / size;
          if (Math.max(inDocument, onCanvas) > Math.max(laid, drawn)) widest = character;
          laid = Math.max(laid, inDocument);
          drawn = Math.max(drawn, onCanvas);
        }
      }
    }
    return { name: c.name, reckoned: c.reckoned, widest, laid: round(laid), drawn: round(drawn) };
  });
  probe.remove();
  // A canvas that cannot read the font keeps its default of 10 px, which the size tells; which of
  // the faces named it then takes, no page can tell.
  context.font = "600 100px " + FACES;
  const read = context.font.includes("100px");
  const device = [
    navigator.userAgent,
    "screen " + screen.width + " × " + screen.height + ", " + devicePixelRatio + " px a CSS px",
    read ? "" : "the canvas could not read the font: its column is its default face's",
  ].filter((line) => line !== "");
  const laidRows = document.querySelectorAll("tbody tr");
  const wider = [];
  rows.forEach((row, i) => {
    const tr = laidRows[i];
    tr.replaceChildren();
    if (Math.max(row.laid, row.drawn) > row.reckoned) {
      tr.className = "wider";
      wider.push(row.name);
    }
    for (const cell of [row.name, row.widest === " " ? "space" : row.widest, row.laid, row.drawn,
      row.reckoned]) {
      const td = document.createElement("td");
      td.textContent = String(cell);
      tr.append(td);
    }
  });
  document.querySelector("#verdict").textContent = wider.length === 0
    ? "Every class is within its reckoning."
    : "Wider than reckoned: " + wider.join(", ") + ".";
  document.querySelector("#copy").textContent = [
    ...device,
    "",
    "| Class | Widest | Laid | Drawn | Reckoned |",
    "|---|---|---|---|---|",
    ...rows.map((r) => "| " + r.name + " | " + (r.widest === " " ? "space" : r.widest) + " | " +
      r.laid + " | " + r.drawn + " | " + r.reckoned + " |"),
  ].join("\\n");
  globalThis.measured = rows;
  document.documentElement.dataset.done = "1";
}
run();
`;

const STYLE = `
:root {
  --paper: #ffffff;
  --ink: #1c1c1e;
  --faint: #6b6b70;
  --rule: #d8d8dc;
  --wider: #fde2e1;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --paper: #1c1c1e;
    --ink: #f2f2f7;
    --faint: #a1a1a8;
    --rule: #3a3a3e;
    --wider: #5c1f1d;
    color-scheme: dark;
  }
}
:root[data-theme="dark"] {
  --paper: #1c1c1e;
  --ink: #f2f2f7;
  --faint: #a1a1a8;
  --rule: #3a3a3e;
  --wider: #5c1f1d;
  color-scheme: dark;
}
body {
  margin: 0;
  padding-block: 16px;
  padding-left: max(16px, env(safe-area-inset-left, 0px));
  padding-right: max(16px, env(safe-area-inset-right, 0px));
  background: var(--paper);
  color: var(--ink);
  font: 16px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
h1 { font-size: 1.3rem; margin: 0 0 8px; }
p { color: var(--faint); margin: 0 0 12px; max-width: 40rem; }
.table { overflow-x: auto; }
table { border-collapse: collapse; }
table { font-size: 0.9rem; }
th, td { padding: 4px 6px; border-bottom: 1px solid var(--rule); text-align: left; }
td:nth-child(n + 3) { font-variant-numeric: tabular-nums; }
.verdict { color: var(--ink); font-weight: 600; margin-top: 12px; }
.skeleton { display: inline-block; width: 2.5em; height: 0.8em; border-radius: 3px; background: var(--rule); }
.skeleton.wide { width: 16em; }
tr.wider td { background: var(--wider); }
pre { white-space: pre-wrap; word-break: break-word; font-size: 0.8rem; color: var(--faint); }
.probe { position: absolute; left: 0; top: 0; visibility: hidden; white-space: pre; }
`;

/** A cell of a row the page lays before it has measured. */
const SKELETON = '<td><span class="skeleton"></span></td>';

/** A text as the page's markup holds it. */
const markup = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The page's text of JSON inside its script, where no `<` may end the element. */
const inline = (value: unknown): string => JSON.stringify(value).replace(/</g, "\\u003c");

/** The page, and the CSP that lets its one script and its one look run, by their digests. */
export function typePage(
  css: string = readFileSync(new URL("../drawing/cards/style.css", import.meta.url), "utf8"),
  classes: readonly TypeClass[] = TYPE_CLASSES,
): { readonly html: string; readonly policy: string } {
  const script = SCRIPT.replace("__FACES__", () => inline(faces(css)))
    .replace("__WEIGHTS__", () => inline(WEIGHTS))
    .replace("__SIZES__", () => inline(SIZES))
    .replace("__CLASSES__", () => inline(classes));
  const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Card type widths</title>
<style>${STYLE}</style>
<h1>The widths of a card's characters</h1>
<p>Each class's widest character at the weights and sizes of a card's lines, in this device's own faces, in the type's size: laid in the document as a card's lines are, and drawn by a canvas, against the width the drawing reckons it at. Send a screenshot of the page, or the text under the table.</p>
<div class="table"><table>
<thead><tr><th>Class</th><th>Widest</th><th>Laid</th><th>Drawn</th><th>Reckoned</th></tr></thead>
<tbody>
${classes.map((c) => `<tr><td>${markup(c.name)}</td>${SKELETON.repeat(4)}</tr>`).join("\n")}
</tbody>
</table></div>
<p id="verdict" class="verdict"><span class="skeleton wide"></span></p>
<pre id="copy"></pre>
<script>${script}</script>
</html>
`;
  const policy = `default-src 'none'; script-src '${hashSource(script)}'; style-src '${hashSource(STYLE)}'`;
  return { html, policy };
}

if (import.meta.main) {
  // The page goes to standard output, and the shell that runs the script names its file.
  process.stdout.write(typePage().html);
}

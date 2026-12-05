// The page that measures a card's characters on a device, but for the browsers: its faces, classes
// and weights are the drawing's own, and its CSP names its one script and its one look.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { TYPE_CLASSES, typeSizes } from "../drawing/cards/picture.ts";
import { hashSource } from "./bundle.ts";
import { faces, SIZES, typePage, WEIGHTS } from "./type-page.ts";

const between = (html: string, tag: string) =>
  html.slice(html.indexOf(`<${tag}>`) + tag.length + 2, html.indexOf(`</${tag}>`));

describe("the page of a card's characters", () => {
  test("takes the faces a card's document names", () => {
    expect(faces('html,\nbody {\n  margin: 0;\n  font-family: a, "B c";\n}')).toBe('a, "B c"');
    // Another rule's faces are not the document's.
    expect(() => faces(".x { font-family: a; }\nhtml, body { color: red; }")).toThrow(
      /names no faces/,
    );
    expect(typePage().html).toContain(JSON.stringify(faces(cardsLook())));
  });

  test("measures every class of the drawing at the weights of a card's lines", () => {
    const { html } = typePage();
    const script = between(html, "script");
    for (const c of TYPE_CLASSES) {
      expect(script).toContain(JSON.stringify(c.characters));
      expect(script).toContain(`"reckoned":${c.reckoned}`);
    }
    expect(script).toContain(`const WEIGHTS = ${JSON.stringify(WEIGHTS)};`);
    expect(WEIGHTS).toEqual([600, 700]);
    // At a large size and at each a card's lines are laid at.
    expect(script).toContain(`const SIZES = ${JSON.stringify([100, ...typeSizes()])};`);
    expect(SIZES).toEqual([100, ...typeSizes()]);
  });

  test("lays a skeleton row for each class until it has measured", () => {
    const { html } = typePage();
    const rows = between(html, "tbody")
      .split("\n")
      .filter((row) => row.startsWith("<tr>"));
    expect(rows.map((row) => /<td>([^<]*)<\/td>/.exec(row)?.[1])).toEqual(
      TYPE_CLASSES.map((c) => c.name),
    );
    for (const row of rows) expect(row.match(/class="skeleton"/g)).toHaveLength(4);
    expect(html).toContain('<p id="verdict" class="verdict"><span class="skeleton wide">');
  });

  test("lets its one script and its one look run by their digests, and nothing else", () => {
    const { html, policy } = typePage();
    expect(policy).toBe(
      `default-src 'none'; script-src '${hashSource(between(html, "script"))}'; style-src '${hashSource(between(html, "style"))}'`,
    );
    expect(html.match(/<script/g)).toHaveLength(1);
    expect(html).not.toMatch(/\ssrc=|@import|url\(/);
  });

  test("keeps a character of the data from ending its script", () => {
    const { html } = typePage(".a{} html, body { font-family: x; }", [
      { name: "a </script>", characters: "<$&", reckoned: 1 },
    ]);
    const script = between(html, "script");
    expect(script).not.toContain("</");
    expect(script).toContain('"\\u003c$&"');
    // Nor a class's name from ending a cell of its row.
    expect(between(html, "tbody")).toContain("<td>a &lt;/script&gt;</td>");
  });
});

function cardsLook(): string {
  return readFileSync(new URL("../drawing/cards/style.css", import.meta.url), "utf8");
}

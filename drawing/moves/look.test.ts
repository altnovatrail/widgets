// The look of moves held to WCAG's contrast in both themes: every text the panel writes on what it
// lies on, and the outline of a lamp that is out.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { contrast, themes } from "../boxes.fixture.ts";

const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");

test.each([
  ["--ink", "--stage"],
  ["--ink", "--surface"],
  ["--ink", "--glass"],
  ["--ink", "--same"],
  ["--soft", "--stage"],
  ["--soft", "--surface"],
  ["--soft", "--same"],
  ["--asked", "--stage"],
  ["--asked", "--surface"],
  ["--green", "--stage"],
  ["--green", "--surface"],
  ["--green", "--told"],
  ["--soft", "--told"],
  ["--alone", "--surface"],
  ["--ink", "--bank"],
  ["--hull-ink", "--hull"],
  ["--ink", "--water"],
  ["--ink", "--line"],
])("writes %s on %s with a contrast of 4.5 at least, in both themes", (ink, paper) => {
  for (const token of themes(css)) {
    expect(contrast(token(ink), token(paper))).toBeGreaterThanOrEqual(4.5);
  }
});

// The bar of the gap, the carriages of the other train and the road not driven are read with no
// words on them.
test.each([
  ["--gap-bar", "--surface"],
  ["--train-other", "--stage"],
  ["--gap-bar", "--stage"],
])("draws %s on %s with a contrast of 3 at least, in both themes", (shape, paper) => {
  for (const token of themes(css)) {
    expect(contrast(token(shape), token(paper))).toBeGreaterThanOrEqual(3);
  }
});

// A task's words call a lamp that is out grey: its glass is, and its outline alone tells it from
// the paper, or from the band under one just turned, where the grey is too near it.
test("draws a lamp that is out grey, its outline with a contrast of 3 at least, in both themes", () => {
  const rule = /\.lamp-out \{([^}]*)\}/.exec(css)?.[1] ?? "";
  const token = (property: string) =>
    new RegExp(`${property}: var\\((.+?)\\)`).exec(rule)?.[1] ?? "";
  expect(token("fill")).toBe("--thing-grey");
  for (const theme of themes(css)) {
    for (const paper of ["--stage", "--same"]) {
      expect(contrast(theme(token("stroke")), theme(paper))).toBeGreaterThanOrEqual(3);
    }
  }
});

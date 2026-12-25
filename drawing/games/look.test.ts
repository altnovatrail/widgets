// The look of games held to WCAG's contrast in both themes: every text the panel writes on what it
// lies on, and the points of who took what on the stage.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { contrast, themes } from "../boxes.fixture.ts";

const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");

test.each([
  ["--ink", "--stage"],
  ["--ink", "--surface"],
  ["--ink", "--end"],
  ["--soft", "--surface"],
  ["--child", "--surface"],
  ["--other", "--surface"],
  ["--green", "--surface"],
  ["--bad-face", "--bad"],
])("writes %s on %s with a contrast of 4.5 at least, in both themes", (ink, paper) => {
  for (const token of themes(css)) {
    expect(contrast(token(ink), token(paper))).toBeGreaterThanOrEqual(4.5);
  }
});

test.each([
  ["--child", "--stage"],
  ["--other", "--stage"],
  ["--soft", "--stage"],
  ["--bad", "--surface"],
  ["--green", "--stage"],
])("draws %s on %s with a contrast of 3 at least, in both themes", (ink, paper) => {
  for (const token of themes(css)) {
    expect(contrast(token(ink), token(paper))).toBeGreaterThanOrEqual(3);
  }
});

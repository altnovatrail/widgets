// The look of moves held to WCAG's contrast in both themes: every text the panel writes on what it
// lies on.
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
])("writes %s on %s with a contrast of 4.5 at least, in both themes", (ink, paper) => {
  for (const token of themes(css)) {
    expect(contrast(token(ink), token(paper))).toBeGreaterThanOrEqual(4.5);
  }
});

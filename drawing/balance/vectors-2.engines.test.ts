// A share of the plays of the scene vectors of balance, the one this file's place among the shares
// names: what a share plays and why the plays are split into files is in play.engines.ts.
import { expect, test } from "vitest";
import { playShare } from "./play.engines.ts";

const plays = playShare(import.meta.url);

test("the share plays at least one vector", () => {
  expect(plays).toBeGreaterThan(0);
});

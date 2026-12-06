// The kind balance as the shell takes it: its rules, its version, a camera, and its drawing by the
// function.
import { expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import { version } from "../../kinds/balance/schema.ts";
import { balanceWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera and its drawing", () => {
  const drawing = {} as never;
  const widget = balanceWidget(() => drawing);
  expect(widget).toMatchObject({ name: "balance", version, rules: balance, camera: true });
  expect(widget.handles).toBeUndefined();
  expect(widget.drawing({} as never)).toBe(drawing);
});

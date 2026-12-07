// The kind balance as the shell takes it: its rules, its version, a camera, its handles and its
// drawing by the function.
import { expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import { version } from "../../kinds/balance/schema.ts";
import { balanceHandles } from "./handles.ts";
import { balanceWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera, its handles and its drawing", () => {
  const drawing = {} as never;
  const widget = balanceWidget(() => drawing);
  expect(widget).toMatchObject({ name: "balance", version, rules: balance, camera: true });
  expect(widget.handles).toBe(balanceHandles);
  expect(widget.drawing({} as never)).toBe(drawing);
});

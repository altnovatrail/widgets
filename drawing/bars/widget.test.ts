// The kind bars as the shell takes it: its rules, its version, a camera, its handles and its
// drawing by the function.
import { expect, test } from "vitest";
import { bars } from "../../kinds/bars/index.ts";
import { version } from "../../kinds/bars/schema.ts";
import { barsHandles } from "./handles.ts";
import { barsWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera, its handles and its drawing", () => {
  const drawing = {} as never;
  const widget = barsWidget(() => drawing);
  expect(widget).toMatchObject({ name: "bars", version, rules: bars, camera: true });
  expect(widget.handles).toBe(barsHandles);
  expect(widget.drawing({} as never)).toBe(drawing);
});

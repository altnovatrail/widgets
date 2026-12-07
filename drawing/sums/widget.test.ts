// The kind sums as the shell takes it: its rules, its version, a camera, its handles and its
// drawing by the function.
import { expect, test } from "vitest";
import { sums } from "../../kinds/sums/index.ts";
import { version } from "../../kinds/sums/schema.ts";
import { sumsHandles } from "./handles.ts";
import { sumsWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera, its handles and its drawing", () => {
  const drawing = {} as never;
  const widget = sumsWidget(() => drawing);
  expect(widget).toMatchObject({ name: "sums", version, rules: sums, camera: true });
  expect(widget.handles).toBe(sumsHandles);
  expect(widget.drawing({} as never)).toBe(drawing);
});

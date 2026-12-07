// The kind dots as the shell takes it: its rules, its version, a camera, its handles beside the
// shell's and its drawing by the function.
import { expect, test } from "vitest";
import { dots } from "../../kinds/dots/index.ts";
import { version } from "../../kinds/dots/schema.ts";
import { dotsHandles } from "./handles.ts";
import { dotsWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera, its handles and its drawing", () => {
  const drawing = {} as never;
  const widget = dotsWidget(() => drawing);
  expect(widget).toMatchObject({ name: "dots", version, rules: dots, camera: true });
  expect(widget.handles).toBe(dotsHandles);
  expect(widget.drawing({} as never)).toBe(drawing);
});

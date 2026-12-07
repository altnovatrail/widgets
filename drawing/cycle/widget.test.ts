// The kind cycle as the shell takes it: its rules, its version, a camera, no handles of its own yet
// and its drawing by the function.
import { expect, test } from "vitest";
import { cycle } from "../../kinds/cycle/index.ts";
import { version } from "../../kinds/cycle/schema.ts";
import { cycleWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera and its drawing", () => {
  const drawing = {} as never;
  const widget = cycleWidget(() => drawing);
  expect(widget).toMatchObject({ name: "cycle", version, rules: cycle, camera: true });
  expect(widget.handles).toBeUndefined();
  expect(widget.drawing({} as never)).toBe(drawing);
});

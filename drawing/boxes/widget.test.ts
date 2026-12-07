// The kind boxes as the shell takes it: its rules, its version, a camera and its drawing by the
// function, with the shell's handles alone.
import { expect, test } from "vitest";
import { boxes } from "../../kinds/boxes/index.ts";
import { version } from "../../kinds/boxes/schema.ts";
import { boxesWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera and its drawing", () => {
  const drawing = {} as never;
  const widget = boxesWidget(() => drawing);
  expect(widget).toMatchObject({ name: "boxes", version, rules: boxes, camera: true });
  expect(widget.handles).toBeUndefined();
  expect(widget.drawing({} as never)).toBe(drawing);
});

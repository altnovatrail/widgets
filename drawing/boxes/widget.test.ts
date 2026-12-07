// The kind boxes as the shell takes it: its rules, its version, a camera, its drawing by the
// function and its handles beside the shell's.
import { expect, test } from "vitest";
import { boxes } from "../../kinds/boxes/index.ts";
import { version } from "../../kinds/boxes/schema.ts";
import { boxesHandles } from "./handles.ts";
import { boxesWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera, its drawing and its handles", () => {
  const drawing = {} as never;
  const widget = boxesWidget(() => drawing);
  expect(widget).toMatchObject({ name: "boxes", version, rules: boxes, camera: true });
  expect(widget.handles).toBe(boxesHandles);
  expect(widget.drawing({} as never)).toBe(drawing);
});

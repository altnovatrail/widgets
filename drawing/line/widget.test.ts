// The kind line as the shell takes it: its rules, its version, a camera, and its handles beside
// the shell's, as its file of handles lists them.
import { expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import { registry } from "../../kinds/line/registry.ts";
import { lineHandles } from "./handles.ts";
import { lineWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera, its handles and its drawing by the function", () => {
  const drawing = {} as never;
  const widget = lineWidget(() => drawing);
  expect(widget).toMatchObject({ name: "line", version: registry.version, rules: line });
  expect(widget.camera).toBe(true);
  expect(widget.handles).toBe(lineHandles);
  expect(widget.drawing({} as never)).toBe(drawing);
});

// The kind line as the shell takes it: its rules, its version, a camera, and the shell's handles
// alone, as its file of handles lists them.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import { registry } from "../../kinds/line/registry.ts";
import { lineWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera, and its drawing by the function", () => {
  const drawing = {} as never;
  const widget = lineWidget(() => drawing);
  expect(widget).toMatchObject({ name: "line", version: registry.version, rules: line });
  expect(widget.camera).toBe(true);
  expect(widget.handles).toBeUndefined();
  expect(widget.drawing({} as never)).toBe(drawing);
  // Its file of handles is the shell's as it is, camera among them, until the kind's own come.
  const file = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
  expect(file("../../kinds/line/line.handles.json")).toBe(file("../../shell/handles.json"));
});

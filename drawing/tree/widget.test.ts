// The kind tree as the shell takes it: its rules, its version, a camera, the shell's handles alone
// and its drawing by the function.
import { expect, test } from "vitest";
import { tree } from "../../kinds/tree/index.ts";
import { version } from "../../kinds/tree/schema.ts";
import { treeWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera and its drawing", () => {
  const drawing = {} as never;
  const widget = treeWidget(() => drawing);
  expect(widget).toMatchObject({ name: "tree", version, rules: tree, camera: true });
  expect(widget.handles).toBeUndefined();
  expect(widget.drawing({} as never)).toBe(drawing);
});

// The kind expr as the shell takes it: its rules, its version, a camera, its handles and its
// drawing by the function.
import { expect, test } from "vitest";
import { expr } from "../../kinds/expr/index.ts";
import { version } from "../../kinds/expr/schema.ts";
import { exprHandles } from "./handles.ts";
import { exprWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera, its handles and its drawing", () => {
  const drawing = {} as never;
  const widget = exprWidget(() => drawing);
  expect(widget).toMatchObject({ name: "expr", version, rules: expr, camera: true });
  expect(widget.handles).toBe(exprHandles);
  expect(widget.drawing({} as never)).toBe(drawing);
});

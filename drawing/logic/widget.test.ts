// The kind logic as the shell takes it: its rules, its version, a camera, its handles and its
// drawing by the function.
import { expect, test } from "vitest";
import { logic } from "../../kinds/logic/index.ts";
import { version } from "../../kinds/logic/schema.ts";
import { logicHandles } from "./handles.ts";
import { logicWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera, its handles and its drawing", () => {
  const drawing = {} as never;
  const widget = logicWidget(() => drawing);
  expect(widget).toMatchObject({ name: "logic", version, rules: logic, camera: true });
  expect(widget.handles).toBe(logicHandles);
  expect(widget.drawing({} as never)).toBe(drawing);
});

// The kind solids as the shell takes it: its rules, its version, a camera, its handles and its
// drawing by the function.
import { expect, test } from "vitest";
import { solids } from "../../kinds/solids/index.ts";
import { version } from "../../kinds/solids/schema.ts";
import { solidsHandles } from "./handles.ts";
import { solidsWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera, its handles and its drawing", () => {
  const drawing = {} as never;
  const widget = solidsWidget(() => drawing);
  expect(widget).toMatchObject({ name: "solids", version, rules: solids, camera: true });
  expect(widget.handles).toBe(solidsHandles);
  expect(widget.drawing({} as never)).toBe(drawing);
});

// The kind moves as the shell takes it: its rules, its version, a camera, its drawing by the
// function, its handles beside the shell's and the trail its log is written from.
import { expect, test } from "vitest";
import { moves } from "../../kinds/moves/index.ts";
import { version } from "../../kinds/moves/schema.ts";
import { movesHandles } from "./handles.ts";
import { movesWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera, the trail, its drawing and handles", () => {
  const drawing = {} as never;
  const widget = movesWidget(() => drawing);
  expect(widget).toMatchObject({ name: "moves", version, rules: moves, camera: true, trail: true });
  expect(widget.handles).toBe(movesHandles);
  expect(widget.drawing({} as never)).toBe(drawing);
});

// The kind games as the shell takes it: its rules, its version, a camera, its drawing by the
// function, its handles beside the shell's and the trail its log is written from.
import { expect, test } from "vitest";
import { games } from "../../kinds/games/index.ts";
import { version } from "../../kinds/games/schema.ts";
import { gamesHandles } from "./handles.ts";
import { gamesWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera, the trail, its drawing and handles", () => {
  const drawing = {} as never;
  const widget = gamesWidget(() => drawing);
  expect(widget).toMatchObject({ name: "games", version, rules: games, camera: true, trail: true });
  expect(widget.handles).toBe(gamesHandles);
  expect(widget.drawing({} as never)).toBe(drawing);
});

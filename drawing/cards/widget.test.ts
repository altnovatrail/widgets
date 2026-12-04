// The kind cards as the shell takes it: its rules, its version, a camera, and its drawing by the
// function.
import { expect, test } from "vitest";
import { cards } from "../../kinds/cards/index.ts";
import { version } from "../../kinds/cards/schema.ts";
import { cardsWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera and its drawing by the function", () => {
  const drawing = {} as never;
  const widget = cardsWidget(() => drawing);
  expect(widget).toMatchObject({ name: "cards", version, rules: cards, camera: true });
  expect(widget.drawing({} as never)).toBe(drawing);
});

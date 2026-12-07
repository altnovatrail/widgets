// The kind cipher as the shell takes it: its rules, its version, a camera, the shell's handles alone
// and its drawing by the function.
import { expect, test } from "vitest";
import { cipher } from "../../kinds/cipher/index.ts";
import { version } from "../../kinds/cipher/schema.ts";
import { cipherWidget } from "./widget.ts";

test("gives the shell the kind's rules and version, a camera and its drawing", () => {
  const drawing = {} as never;
  const widget = cipherWidget(() => drawing);
  expect(widget).toMatchObject({ name: "cipher", version, rules: cipher, camera: true });
  expect(widget.handles).toBeUndefined();
  expect(widget.drawing({} as never)).toBe(drawing);
});

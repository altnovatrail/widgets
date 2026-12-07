// The parts of a scene of cipher, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: the key and its lines; the note, its codes and each
// sign of a code; the slot under each code; the word, its letters and the slot under each; Pip's
// box and its things. They follow the scene alone, never the layout, so a part keeps its ID on an
// iPad and on a phone.
import { codePart, letterPart, linePart, thingPart } from "./goals.js";
import type { Scene } from "./scene.js";

export type Part =
  | { readonly id: string; readonly of: "key" | "note" | "word" | "box" }
  | { readonly id: string; readonly of: "line"; readonly line: number }
  | { readonly id: string; readonly of: "code"; readonly code: number }
  | { readonly id: string; readonly of: "sign"; readonly code: number; readonly sign: number }
  | { readonly id: string; readonly of: "read"; readonly code: number }
  | { readonly id: string; readonly of: "letter"; readonly letter: number }
  | { readonly id: string; readonly of: "write"; readonly letter: number }
  | { readonly id: string; readonly of: "thing"; readonly thing: string };

/** The key's part, the note's, the word's and Pip's box's. */
export const KEY = "key";
export const NOTE = "note";
export const WORD = "word";
export const BOX = "box";

/** The slot under a code, from 1. */
export const readPart = (index: number): string => `read-${index + 1}`;

/** The slot under a letter, from 1. */
export const writePart = (index: number): string => `write-${index + 1}`;

/**
 * Every part of the scene, in its order: the key and its lines; the note, each code followed by
 * its signs, then the slots under the codes where the scene lays them; the word, its letters, then
 * the slots under them; Pip's box and its things in the order it shows them. Each counts from 1.
 */
export function parts(scene: Pick<Scene, "key" | "note" | "word" | "read" | "write" | "box">) {
  const all: Part[] = [{ id: KEY, of: "key" }];
  scene.key.forEach((_, line) => {
    all.push({ id: linePart(line), of: "line", line: line + 1 });
  });
  if (scene.note !== null) {
    all.push({ id: NOTE, of: "note" });
    scene.note.forEach((signs, code) => {
      all.push({ id: codePart(code), of: "code", code: code + 1 });
      signs.forEach((_, sign) => {
        const id = `${codePart(code)}-${sign + 1}`;
        all.push({ id, of: "sign", code: code + 1, sign: sign + 1 });
      });
    });
    if (scene.read) {
      scene.note.forEach((_, code) => {
        all.push({ id: readPart(code), of: "read", code: code + 1 });
      });
    }
  }
  if (scene.word !== null) {
    all.push({ id: WORD, of: "word" });
    scene.word.forEach((_, letter) => {
      all.push({ id: letterPart(letter), of: "letter", letter: letter + 1 });
    });
    if (scene.write) {
      scene.word.forEach((_, letter) => {
        all.push({ id: writePart(letter), of: "write", letter: letter + 1 });
      });
    }
  }
  if (scene.box !== null) {
    all.push({ id: BOX, of: "box" });
    for (const { id } of scene.box) all.push({ id: thingPart(id), of: "thing", thing: id });
  }
  return all;
}

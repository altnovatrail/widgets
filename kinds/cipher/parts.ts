// The parts of a scene of cipher, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: the key and its lines; the note, its codes and each
// sign of a code; the slot under each code; the word, its letters and the slot under each; the row of
// options and its things. They follow the scene alone, never the layout, so a part keeps its ID on an
// iPad and on a phone.
//
// A lesson's step may hide the row of options, "box", with its things, or a thing by its own name, so that
// the things come on one scene from a later step with every other part where it stood: a hidden
// thing keeps its room, and the box goes whole, its own part with it, where every thing is hidden.
// No other part hides.
import { hiddenSection } from "../hidden.js";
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

/** The key's part, the note's, the word's and that of the row of options. */
export const KEY = "key";
export const NOTE = "note";
export const WORD = "word";
export const BOX = "box";

/** The slot under a code, from 1. */
export const readPart = (index: number): string => `read-${index + 1}`;

/** The slot under a letter, from 1. */
export const writePart = (index: number): string => `write-${index + 1}`;

/** What a lesson's step hides of the row of options: the box whole, or which of its things by their parts. */
export const boxHidden = (scene: Pick<Scene, "box">, hidden: readonly string[]) =>
  hiddenSection(
    BOX,
    (scene.box ?? []).map((thing) => thingPart(thing.id)),
    hidden,
  );

/**
 * Every part of the scene, in its order: the key and its lines; the note, each code followed by
 * its signs, then the slots under the codes where the scene lays them; the word, its letters, then
 * the slots under them; the row of options and its things in the order it shows them. Each counts from 1.
 * The row of options or a thing the step's hidden parts name is left out, the box where every thing is
 * hidden too; any other name hides nothing.
 */
export function parts(
  scene: Pick<Scene, "key" | "note" | "word" | "read" | "write" | "box">,
  hidden: readonly string[] = [],
) {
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
  const off = boxHidden(scene, hidden);
  if (scene.box !== null && !off.whole) {
    all.push({ id: BOX, of: "box" });
    for (const { id } of scene.box) {
      if (!off.members.has(thingPart(id))) all.push({ id: thingPart(id), of: "thing", thing: id });
    }
  }
  return all;
}

/**
 * The row of options where its things are words, that a task's own buttons say already, by their parts; strips of
 * signs are pictures, which only the panel shows.
 */
export const offered = (scene: Pick<Scene, "box">): readonly string[] =>
  scene.box?.every((thing) => "text" in thing) === true ? [BOX] : [];

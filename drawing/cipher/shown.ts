// What a state of cipher lays on its panel, worked out with no DOM over its layout: under each code
// of the note the value of the line its slot holds; under each letter of the word the code of the
// line its slot holds, in the slot's signs; a fork's supposition, each letter's code faded in the
// row under the note in place of what a slot holds there, and the ring round the first code it does
// not fit, or round the whole note; a solver's answer, each line it lays under a code or a letter
// in the green over what the state lays there; the ring round the thing among the options chosen; every
// part with its label and what it shows; and what a tap acts on.

import { codePart } from "../../kinds/cipher/goals.js";
import { chosenOf, filledOf, type State } from "../../kinds/cipher/kind.js";
import { NOTE, parts } from "../../kinds/cipher/parts.js";
import type { Scene, Thing } from "../../kinds/cipher/scene.js";
import { type Supposition, supposition } from "../../kinds/cipher/suppose.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import { type Aimed, chosenRing, type StagePart } from "../panel.js";
import { codeIn, type LaidCode, type LaidThing, type Layout, middleOf } from "./layout.js";
import { boxLabel, codedName, codeName, type Language, said, thingLabel } from "./text.js";

/** How far the ring a supposition lays round a code lies out from it. */
const RING_OUT = 3;

/** The corner of a strip's cell, which the ring round one chosen follows. */
const STRIP_CORNER = 4;

/** The line a supposition lays under each code, by the code's part: the line's index in the key. */
export function supposedLines(laid: Supposition | null): ReadonlyMap<string, number> {
  if (laid === null) return new Map();
  return new Map(laid.laid.map(({ at, line }) => [at, Number(line.slice("key-".length)) - 1]));
}

/**
 * What a state lays over the layout: each slot's line — its value under a code, its code under a
 * letter —; a supposition's codes faded under the note's, in place of a slot's value there, and its
 * ring; a solver's answer over both, each line it lays under a code its value in the green, under a
 * letter its code faded; and the ring round the thing chosen. The supposition is the state's, worked
 * out by the caller where it keeps one; the lines shown are the tutor's answer's, by the parts of
 * the codes and letters.
 */
export function shownFigures(
  l: Layout,
  scene: Scene,
  state: State,
  laid: Supposition | null = supposition(scene, state),
  shown: ReadonlyMap<string, number> = new Map(),
): { figures: Drawn[]; stamps: Stamp[] } {
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  const supposed = supposedLines(laid);
  const read = filledOf(scene, state, "read");
  for (const [index, code] of l.codes.entries()) {
    const guess = supposed.get(code.id);
    const line = read.get(index);
    const told = shown.get(code.id);
    if (told !== undefined) {
      const at = middleOf(code.slot.box);
      figures.push(words("value shown", at.x, at.y, l.type, lineOf(scene, told).value));
    } else if (guess !== undefined) {
      const faded = (scene.key[guess] as { code: readonly string[] }).code;
      stamps.push(...codeIn(faded, scene, code.slot.box, l.noteSign, "thing faded"));
    } else if (line !== undefined) {
      const at = middleOf(code.slot.box);
      figures.push(
        words("value filled", at.x, at.y, l.type, (scene.key[line] as { value: string }).value),
      );
    }
  }
  const written = filledOf(scene, state, "written");
  for (const [index, letter] of l.letters.entries()) {
    const told = shown.get(letter.id);
    const line = told ?? written.get(index);
    if (line === undefined) continue;
    const look = told === undefined ? "thing" : "thing shown";
    stamps.push(...codeIn(lineOf(scene, line).code, scene, letter.slot.box, l.wordSign, look));
  }
  const ringed = ringedBox(l, laid);
  if (ringed !== null) {
    figures.push(
      rect(
        "supposed-ring",
        ringed.x - RING_OUT,
        ringed.y - RING_OUT,
        ringed.width + 2 * RING_OUT,
        ringed.height + 2 * RING_OUT,
        4 + RING_OUT,
      ),
    );
  }
  const chosen = chosenOf(scene, state);
  const thing = l.things.find((t) => t.thing === chosen);
  if (thing !== undefined) {
    const radius = thing.form === "word" ? thing.box.height / 2 : STRIP_CORNER;
    figures.push(chosenRing(thing.box, radius));
  }
  return { figures, stamps };
}

/** A line of the key by its index. */
const lineOf = (scene: Scene, index: number) =>
  scene.key[index] as { readonly value: string; readonly code: readonly string[] };

/** The box a supposition rings: the first code its word does not fit, the note, or none. */
function ringedBox(l: Layout, laid: Supposition | null): Box | null {
  if (laid === null || laid.ring === null) return null;
  if (laid.ring === NOTE) return l.note;
  return l.codes.find((code) => code.id === laid.ring)?.box ?? null;
}

/**
 * What a line laid under a part says: under a code of the note its value, under a letter of the
 * word its code by name.
 */
export const underName =
  (scene: Scene, lang: Language) =>
  (at: string, index: number): string => {
    const line = lineOf(scene, index);
    return at.startsWith(NOTE) ? line.value : codeName(line.code, scene.signs, lang);
  };

/** A strip's codes by name, a code's signs apart by commas, two codes by a semicolon. */
const stripName = (scene: Scene, strip: readonly (readonly string[])[], lang: Language): string =>
  strip.map((code) => codeName(code, scene.signs, lang)).join("; ");

/**
 * What a thing among the options is called: its word, or its strip by the letter the panel writes
 * before it, else by its place, and its codes.
 */
function thingName(scene: Scene, thing: Thing, letter: string | null, lang: Language): string {
  if ("text" in thing) return thing.text;
  const strips = (scene.box ?? []).filter((other) => "strip" in other);
  const called = letter ?? strips.indexOf(thing) + 1;
  return said(lang).strip(called, stripName(scene, thing.strip, lang));
}

/**
 * Every part the panel reports at a state, in the kind's order: the key and its lines; the note,
 * each code and its signs, the slots under them; the word, its letters and the slots under them;
 * The row of options and its things, but those the lesson's step hides. A slot shows its line's value or
 * code, or that it is empty; a code what a supposition lays under it, and whether it is rung; a
 * thing whether it is chosen.
 */
export function partsOf(
  l: Layout,
  scene: Scene,
  state: State,
  lang: Language,
  laid: Supposition | null = supposition(scene, state),
): StagePart[] {
  const w = said(lang);
  const read = filledOf(scene, state, "read");
  const written = filledOf(scene, state, "written");
  const supposed = supposedLines(laid);
  const chosen = chosenOf(scene, state);
  const codes = new Map<string, LaidCode>(l.codes.map((code) => [code.id, code]));
  const signs = new Map(l.codes.flatMap((code) => code.signs.map((sign) => [sign.id, sign.box])));
  const things = new Map(l.things.map((thing) => [thing.id, thing]));
  const lineOf = (index: number) => scene.key[index] as { value: string; code: readonly string[] };
  const note = scene.note ?? [];
  const word = scene.word ?? [];
  return parts(scene, l.hidden).map((part): StagePart => {
    switch (part.of) {
      case "key":
        return { id: part.id, label: w.key, look: "", box: l.key };
      case "line": {
        const line = lineOf(part.line - 1);
        const label = w.line(part.line, codeName(line.code, scene.signs, lang), line.value);
        return { id: part.id, label, look: "", box: (l.lines[part.line - 1] as { box: Box }).box };
      }
      case "note":
        return {
          id: part.id,
          label: w.note,
          look: laid?.ring === NOTE ? w.ringed : "",
          box: l.note as Box,
        };
      case "code": {
        const guess = supposed.get(part.id);
        const looks =
          guess === undefined ? [] : [w.supposed(codeName(lineOf(guess).code, scene.signs, lang))];
        if (laid?.ring === part.id) looks.push(w.ringed);
        const code = note[part.code - 1] as readonly string[];
        return {
          id: part.id,
          label: w.code(part.code, codeName(code, scene.signs, lang)),
          look: looks.join(", "),
          box: (codes.get(part.id) as LaidCode).box,
        };
      }
      case "sign": {
        const id = (note[part.code - 1] as readonly string[])[part.sign - 1] as string;
        return {
          id: part.id,
          label: w.sign(part.code, part.sign, codedName(id, scene.signs, lang)),
          look: "",
          box: signs.get(part.id) as Box,
        };
      }
      case "read": {
        const line = read.get(part.code - 1);
        // A supposition's code lies over the slot's value, as the panel draws it.
        const guess = supposed.get(codePart(part.code - 1));
        let look = line === undefined ? w.empty : lineOf(line).value;
        if (guess !== undefined) look = w.supposed(codeName(lineOf(guess).code, scene.signs, lang));
        return {
          id: part.id,
          label: w.read(part.code),
          look,
          box: (l.codes[part.code - 1] as LaidCode).slot.box,
        };
      }
      case "word":
        return { id: part.id, label: w.word(word.join("")), look: "", box: l.word as Box };
      case "letter":
        return {
          id: part.id,
          label: w.letter(part.letter, word[part.letter - 1] as string),
          look: "",
          box: (l.letters[part.letter - 1] as { box: Box }).box,
        };
      case "write": {
        const line = written.get(part.letter - 1);
        return {
          id: part.id,
          label: w.write(part.letter),
          look: line === undefined ? w.empty : codeName(lineOf(line).code, scene.signs, lang),
          box: (l.letters[part.letter - 1] as { slot: { box: Box } }).slot.box,
        };
      }
      case "box":
        return { id: part.id, label: boxLabel(lang), look: "", box: l.box as Box };
      default: {
        const thing = (scene.box ?? []).find((t) => t.id === part.thing) as Thing;
        const at = things.get(part.id) as LaidThing;
        return {
          id: part.id,
          label: thingLabel(thingName(scene, thing, at.letter, lang), lang),
          look: chosen === part.thing ? w.chosen : "",
          box: at.box,
        };
      }
    }
  });
}

/**
 * What a tap acts on, top down: where the scene lays a slot, each line of the key, which fills the
 * slot chosen; each slot laid under the note, then under the word; each thing among the options, which a
 * tap chooses.
 */
export function targetsOf(l: Layout, scene: Scene): Aimed[] {
  const reads = scene.read ? l.codes.map((code) => code.slot) : [];
  const writes = scene.write ? l.letters.map((letter) => letter.slot) : [];
  const slots = [...reads, ...writes];
  return [
    ...(slots.length === 0 ? [] : l.lines.map(({ id, box }) => ({ id, box }))),
    ...slots.map(({ id, box }) => ({ id, box })),
    ...l.things.map(({ id, box }) => ({ id, box })),
  ];
}

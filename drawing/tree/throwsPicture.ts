// The picture of a table of equal cases, with no DOM: the first throw down its left side and the
// second along its top, a cell for each pair, which writes the two numbers' sum or product where the
// scene has it, or shows its two things small; of two things drawn at once the slanting line and the
// half over it stand dashed and empty. A cell marked is tinted, the throws played are dots in their
// cells, and the line under the table says how many cells are marked of all, with the share in
// lowest terms where the scene gives it.

import type { WithCases } from "../../kinds/tree/cases.js";
import { type CasesClaim, initialOf } from "../../kinds/tree/casesForms.js";
import {
  type Cell,
  cellId,
  lowest,
  numberIn,
  type ThrowsScene,
  throwsClaimed,
} from "../../kinds/tree/throws.js";
import { type Device, device, reckon } from "../cards/picture.js";
import type { Fitted } from "../cells/alonePicture.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { circle } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { saidOf } from "./boardText.js";
import {
  boxFigure,
  type CasesPicture,
  type CaseTap,
  faceIn,
  type Now,
  ROOM,
  underAt,
  workingAt,
} from "./casesPicture.js";
import { casesWords, partOf } from "./casesText.js";
import { type Language, treeThingName } from "./text.js";
import { treeThingFigures } from "./things.js";

/** The room of the heads at the left and over the table, a cell at most, and the types. */
interface Table {
  readonly side: number;
  /** The heads' room at the left where they are names. */
  readonly names: number;
  readonly over: number;
  readonly cell: number;
  /** A cell at most in a table of up to three each way. */
  readonly large: number;
  readonly size: number;
  readonly small: number;
}

const TABLES: Readonly<Record<Device, Table>> = {
  phone: { side: 24, names: 58, over: 24, cell: 40, large: 60, size: 15, small: 12 },
  ipad: { side: 44, names: 104, over: 40, cell: 56, large: 96, size: 22, small: 18 },
};

/** How many letters a name keeps where its column is too narrow for it whole. */
const SHORT = 3;

/** A share written in lowest terms after the count, "6 of 36 = 1/6"; the whole count where it is 0. */
export function shareLine(
  [part, whole]: readonly [number, number],
  lang: Language,
  fraction: boolean,
): string {
  const counted = partOf(part, whole, lang);
  return fraction && part > 0 ? `${counted} = ${lowest([part, whole]).join("/")}` : counted;
}

/** The working of the whole count: 6 × 6 = 36, or of two drawn at once 6 × 5 ÷ 2 = 15. */
const allLine = ({ sides, drawn, cells }: ThrowsScene): string => {
  const n = sides.length;
  return drawn ? `${n} × ${n - 1} ÷ 2 = ${cells.length}` : `${n} × ${n} = ${cells.length}`;
};

export function throwsPicture(
  { things, cases: scene }: WithCases & { readonly cases: ThrowsScene },
  width: number,
): CasesPicture {
  const on = device(width);
  const t = TABLES[on];
  const { edge } = ROOM[on];
  const n = scene.sides.length;
  const named = scene.sides.some((side) => {
    const thing = things.get(side);
    return thing !== undefined && "name" in thing && !("picture" in thing);
  });
  const side = named ? t.names : t.side;
  const cell = Math.min(n <= 3 ? t.large : t.cell, (width - 2 * edge - side) / n);
  const left = (width - side - n * cell) / 2 + side;
  const top = edge + t.over;
  const boxAt = (row: number, column: number): Box => ({
    x: left + (column - 1) * cell,
    y: top + (row - 1) * cell,
    width: cell,
    height: cell,
  });
  const under = underAt(top + n * cell, width, on, false);
  const boxes = new Map(scene.cells.map((c) => [c.id, boxAt(c.row, c.column)] as const));
  const places = Array.from({ length: n }, (_, i) => i + 1);
  const empty = places.flatMap((row) =>
    places.filter((column) => !boxes.has(cellId(row, column))).map((column) => boxAt(row, column)),
  );

  /** A thing's name, whole or its first letters where its room is too narrow. */
  const nameIn = (name: string, box: Box, size: number): string =>
    reckon(name) * size <= box.width * 1.15 ? name : [...name].slice(0, SHORT).join("");

  const headBoxes = scene.sides.flatMap((id, i): { id: string; box: Box }[] => [
    { id, box: { x: left - side, y: top + i * cell, width: side - 4, height: cell } },
    { id, box: { x: left + i * cell + 1, y: edge, width: cell - 2, height: t.over - 2 } },
  ]);
  /** A thing in a square in the middle of a box. */
  const stamp = (id: string, box: Box, most: number): Stamp[] => {
    const thing = things.get(id);
    if (thing === undefined || named) return [];
    const wide = Math.min(box.width, box.height, most);
    const x = box.x + (box.width - wide) / 2;
    const y = box.y + (box.height - wide) / 2;
    const at = { x, y, width: wide, height: wide };
    return [{ look: "thing", box: at, figures: treeThingFigures(thing) }];
  };
  const halves = (b: Box): readonly [Box, Box] => {
    const half = { ...b, x: b.x + b.width * 0.1, width: b.width * 0.4 };
    return [half, { ...half, x: b.x + b.width / 2 }];
  };
  const stamps = scene.numbers
    ? []
    : [
        ...headBoxes.flatMap(({ id, box }) => stamp(id, box, t.over)),
        ...scene.cells.flatMap((c) =>
          halves(boxes.get(c.id) as Box).flatMap((half, i) => stamp(c.two[i] as string, half, 30)),
        ),
      ];
  const heads = headBoxes.flatMap(({ id, box }): Fitted[] => {
    if (scene.numbers) return [faceIn("case-head", box, t.size, id)];
    const thing = things.get(id);
    if (!named || thing === undefined) return [];
    return [faceIn("case-head", box, t.small, nameIn(treeThingName(thing, "en"), box, t.small))];
  });

  /** What a cell writes: a sum or a product, or the first letters of two names. */
  const written = (c: Cell): Fitted[] => {
    const box = boxes.get(c.id) as Box;
    if (scene.writes !== null) {
      return [faceIn("case-number", box, t.size, String(numberIn(c, scene.writes)))];
    }
    if (!named) return [];
    return halves(box).map((half, i) =>
      faceIn("case-number", half, t.small, initialOf(things.get(c.two[i] as string)) ?? ""),
    );
  };

  /** The throws played in a cell, a dot each, along its foot. */
  const dots = (c: Cell): Fitted[] => {
    const times = scene.played.get(c.id) ?? 0;
    const box = boxes.get(c.id) as Box;
    const r = cell * 0.08;
    return Array.from({ length: times }, (_, i) =>
      circle(
        "case-dot",
        box.x + box.width / 2 + (i - (times - 1) / 2) * r * 2.8,
        box.y + box.height - r * 1.8,
        r,
      ),
    );
  };

  const ask = scene.goal?.cases;
  const marked = ({ held, supposed, answered }: Now): ReadonlySet<string> => {
    if (answered) return new Set(ask === "cases" ? [] : scene.right);
    if (supposed === null) return new Set(held.lucky ?? []);
    if (supposed === "others") {
      return new Set(scene.cells.map(({ id }) => id).filter((id) => !scene.right.includes(id)));
    }
    return new Set(supposed === "either" ? [] : scene.right);
  };

  const lineAt = (now: Now): string | null => {
    const claimed = (claim: CasesClaim) =>
      shareLine(throwsClaimed(scene, claim), now.lang, ask !== "lucky");
    if (now.answered) return ask === "cases" ? allLine(scene) : claimed("cases");
    if (now.supposed !== null) return claimed(now.supposed);
    if (!scene.plays.has("lucky") && !scene.plays.has("sum")) return null;
    const count = (now.held.lucky ?? []).length;
    return shareLine([count, scene.cells.length], now.lang, scene.fraction);
  };

  const labelOf = (c: Cell, lang: Language): string => {
    const names = c.two.map((id) => {
      const thing = things.get(id);
      return thing === undefined ? id : treeThingName(thing, lang);
    });
    return names.join(` ${casesWords(lang).and} `);
  };

  return {
    height: under.height,
    stamps,

    figures(now: Now): readonly Fitted[] {
      const on_ = marked(now);
      const look = now.answered ? " shown" : " lucky";
      return [
        ...heads,
        ...empty.map((box) => boxFigure("case-out", box, 0)),
        ...scene.cells.flatMap((c) => [
          boxFigure(`case-card${on_.has(c.id) ? look : ""}`, boxes.get(c.id) as Box, 0),
          ...written(c),
          ...dots(c),
        ]),
        ...workingAt(under.line, lineAt(now), on, now.answered),
      ];
    },

    parts(now: Now): readonly StagePart[] {
      const w = casesWords(now.lang);
      const on_ = marked(now);
      const line = lineAt(now);
      return scene.cells.map((c, i): StagePart => {
        const times = scene.played.get(c.id) ?? 0;
        return {
          id: c.id,
          label: labelOf(c, now.lang),
          look: saidOf(
            scene.writes !== null && `${w[scene.writes]} ${numberIn(c, scene.writes)}`,
            on_.has(c.id) && (now.answered ? `${w.answer}: ${w.lucky}` : w.lucky),
            times > 0 && `${w.played} ${times}`,
            i === 0 && line !== null && line,
          ),
          box: boxes.get(c.id) as Box,
        };
      });
    },

    taps: (): readonly CaseTap[] =>
      (scene.plays.has("lucky") ? scene.cells : []).map(({ id }) => ({
        id,
        box: boxes.get(id) as Box,
        move: { lucky: id },
      })),
  };
}

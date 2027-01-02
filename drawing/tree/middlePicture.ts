// The picture of cases by their middle one, with no DOM. Digits: a row for each middle digit, its
// tile between the two ends; opened, each end holds the digits it may be, and the multiplication
// they make stands at the row's right. Towns: a small map at the left, and at its right a row for
// each town, whose own halves of the roads the map marks once its case is open. Where the learner
// writes how many choices an end has, the case that waits stands framed with "?", and the numbers
// lie in a row at the foot; the number written is multiplied as it stands, right or wrong. Under the
// rows stand the products added, with no total, which is the learner's to find.

import type { WithCases } from "../../kinds/tree/cases.js";
import { type CasesClaim, initialOf } from "../../kinds/tree/casesForms.js";
import {
  type Case,
  casePart,
  countPart,
  type Ends,
  type MiddleScene,
  middleClaimed,
  mostEnds,
  namesOf,
  waiting,
  waysOfEnds,
} from "../../kinds/tree/middle.js";
import type { Thing } from "../../kinds/tree/scene.js";
import { type Device, device } from "../cards/picture.js";
import type { Fitted } from "../cells/alonePicture.js";
import type { Box } from "../frame.js";
import { circle, path } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { saidOf } from "./boardText.js";
import {
  boxFigure,
  buttonAt,
  type CasesPicture,
  type CaseTap,
  faceIn,
  grownBy,
  type Now,
  ROOM,
  underAt,
  workingAt,
} from "./casesPicture.js";
import { casesWords } from "./casesText.js";
import { type Language, treeThingName } from "./text.js";

/** A row: its height, the room between two, its tile, an end at most, its working at most, the gap. */
interface Rows {
  readonly tall: number;
  readonly between: number;
  readonly tile: number;
  readonly end: number;
  readonly text: number;
  readonly gap: number;
  readonly size: number;
  /** The map's side at most and a town's radius. */
  readonly map: number;
  readonly town: number;
}

const ROWS: Readonly<Record<Device, Rows>> = {
  phone: {
    ...{ tall: 34, between: 6, tile: 32, end: 76, text: 96, gap: 5, size: 15 },
    ...{ map: 128, town: 13 },
  },
  ipad: {
    ...{ tall: 50, between: 10, tile: 50, end: 170, text: 190, gap: 10, size: 22 },
    ...{ map: 240, town: 21 },
  },
};

/** A number's button: its greatest width and the room between two. */
const COUNTS: Readonly<Record<Device, { readonly wide: number; readonly gap: number }>> = {
  phone: { wide: 42, gap: 6 },
  ipad: { wide: 64, gap: 12 },
};

/** The multiplication of a case whose ends have so many choices, and what it makes. */
export function caseLine(ends: Ends, choices: number, products: boolean): string {
  if (choices === 0) return "0";
  const factors = `${choices} × ${ends === "alike" ? choices : choices - 1}`;
  const made = products ? ` = ${waysOfEnds(ends, choices)}` : "";
  return `${factors}${ends === "pair" ? " ÷ 2" : ""}${made}`;
}

/** What a claim adds up, or the answer. */
export function middleLine(scene: MiddleScene, claim: CasesClaim): string {
  const counts = middleClaimed(scene, claim);
  const made = counts.reduce((sum, n) => sum + n, 0);
  return counts.length > 1 ? `${counts.join(" + ")} = ${made}` : String(made);
}

/** A case as it stands: folded, open with its number, or waiting for one. */
interface Standing {
  readonly open: boolean;
  /** How many choices each end has, by the scene or as the learner wrote it; null while it waits. */
  readonly choices: number | null;
  readonly text: string;
}

/** The places of the towns in a square of 1 by 1: of four the first in the middle. */
function townsAt(n: number): readonly (readonly [number, number])[] {
  const ring = (count: number) =>
    Array.from({ length: count }, (_, i): readonly [number, number] => {
      const turn = (2 * Math.PI * i) / count - Math.PI / 2;
      return [0.5 + Math.cos(turn) / 2, 0.5 + Math.sin(turn) / 2];
    });
  return n === 4 ? [[0.5, 0.56], ...ring(3)] : ring(n);
}

export function middlePicture(
  { things, cases: scene }: WithCases & { readonly cases: MiddleScene },
  width: number,
  hosted: boolean,
): CasesPicture {
  const on = device(width);
  const s = ROWS[on];
  const { edge, size, button } = ROOM[on];
  const inner = width - 2 * edge;
  const text = Math.min(s.text, inner * 0.36);
  const end = Math.min(s.end, (inner - text - s.tile - 3 * s.gap) / 2);
  const map = scene.towns ? Math.min(s.map, inner * 0.46) : 0;
  const beside = scene.towns ? map + 3 * s.gap : 0;
  const line = scene.towns
    ? Math.min(s.tile + s.gap + s.text * 1.25, inner - beside)
    : 2 * end + s.tile + 3 * s.gap + text;
  const left = (width - line - beside) / 2;
  const rows = scene.cases.map(
    (_, i): Box => ({
      x: left + beside,
      y: edge + i * (s.tall + s.between),
      width: line,
      height: s.tall,
    }),
  );
  const bottom = edge + rows.length * (s.tall + s.between) - s.between;
  const writes = scene.plays.has("ends") && !hosted;
  const under = underAt(bottom, width, on, writes);
  const most = mostEnds(scene);
  const c = COUNTS[on];
  const wide = Math.min(c.wide, (inner - most * c.gap) / (most + 1));
  const counts = writes
    ? Array.from(
        { length: most + 1 },
        (_, n): Box => ({
          x: (width - (most + 1) * wide - most * c.gap) / 2 + n * (wide + c.gap),
          y: under.row,
          width: wide,
          height: button,
        }),
      )
    : [];
  const side = Math.min(map, bottom - edge) - 2 * s.town;
  const towns = new Map(
    townsAt(scene.cases.length).map(([x, y], i) => [
      scene.cases[i]?.name as string,
      {
        x: left + map / 2 + (x - 0.5) * side,
        y: edge + (bottom - edge) / 2 + (y - 0.5) * side,
      },
    ]),
  );
  const letterOf = (name: string): string => initialOf(things.get(name)) ?? name;

  /** The cases the answer opens: every one, or the one asked. */
  const answers = ({ name }: Case): boolean =>
    scene.goal?.cases === "all" || (scene.goal?.cases === "case" && scene.goal.at === name);

  const standing = (one: Case, i: number, now: Now): Standing => {
    const { held, supposed, answered } = now;
    const own = one.choices.length;
    if (supposed === "twice" && !answered) {
      return { open: true, choices: own, text: caseLine("unlike", own, true) };
    }
    const claimed = supposed === "cases" || (supposed === "first" && i === 0);
    if (answered ? answers(one) : claimed) {
      return { open: true, choices: own, text: caseLine(scene.ends, own, true) };
    }
    const open = (held.opened ?? []).includes(one.name);
    if (!open) return { open, choices: null, text: "" };
    const choices = scene.plays.has("ends") ? (held.ends?.[one.name] ?? null) : own;
    return {
      open,
      choices,
      text: choices === null ? "?" : caseLine(scene.ends, choices, scene.products),
    };
  };

  /** The line under the rows: a claim's or the answer's, or the products that stand, added. */
  const lineAt = (now: Now): string | null => {
    const ask = scene.goal?.cases;
    if (now.answered) {
      if (ask === "all") return middleLine(scene, "cases");
      const asked = scene.cases.find(answers);
      return asked === undefined ? null : caseLine(scene.ends, asked.choices.length, true);
    }
    if (now.supposed !== null) return middleLine(scene, now.supposed);
    if (!scene.products) return null;
    const made = scene.cases.flatMap((one, i) => {
      const { choices } = standing(one, i, now);
      return choices === null ? [] : [waysOfEnds(scene.ends, choices)];
    });
    return made.length > 1 ? made.join(" + ") : null;
  };

  /** An end of a digit's case: dashed while folded, the digits it may be once it is open. */
  const endFigures = (box: Box, choices: readonly string[], open: boolean): Fitted[] => {
    const cell = (box.width - 6) / Math.max(4, choices.length);
    const first = box.x + (box.width - choices.length * cell) / 2;
    return [
      boxFigure(`case-end${open ? " open" : ""}`, box, 5),
      ...(open ? choices : []).map((digit, i) =>
        faceIn(
          "case-digit",
          { x: first + i * cell, y: box.y, width: cell, height: box.height },
          Math.min(s.size, cell * 1.3),
          digit,
        ),
      ),
    ];
  };

  const rowFigures = (one: Case, i: number, now: Now): Fitted[] => {
    const row = rows[i] as Box;
    const stands = standing(one, i, now);
    const look = now.answered && answers(one) ? " shown" : "";
    const quiet = scene.plays.has("case") && !scene.opens.includes(one.name) ? " quiet" : "";
    const tile = {
      x: row.x + (scene.towns ? 0 : end + s.gap),
      y: row.y + (s.tall - s.tile) / 2,
      width: s.tile,
      height: s.tile,
    };
    const after = scene.towns ? tile.x + s.tile + s.gap : tile.x + s.tile + 2 * s.gap + end;
    const ends = scene.towns
      ? []
      : [row.x, tile.x + s.tile + s.gap].flatMap((x) =>
          endFigures({ x, y: row.y, width: end, height: s.tall }, one.choices, stands.open),
        );
    return [
      ...ends,
      boxFigure(`case-middle${stands.open ? " open" : ""}${quiet}`, tile, 6),
      faceIn(
        `case-middle-face${stands.open ? " open" : ""}${quiet}`,
        tile,
        s.size * 1.25,
        letterOf(one.name),
      ),
      ...(stands.text === ""
        ? []
        : [
            faceIn(
              `case-made${look}`,
              { x: after, y: row.y, width: row.x + row.width - after, height: s.tall },
              s.size,
              stands.text,
            ),
          ]),
      ...(stands.open && stands.choices === null
        ? [boxFigure("case-waits", grownBy(row, on === "phone" ? 2 : 4), 8)]
        : []),
    ];
  };

  /** The map: the roads, the halves of those at each open town, and the towns over them. */
  const mapFigures = (now: Now): Fitted[] => {
    if (!scene.towns) return [];
    const at = (name: string) => towns.get(name) as { x: number; y: number };
    const half = (from: string, to: string) => {
      const [a, b] = [at(from), at(to)];
      return path("case-road on", `M${a.x} ${a.y} L${(a.x + b.x) / 2} ${(a.y + b.y) / 2}`);
    };
    const isOpen = (name: string) =>
      now.supposed === "roads" ||
      scene.cases.some((one, i) => one.name === name && standing(one, i, now).open);
    return [
      ...scene.roads.map(([a, b]) =>
        path("case-road", `M${at(a).x} ${at(a).y} L${at(b).x} ${at(b).y}`),
      ),
      ...scene.roads.flatMap(([a, b]) => [
        ...(isOpen(a) ? [half(a, b)] : []),
        ...(isOpen(b) ? [half(b, a)] : []),
      ]),
      ...namesOf(scene).flatMap((name) => {
        const { x, y } = at(name);
        const box = { x: x - s.town, y: y - s.town, width: 2 * s.town, height: 2 * s.town };
        return [
          circle("case-town", x, y, s.town),
          faceIn("case-letter", box, s.size, letterOf(name)),
        ];
      }),
    ];
  };

  const labelOf = (name: string, lang: Language): string => {
    const town: Thing | undefined = things.get(name);
    return town === undefined ? `${casesWords(lang).middle} ${name}` : treeThingName(town, lang);
  };

  const lookOf = (one: Case, i: number, now: Now): string => {
    const w = casesWords(now.lang);
    const { open, choices, text: made } = standing(one, i, now);
    if (!open) return w.closed;
    if (choices === null) return w.waits;
    const each = { alike: w.ways(choices), unlike: w.unlike(choices, Math.max(0, choices - 1)) };
    return saidOf(scene.ends === "pair" ? w.roads(choices) : each[scene.ends], made);
  };

  return {
    height: under.height,
    stamps: [],

    figures: (now: Now): readonly Fitted[] => [
      ...mapFigures(now),
      ...scene.cases.flatMap((one, i) => rowFigures(one, i, now)),
      ...workingAt(under.line, lineAt(now), on, now.answered),
      ...counts.flatMap((box, n) =>
        buttonAt(box, String(n), size, waiting(scene, now.held) === null),
      ),
    ],

    parts(now: Now): readonly StagePart[] {
      const sum = lineAt(now);
      const w = casesWords(now.lang);
      return [
        ...scene.cases.map(
          (one, i): StagePart => ({
            id: casePart(one.name),
            label: labelOf(one.name, now.lang),
            look: saidOf(
              lookOf(one, i, now),
              now.answered && answers(one) && w.answer,
              i === 0 && sum !== null && sum,
            ),
            box: rows[i] as Box,
          }),
        ),
        ...counts.map(
          (box, n): StagePart => ({ id: countPart(n), label: w.ways(n), look: "", box }),
        ),
      ];
    },

    taps: (now: Now): readonly CaseTap[] => [
      ...(scene.plays.has("case") ? scene.cases : []).flatMap(({ name }, i): CaseTap[] =>
        scene.opens.includes(name)
          ? [{ id: casePart(name), box: rows[i] as Box, move: { case: name } }]
          : [],
      ),
      ...(waiting(scene, now.held) === null ? [] : counts).map((box, n) => ({
        id: countPart(n),
        box,
        move: { ends: n },
      })),
    ],
  };
}

// The cases a sentence heard crosses out, on the panel: under each sentence a row of what its speaker
// may see — a card, the sum of two with the cards that make it, or the caps in front by their places
// —, each crossed by a tap. The row of a sentence not said yet stands empty from the first step, so
// that no part moves as it is said; the button under the rows says it. A fork's supposition crosses
// every case but those it leaves, rings the ones it gets wrong, and says under the rows why the
// first is wrong.
import {
  type Cap,
  type Case,
  caseAt,
  casePart,
  HEARD,
  type Heard,
  type HeardOptions,
  hearingOf,
  NEXT,
  sentencePart,
  supposedLeft,
  type WrongCase,
} from "../../kinds/logic/heard.js";
import type { Move } from "../../kinds/logic/kind.js";
import { button, buttonRow, type Fitted, said } from "../cells/alonePicture.js";
import type { Box } from "../frame.js";
import { path, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import {
  type AlonePicture,
  edged,
  linesRoom,
  middle,
  type PictureRoom,
  type PictureTarget,
  type PictureView,
  type Verdict,
  verdictShown,
} from "./alonePicture.js";
import { aloneWords } from "./aloneText.js";
import type { Language } from "./text.js";

const SIZES = {
  phone: {
    head: { tall: 24, type: 15, side: 13, wide: 56, least: 272 },
    cell: { most: 46, tall: 42, gap: 4, type: 18 },
    way: { tall: 15, type: 12 },
    cap: { wide: 20, tall: 15, gap: 6, type: 11 },
    between: 10,
  },
  ipad: {
    head: { tall: 34, type: 21, side: 18, wide: 90, least: 460 },
    cell: { most: 76, tall: 60, gap: 8, type: 26 },
    way: { tall: 23, type: 18 },
    cap: { wide: 32, tall: 24, gap: 10, type: 15 },
    between: 18,
  },
} as const;

/** The most cases in a line: with more the row takes two. */
const inLine = 8;

interface Cell {
  readonly at: string;
  readonly case: Case;
  readonly box: Box;
}

interface Row {
  readonly heard: Heard;
  readonly head: Box;
  readonly cells: readonly Cell[];
  readonly bottom: number;
}

const waysOf = ({ ways }: Case): readonly string[] => ways.map(([a, b]) => `${a} + ${b}`);

/** How many cases of a row stand in a line, in how many lines, and how wide each is. */
function across({ cases }: Heard, sees: HeardOptions["sees"], { width, on, margins }: PictureRoom) {
  const { most, gap } = SIZES[on].cell;
  const lines = cases.length > inLine ? 2 : 1;
  const count = Math.ceil(cases.length / lines);
  const space = width - 2 * margins.edge;
  const wide = Math.min(sees === "caps" ? 2 * most : most, (space - (count - 1) * gap) / count);
  return { lines, count, wide, whole: count * wide + (count - 1) * gap };
}

function rowAt(options: HeardOptions, place: number, y: number, room: PictureRoom): Row {
  const { width, on, margins } = room;
  const z = SIZES[on];
  const heard = options.says[place] as Heard;
  const all = heard.cases.length;
  const { lines, count, wide } = across(heard, options.sees, room);
  const most = options.ways ? Math.max(...heard.cases.map(({ ways }) => ways.length)) : 0;
  const tall = z.cell.tall + most * z.way.tall;
  const top = y + z.head.tall;
  const cells = heard.cases.map((one, i): Cell => {
    const line = Math.floor(i / count);
    const inIts = Math.min(count, all - line * count);
    const left = (width - inIts * wide - (inIts - 1) * z.cell.gap) / 2;
    return {
      at: caseAt(place + 1, one.id),
      case: one,
      box: {
        x: left + (i - line * count) * (wide + z.cell.gap),
        y: top + line * (tall + z.cell.gap),
        width: wide,
        height: tall,
      },
    };
  });
  // Every sentence starts where the widest row does, or a line of words needs more.
  const widest = Math.max(...options.says.map((one) => across(one, options.sees, room).whole));
  const long = Math.min(width - 2 * margins.edge, Math.max(widest, z.head.least));
  return {
    heard,
    head: { x: (width - long) / 2, y, width: long, height: z.head.tall },
    cells,
    bottom: top + lines * tall + (lines - 1) * z.cell.gap,
  };
}

/** A cap in its box: the crown and the peak. */
function capShown(colour: Cap, b: Box, look: string): Fitted {
  const at = (x: number, y: number): string =>
    `${(b.x + b.width * x).toFixed(1)} ${(b.y + b.height * y).toFixed(1)}`;
  return path(
    `pic-cap ${colour}${look}`,
    `M${at(0.1, 0.8)}C${at(0.08, 0.1)} ${at(0.72, -0.1)} ${at(0.74, 0.62)}L${at(1, 0.72)}L${at(0.98, 0.95)}L${at(0.1, 0.95)}Z`,
  );
}

/** What a speaker may see, in its cell, faint where it is crossed. */
function caseShown({ case: one, box }: Cell, ways: boolean, on: PictureRoom["on"], look: string) {
  const z = SIZES[on];
  if (one.number !== null) {
    const number = { ...box, x: box.x + 2, width: box.width - 4, height: z.cell.tall };
    return [
      said(`pic-number${look}`, number, z.cell.type, String(one.number)),
      ...(ways ? waysOf(one) : []).map((way, i) =>
        said(
          `pic-way${look}`,
          { ...number, y: box.y + z.cell.tall - 4 + i * z.way.tall, height: z.way.tall },
          z.way.type,
          way,
        ),
      ),
    ];
  }
  const { wide, tall, gap, type } = z.cap;
  const { x, y } = middle(box);
  const left = x - (one.caps.length * wide + (one.caps.length - 1) * gap) / 2;
  return one.caps.flatMap((colour, i): readonly Fitted[] => {
    const cap = { x: left + i * (wide + gap), y: y - tall * 0.85, width: wide, height: tall };
    return [
      capShown(colour, cap, look),
      words(`pic-index${look}`, cap.x + wide / 2, y + tall * 0.75, type, String(i + 1)),
    ];
  });
}

const crossOf = (b: Box, look: string): Fitted => {
  const pad = Math.min(b.width, b.height) * 0.16;
  const [l, r, t, u] = [b.x + pad, b.x + b.width - pad, b.y + pad, b.y + b.height - pad].map((n) =>
    n.toFixed(1),
  );
  return path(`pic-cross${look}`, `M${l} ${t}L${r} ${u}M${r} ${t}L${l} ${u}`);
};

/** A case in words: its number, or the caps from the front on. */
const caseSaid = (one: Case, lang: Language): string =>
  one.number === null
    ? one.caps.map((cap) => aloneWords(lang).heard.caps[cap]).join(", ")
    : String(one.number);

/** Why the first case a supposition gets wrong is wrong, in two lines, or that none is. */
function verdictOf(options: HeardOptions, wrong: readonly WrongCase[], lang: Language): Verdict {
  const w = aloneWords(lang).heard;
  // What is left and should not be tells more than what is crossed and should not be.
  const first = wrong.find(({ left }) => left) ?? wrong[0];
  if (first === undefined) return { lines: w.holds, holds: true };
  const what = caseSaid(first.case, lang);
  const opens =
    options.sees === "sum"
      ? w.ways(what, waysOf(first.case).join(", "))
      : w.with[options.sees](what);
  if (first.tells === null) return { lines: [opens, w.wrongCase.never], holds: false };
  const why = first.tells ? w.wrongCase.knows : w.wrongCase.doubts;
  return { lines: [opens, why(first.left)], holds: false };
}

const plays = (move: object): Move => ({ [HEARD]: move }) as unknown as Move;

/** The rows of cases of a scene laid on a panel. */
export function heardLaid(options: HeardOptions, room: PictureRoom): AlonePicture {
  const { width, on, margins, hidden, hosted } = room;
  const z = SIZES[on];
  const rows: Row[] = [];
  for (const place of options.says.keys()) {
    const before = rows.at(-1);
    const y = before === undefined ? margins.top : before.bottom + z.between;
    rows.push(rowAt(options, place, y, room));
  }
  const last = rows.at(-1) as Row;
  const lines = last.bottom + margins.gap;
  const under = options.suppose && !hosted ? lines + linesRoom(on) + margins.gap : lines;
  const nexts = options.says.length > 1 && !hosted && !hidden.includes(NEXT);
  const texts = [[aloneWords("en").heard.next, aloneWords("ru").heard.next]];
  const row = buttonRow(texts, width, under, on, margins.edge);
  const next = nexts ? (row.boxes[0] as Box) : null;
  const headText = ({ name, knows }: Heard, now: boolean, lang: Language): string =>
    now ? aloneWords(lang).heard.knows(name, knows) : aloneWords(lang).heard.waits(name);
  const heardOf = ({ state }: PictureView) => {
    const held = hearingOf(options, state.heard);
    // With no button to hear the next sentence by, all are heard from the first.
    return hosted ? { ...held, at: options.says.length } : held;
  };
  const laidOf = (view: PictureView) => {
    const held = heardOf(view);
    const laid = held.supposed === null ? null : supposedLeft(options, held.supposed);
    const crossed = new Set([
      ...held.crossed.filter((at) => laid === null || !at.startsWith(`${laid.row}:`)),
      ...(laid?.crossed ?? []),
    ]);
    return { held, laid, crossed, wrong: new Set((laid?.wrong ?? []).map(({ at }) => at)) };
  };

  return {
    bottom: next === null ? under - margins.gap : row.bottom,

    shown(view) {
      const { held, laid, crossed, wrong } = laidOf(view);
      const w = aloneWords(view.lang).heard;
      const off = held.at < options.says.length ? "" : "off";
      return [
        ...rows.flatMap(({ heard, head, cells }, i): readonly Fitted[] => {
          const now = i < held.at;
          const shown = view.shown === true ? " shown" : "";
          const cross = laid?.row === i + 1 ? " supposed" : shown;
          const name = { ...head, width: head.width - z.head.wide };
          const sees = {
            ...head,
            x: head.x + head.width - z.head.wide,
            width: z.head.wide,
          };
          return [
            edged(
              `pic-heard${now ? "" : " later"}`,
              name,
              z.head.type,
              headText(heard, now, view.lang),
              "start",
            ),
            edged("pic-sees", sees, z.head.side, w.sees[options.sees], "end"),
            ...cells.flatMap((cell): readonly Fitted[] => {
              const { box, at } = cell;
              if (!now) {
                return [rect("pic-case later", box.x, box.y, box.width, box.height, 7)];
              }
              const gone = crossed.has(at);
              const look = gone ? " gone" : "";
              const bad = wrong.has(at) ? " wrong" : "";
              return [
                rect(`pic-case${look}${bad}`, box.x, box.y, box.width, box.height, 7),
                ...caseShown(cell, options.ways, on, look),
                ...(gone ? [crossOf(box, `${cross}${bad}`)] : []),
              ];
            }),
          ];
        }),
        ...(laid === null
          ? []
          : verdictShown(verdictOf(options, laid.wrong, view.lang), lines, room)),
        ...(next === null ? [] : button(next, row.type, w.next, off)),
      ];
    },

    parts(view) {
      const { held, crossed, wrong } = laidOf(view);
      const w = aloneWords(view.lang).heard;
      return [
        ...rows.flatMap(({ heard, head, cells }, i): readonly StagePart[] => {
          const now = i < held.at;
          return [
            {
              id: sentencePart(i + 1),
              label: w.says(i + 1),
              look: now ? headText(heard, true, view.lang) : w.later,
              box: head,
            },
            ...cells.map(({ at, case: one, box }): StagePart => {
              const looks = [crossed.has(at) ? w.crossed : "", wrong.has(at) ? w.wrong : ""];
              return {
                id: casePart(at),
                label: `${heard.name}: ${[caseSaid(one, view.lang), ...(options.ways ? waysOf(one) : [])].join(", ")}`,
                look: now ? looks.filter((look) => look !== "").join(", ") : w.later,
                box,
              };
            }),
          ];
        }),
        ...(next === null ? [] : [{ id: NEXT, label: w.next, look: "", box: next }]),
      ];
    },

    targets(view) {
      const { at: heard } = heardOf(view);
      return [
        ...rows.slice(0, heard).flatMap(({ cells }) =>
          cells.map(
            ({ at, box }): PictureTarget => ({
              id: casePart(at),
              box,
              plays: plays({ cross: at }),
            }),
          ),
        ),
        ...(next === null || heard === options.says.length
          ? []
          : [{ id: NEXT, box: next, plays: plays({ [NEXT]: true }) }]),
      ];
    },
  };
}

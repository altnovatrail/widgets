// Steps along two lines at once on the panel of line: a band of cards for each line, a step's card
// its length with a sign and, after them, where the line stands, and the way itself on squares,
// beside the bands on an iPad and under them on a phone. The squares go as far as any way may come,
// so nothing moves as a step turns. A scene that sorts the steps has the two bands alone, each step
// laid on one of them in its turn.
import { stepPart } from "../../kinds/line/aloneParts.js";
import {
  AXES,
  type AxesOptions,
  type Axis,
  axes,
  endOf,
  laidOf,
  type Point,
  pointsOf,
  signedOn,
  squaresOf,
  stepsOn,
  type Way,
  wayOf,
} from "../../kinds/line/axes.js";
import type { State } from "../../kinds/line/line.js";
import type { Device } from "../cards/picture.js";
import { button, buttonRow, type Fitted, type Margins, said } from "../cells/alonePicture.js";
import type { Box } from "../frame.js";
import type { StagePart } from "../panel.js";
import type { AlonePicture, AloneTarget } from "./alonePicture.js";
import { aloneWords, signed, whole } from "./aloneText.js";
import { bar, circle, path, rect, words } from "./shapes.js";
import type { Language } from "./text.js";

/** A point of the panel. */
type Spot = { readonly x: number; readonly y: number };

/** The sizes of the picture in CSS px: a band with its heading and cards, and the room of the squares. */
const SIZES = {
  phone: {
    ...{ head: 46, card: 34, tall: 30, band: 36, gap: 4, sum: 40, type: 15, text: 14, small: 11 },
    ...{ squares: 150, square: 20, tick: 10, line: 24, way: 2.5 },
  },
  ipad: {
    ...{ head: 72, card: 48, tall: 46, band: 60, gap: 6, sum: 56, type: 21, text: 18, small: 14 },
    ...{ squares: 300, square: 34, tick: 13, line: 34, way: 3.5 },
  },
} as const;

/** The least room a step's card needs for a finger. */
const FINGER = 24;
/** The squares' room on a panel too narrow for them beside the bands but as wide as an iPad's. */
const UNDER = 180;

/** The least room of a square whose own side is drawn; of a smaller one every fifth is. */
const DRAWN = 6;

export function axesPicture(
  options: AxesOptions,
  width: number,
  on: Device,
  s: Margins,
): AlonePicture {
  const z = SIZES[on];
  const both = [aloneWords("en").axes, aloneWords("ru").axes];
  const { steps, sort } = options;
  const count = steps.length;
  const most = sort ? count : stepsOn("across", count).length;
  const wideIn = (room: number): number =>
    Math.min(z.card, (room - z.head - (sort ? 0 : z.sum) - (most - 1) * z.gap) / most);
  // The bands stand on the panel's left where the squares stand beside them, if a finger finds
  // each card there.
  const beside = on === "ipad" && !sort && wideIn(width / 2 - 2 * s.edge) >= FINGER;
  const room = (beside ? width / 2 : width) - 2 * s.edge;
  const cardWide = wideIn(room);
  const taken = z.head + most * cardWide + (most - 1) * z.gap + (sort ? 0 : z.sum);
  const left = s.edge + Math.max(0, (room - taken) / 2);
  const bandTop = (axis: Axis): number => s.top + axes.indexOf(axis) * z.band;
  const cardBox = (axis: Axis, i: number): Box => ({
    x: left + z.head + i * (cardWide + z.gap),
    y: bandTop(axis),
    width: cardWide,
    height: z.tall,
  });
  const bandBox = (axis: Axis): Box => ({
    x: left,
    y: bandTop(axis),
    width: taken,
    height: z.tall,
  });
  const sumBox = (axis: Axis): Box => ({
    ...bandBox(axis),
    x: left + taken - z.sum,
    width: z.sum,
  });
  /** Where each step's card lies on its own band. */
  const ownBox = (step: number): Box => {
    const axis = step % 2 === 1 ? "across" : "up";
    return cardBox(axis, stepsOn(axis, count).indexOf(step));
  };
  const bands = s.top + 2 * z.band - (z.band - z.tall);

  // A square more on every side, so that no edge of the field tells where a way ends.
  const reach = squaresOf(options);
  const low: Point = [reach.low[0] - 1, reach.low[1] - 1];
  const high: Point = [reach.high[0] + 1, reach.high[1] + 1];
  const [wide, tall] = [high[0] - low[0], high[1] - low[1]];
  const area = { width: room, height: on === "ipad" && !beside ? UNDER : z.squares };
  const unit = Math.min(z.square, area.width / wide, area.height / tall);
  const field: Box = {
    x: (beside ? (3 * width) / 4 : width / 2) - (unit * wide) / 2,
    y: (beside ? s.top : bands + s.gap) + (area.height - unit * tall) / 2,
    width: unit * wide,
    height: unit * tall,
  };
  const at = ([x, y]: Point): Spot => ({
    x: field.x + (x - low[0]) * unit,
    y: field.y + field.height - (y - low[1]) * unit,
  });
  const squaresFoot = (beside ? s.top : bands + s.gap) + area.height;
  const next: Box = { x: s.edge, y: bands + 4, width: width - 2 * s.edge, height: z.line };
  const under = sort ? next.y + next.height : beside ? bands : squaresFoot;
  const leads = !sort && options.walked < count;
  const buttonsTop = under + s.gap;
  const texts = sort
    ? [both.map((w) => w.lay.across), both.map((w) => w.lay.up), both.map((w) => w.take)]
    : [both.map((w) => w.less), both.map((w) => w.more)];
  const ids = sort ? ["lay-across", "lay-up", "take"] : ["less", "more"];
  const controls =
    sort || leads
      ? buttonRow(texts, beside ? width / 2 : width, buttonsTop, on, s.edge)
      : undefined;
  const bottom = Math.max(sort ? under : squaresFoot, controls?.bottom ?? 0, bands);

  /** The grid, the two lines through the start of both, and a number at every fifth square of them. */
  const grid = (): readonly Fitted[] => {
    const every = unit >= DRAWN ? 1 : 5;
    const upright: string[] = [];
    for (let x = Math.ceil(low[0] / every) * every; x <= high[0]; x += every) {
      const p = at([x, 0]).x;
      upright.push(`M${p} ${field.y}V${field.y + field.height}`);
    }
    for (let y = Math.ceil(low[1] / every) * every; y <= high[1]; y += every) {
      const p = at([0, y]).y;
      upright.push(`M${field.x} ${p}H${field.x + field.width}`);
    }
    const zero = at([0, 0]);
    const ticks: Fitted[] = [];
    // Numbers closer than their own width would run together.
    const by = 5 * unit < z.tick * 2.2 ? 10 : 5;
    for (let n = Math.ceil(low[0] / by) * by; n <= high[0]; n += by) {
      const p = at([n, 0]).x;
      if (n === 0 || p - field.x < z.tick || field.x + field.width - p < z.tick) continue;
      const below = zero.y + z.tick + 2 <= field.y + field.height;
      ticks.push(
        words("alone-tick", p, zero.y + (below ? 1 : -1) * (z.tick * 0.7), z.tick, whole(n)),
      );
    }
    for (let n = Math.ceil(low[1] / by) * by; n <= high[1]; n += by) {
      const p = at([0, n]).y;
      if (n === 0 || p - field.y < z.tick / 2 || field.y + field.height - p < z.tick / 2) continue;
      const before = zero.x - z.tick * 1.8 >= field.x;
      ticks.push(words("alone-tick", zero.x + (before ? -1 : 1) * z.tick, p, z.tick, whole(n)));
    }
    return [
      rect("alone-field", field.x, field.y, field.width, field.height),
      path("alone-grid", upright.join("")),
      path(
        "alone-axis",
        `M${field.x} ${zero.y}H${field.x + field.width}M${zero.x} ${field.y}V${field.y + field.height}`,
      ),
      ...ticks,
    ];
  };
  const squares = sort ? [] : grid();

  const headings = (lang: Language): readonly Fitted[] =>
    axes.flatMap((axis, i): readonly Fitted[] => {
      const t = aloneWords(lang).axes;
      const from = options.from[i as 0 | 1];
      const head: Box = { ...bandBox(axis), width: z.head - 4 };
      const begins = options.from.some((n) => n !== 0);
      return begins
        ? [
            said("alone-head", { ...head, height: z.tall * 0.55 }, z.text, t.lines[axis]),
            said(
              "alone-tick",
              { ...head, y: head.y + z.tall * 0.55, height: z.tall * 0.45 },
              z.small,
              t.from(from),
            ),
          ]
        : [said("alone-head", head, z.text, t.lines[axis])];
    });

  const wayNow = (state: State): Way =>
    wayOf(options, state) ?? { walked: options.walked, back: options.back };

  /** Where a line stands at a state, or a question where the scene does not write it. */
  const standsAt = (way: Way, axis: Axis): string =>
    options.write ? whole(endOf(options, way)[axes.indexOf(axis) as 0 | 1]) : "?";

  const card = (b: Box, text: string, look: string): readonly Fitted[] => [
    rect(`alone-card${look}`, b.x, b.y, b.width, b.height, 5),
    said(
      `alone-number${look}`,
      { ...b, x: b.x + 1, width: b.width - 2 },
      Math.min(z.type, b.width * 0.55),
      text,
    ),
  ];

  /** The steps laid on a band in their order, by the lines they are laid on. */
  const laidOn = (laid: readonly Axis[], axis: Axis): readonly number[] =>
    laid.flatMap((one, i) => (one === axis ? [i + 1] : []));

  const pressed = (b: Box, text: string, off: boolean): readonly Fitted[] =>
    button(b, controls?.type ?? z.text, text, off ? "off" : "");

  return {
    bottom,

    shown(state, lang) {
      const t = aloneWords(lang).axes;
      const box = (i: number): Box => controls?.boxes[i] as Box;
      const back = axes.map((axis): Fitted => {
        const b = bandBox(axis);
        return rect("alone-band", b.x + z.head - 3, b.y - 2, b.width - z.head + 6, b.height + 4, 6);
      });
      if (sort) {
        const laid = laidOf(options, state) ?? [];
        const all = laid.length === count;
        return [
          ...back,
          ...headings(lang),
          ...axes.flatMap((axis) =>
            laidOn(laid, axis).flatMap((step, i) =>
              card(cardBox(axis, i), String(steps[step - 1]), ""),
            ),
          ),
          said(
            "alone-line",
            next,
            z.text,
            all ? t.allLaid : t.next(laid.length + 1, steps[laid.length] as number),
          ),
          ...pressed(box(0), t.lay.across, all),
          ...pressed(box(1), t.lay.up, all),
          ...pressed(box(2), t.take, laid.length === 0),
        ];
      }
      const way = wayNow(state);
      const points = pointsOf(options, way).map(at);
      const end = points.at(-1) as Spot;
      const signs = new Map(
        axes.flatMap((axis) => {
          const lengths = signedOn(options, way, axis);
          return stepsOn(axis, way.walked).map((step, i) => [step, lengths[i] as number] as const);
        }),
      );
      const supposed = way.supposed === undefined ? undefined : at(way.supposed);
      const dot = Math.max(3, Math.min(6, unit * 0.45));
      return [
        ...back,
        ...headings(lang),
        ...steps.flatMap((length, i) => {
          const sign = signs.get(i + 1);
          const look = sign === undefined ? " ahead" : sign < 0 ? " below" : "";
          return card(ownBox(i + 1), sign === undefined ? String(length) : signed(sign), look);
        }),
        ...axes.map((axis) => said("alone-sum", sumBox(axis), z.type, `= ${standsAt(way, axis)}`)),
        ...squares,
        ...points
          .slice(1)
          .map((p, i) =>
            bar(
              `alone-step ${i % 2 === 0 ? "across" : "up"}`,
              (points[i] as Spot).x,
              (points[i] as Spot).y,
              p.x,
              p.y,
              z.way,
            ),
          ),
        ...points.slice(1, -1).map((p) => circle("alone-turn", p.x, p.y, z.way * 0.8)),
        circle("alone-start", (points[0] as Spot).x, (points[0] as Spot).y, dot + 1),
        circle("alone-end", end.x, end.y, dot),
        ...(supposed === undefined
          ? []
          : [circle("alone-supposed", supposed.x, supposed.y, dot + 5)]),
        ...(leads
          ? [
              ...pressed(box(0), t.less, way.walked === options.walked),
              ...pressed(box(1), t.more, way.walked === count),
            ]
          : []),
      ];
    },

    parts(state, lang) {
      const t = aloneWords(lang).axes;
      const press = ids.map((id, i): StagePart => {
        const label = sort ? [t.lay.across, t.lay.up, t.take][i] : [t.less, t.more][i];
        return { id, label: label as string, look: "", box: controls?.boxes[i] as Box };
      });
      if (sort) {
        const laid = laidOf(options, state) ?? [];
        return [
          ...axes.map((axis) => ({
            id: axis,
            label: t.line(axis),
            look: laidOn(laid, axis)
              .map((step) => steps[step - 1])
              .join(", "),
            box: bandBox(axis),
          })),
          ...axes.flatMap((axis) =>
            laidOn(laid, axis).map((step, i) => ({
              id: stepPart(step),
              label: t.step(step, steps[step - 1] as number),
              look: "",
              box: cardBox(axis, i),
            })),
          ),
          ...press,
        ];
      }
      const way = wayNow(state);
      const end = endOf(options, way);
      return [
        ...axes.map((axis) => ({
          id: axis,
          label: t.line(axis),
          look: `= ${standsAt(way, axis)}`,
          box: bandBox(axis),
        })),
        ...steps.map((length, i) => {
          const axis: Axis = i % 2 === 0 ? "across" : "up";
          const faces = t.faces[axis];
          return {
            id: stepPart(i + 1),
            label: t.step(i + 1, length),
            look: i >= way.walked ? t.notWalked : way.back.includes(i + 1) ? faces.back : faces.on,
            box: ownBox(i + 1),
          };
        }),
        {
          id: "way",
          label: t.way,
          // Where the scene asks the end, the widget does not read it off.
          look: [
            ...(options.write ? [t.ends(...end)] : []),
            ...(way.supposed === undefined ? [] : [t.supposed(...way.supposed)]),
          ].join(", "),
          box: field,
        },
        ...(leads ? press : []),
      ];
    },

    targets() {
      const press = (moves: readonly string[], name: "lay" | "walk") =>
        moves.map(
          (held, i): AloneTarget => ({
            id: ids[i] as string,
            box: controls?.boxes[i] as Box,
            plays: { [AXES]: { [name]: held } },
          }),
        );
      if (sort) return press([...axes, "back"], "lay");
      return [
        ...(options.turn === "none" ? [] : steps).map(
          (_, i): AloneTarget => ({
            id: stepPart(i + 1),
            box: ownBox(i + 1),
            plays: { [AXES]: { turn: i + 1 } },
          }),
        ),
        ...(leads ? press(["less", "more"], "walk") : []),
      ];
    },
  };
}

/** The parts a move on the steps acts on: the step turned, or a button. */
export function axesMoveParts(move: Readonly<Record<string, unknown>>): readonly string[] {
  if (typeof move.turn === "number") return [stepPart(move.turn)];
  if (typeof move.walk === "string") return [move.walk];
  if (move.lay === "back") return ["take"];
  return typeof move.lay === "string" ? [`lay-${move.lay}`] : [];
}

// A triangle of small ones alike on the flat panel of cells, painted or covered with diamonds of two
// neighbours. Where the learner paints, a tap on a small triangle paints it; where they lay
// diamonds, a dot stands on the middle of every side two bare neighbours share, and a tap on it lays
// a diamond over both, a tap on the same place takes it off. So one tap does all, and the dots that
// are left show where one more fits. Under the picture the panel counts, where the scene counts.

import type { State } from "../../kinds/cells/sheet.js";
import {
  type Diamond,
  namesFacing,
  placesOf,
  type Small,
  sidePart,
  smallOf,
  TRIANGLES,
  type Triangles,
  type TrianglesOptions,
  trianglesOf,
} from "../../kinds/cells/triangles.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { circle, path } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { type AlonePicture, type Fitted, type Margins, said } from "./alonePicture.js";
import { aloneWords } from "./aloneText.js";

/**
 * The sizes in CSS px: the most a small triangle's side is and the large one's height, the room at
 * the panel's edge, which is narrower than other pictures' so that five sides leave every tap its
 * room on a phone, a line of count, its type and a dot.
 */
const SIZES = {
  phone: { most: 96, high: 242, edge: 5, line: 22, type: 14, dot: 5 },
  ipad: { most: 130, high: 350, edge: 14, line: 30, type: 18, dot: 7 },
} as const;

/** The height of an equilateral triangle by its side. */
const TALL = Math.sqrt(3) / 2;

/** What a tap on a small triangle takes: a box within it, of this share of its side across. */
const WITHIN = 0.46;

export function trianglesPicture(
  options: TrianglesOptions,
  width: number,
  on: Device,
  s: Margins,
): AlonePicture {
  const z = SIZES[on];
  const { side } = options;
  const one = Math.min(z.most, z.high / TALL / side, (width - 2 * z.edge) / side);
  const tall = one * TALL;
  // The middles of sides lie half a row apart at the nearest, and no more is a finger's: 24 at least.
  const finger = Math.min(44, Math.floor(tall / 2));
  const small = smallOf(side);
  const byId = new Map(small.map((each) => [each.id, each]));
  const diamonds = placesOf(side).flat();
  const foot = s.top + side * tall;
  const lines = options.count !== true ? 0 : options.lay === true && options.painted ? 2 : 1;
  const line = (i: number): Box => ({
    x: s.edge,
    y: foot + s.gap / 2 + i * z.line,
    width: width - 2 * s.edge,
    height: z.line,
  });

  /** The corners of a small triangle: the left and the right of its level side, and its tip. */
  function cornersOf({ row, place, face }: Small): readonly [Point, Point, Point] {
    // A row's triangles step half a side each, the row's first from half a side left for each row.
    const x = width / 2 + ((place - 1 - row) * one) / 2;
    const [top, bottom] = [s.top + row * tall, s.top + (row + 1) * tall];
    const [level, tip] = face === "up" ? [bottom, top] : [top, bottom];
    return [
      { x: x - one / 2, y: level },
      { x: x + one / 2, y: level },
      { x, y: tip },
    ];
  }
  const at = (id: string) => cornersOf(byId.get(id) as Small);

  /** The middle of the side two neighbours share. */
  function middle([a, b]: Diamond): Point {
    const others = at(b);
    const shared = at(a).filter((p) =>
      others.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < one / 4),
    );
    const [p, q] = shared as [Point, Point];
    return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
  }

  /** The box a tap takes for a diamond, round the middle of the side its two share. */
  const overSide = (diamond: Diamond): Box => {
    const { x, y } = middle(diamond);
    return { x: x - finger / 2, y: y - finger / 2, width: finger, height: finger };
  };

  /** The box a tap on a small triangle takes: all of it within the triangle, at its level side. */
  function inner(each: Small): Box {
    const [left, right] = cornersOf(each);
    const [wide, high] = [one * WITHIN, tall * (1 - WITHIN)];
    return {
      x: (left.x + right.x - wide) / 2,
      y: each.face === "up" ? left.y - high : left.y,
      width: wide,
      height: high,
    };
  }

  const shape = (look: string, corners: readonly Point[]): Fitted =>
    path(
      look,
      `M${corners
        .map(({ x, y }) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`)
        .join("L")}Z`,
    );

  /** The four corners of a diamond in the order round it, drawn in a little from its edge. */
  function around(diamond: Diamond): readonly Point[] {
    const centre = middle(diamond);
    const corners = new Map(
      diamond.flatMap((id) => at(id).map((p) => [`${Math.round(p.x)} ${Math.round(p.y)}`, p])),
    );
    const angle = (p: Point): number => Math.atan2(p.y - centre.y, p.x - centre.x);
    return [...corners.values()]
      .sort((a, b) => angle(a) - angle(b))
      .map((p) => ({
        x: centre.x + (p.x - centre.x) * 0.86,
        y: centre.y + (p.y - centre.y) * 0.86,
      }));
  }

  const bare: Triangles = { painted: [], laid: [] };
  const shownAt = (state: State): Triangles => trianglesOf(options, state) ?? bare;
  const paintedAt = ({ painted }: Triangles): ReadonlySet<string> =>
    new Set(options.painted === undefined ? painted : namesFacing(side, options.painted));
  const covered = ({ laid }: Triangles): ReadonlySet<string> =>
    new Set([...options.laid, ...laid].flat());

  return {
    bottom: lines === 0 ? foot : line(lines - 1).y + z.line,

    shown(state, lang) {
      const w = aloneWords(lang).triangles;
      const now = shownAt(state);
      const [painted, under] = [paintedAt(now), covered(now)];
      const laid = [...options.laid, ...now.laid];
      const inColour = [...under].filter((id) => painted.has(id)).length;
      const counted =
        options.lay === true
          ? [w.diamonds(laid.length), w.under(inColour, under.size - inColour)]
          : [w.counts(painted.size, small.length - painted.size)];
      return [
        ...small.map((each) =>
          shape(`pic-small${painted.has(each.id) ? " painted" : ""}`, cornersOf(each)),
        ),
        ...options.laid.map((diamond) => shape("pic-diamond given", around(diamond))),
        ...now.laid.map((diamond) => shape("pic-diamond", around(diamond))),
        ...(options.lay === true ? diamonds : [])
          .filter((diamond) => !diamond.some((id) => under.has(id)))
          .map((diamond) => {
            const { x, y } = middle(diamond);
            return circle("pic-dot", x, y, z.dot);
          }),
        ...counted.slice(0, lines).map((text, i) => said("pic-line", line(i), z.type, text)),
      ];
    },

    parts(state, lang) {
      const w = aloneWords(lang).triangles;
      const now = shownAt(state);
      const [painted, under] = [paintedAt(now), covered(now)];
      const own = new Set([...options.laid, ...now.laid].map(sidePart));
      return [
        ...small.map(
          (each): StagePart => ({
            id: each.id,
            label: each.id,
            look: [
              w.faces[each.face],
              ...(painted.has(each.id) ? [w.painted] : []),
              ...(under.has(each.id) ? [w.covered] : []),
            ].join(", "),
            box: boxAround(cornersOf(each), 0),
          }),
        ),
        ...(options.lay === true ? diamonds : []).map((diamond): StagePart => {
          const id = sidePart(diamond);
          return {
            id,
            label: w.between(diamond[0], diamond[1]),
            look: own.has(id) ? w.diamond : "",
            box: overSide(diamond),
          };
        }),
      ];
    },

    targets(state) {
      if (options.paint !== undefined) {
        return small.map((each) => ({
          id: each.id,
          box: inner(each),
          plays: { [TRIANGLES]: { paint: each.id } },
        }));
      }
      if (options.lay !== true) return [];
      const now = state === undefined ? bare : shownAt(state);
      const laid = new Set([...options.laid, ...now.laid].map(sidePart));
      return diamonds.map((diamond) => {
        const id = sidePart(diamond);
        return {
          id,
          box: overSide(diamond),
          plays: { [TRIANGLES]: { [laid.has(id) ? "lift" : "lay"]: [...diamond] } },
        };
      });
    },
  };
}

/** The small triangles a move acts on: the one painted, or the two under a diamond. */
export function trianglesMoveParts(move: Readonly<Record<string, unknown>>): readonly string[] {
  const { paint, lay, lift } = move;
  return [paint, ...[lay, lift].flat()].filter((id): id is string => typeof id === "string");
}

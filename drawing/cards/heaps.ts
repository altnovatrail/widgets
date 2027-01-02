// The panel of number cards laid in heaps, worked out with no DOM: the cards in a tray, under each
// the primes of its number or what is left of it over the shares, and the heaps beside one another,
// each with what it makes. A card has a place of its own in the tray and one in every heap, so that
// none moves as others are laid, and the tray shows a laid card pale. Where a fork supposes which
// card goes and the rest fall into the heaps they lie there; where they do not, the heaps hold the
// primes they share, and those with no partner stand ringed under them, or the sum does with what is
// left of it.
import {
  allShares,
  asideOf,
  goesOf,
  gone,
  type HeapsScene,
  type HeapsState,
  heapCard,
  heapsOf,
  type Laying,
  madeOf,
  primeCounts,
  primesOf,
  restOf,
  withAside,
  writtenOf,
} from "../../kinds/cards/heaps.js";
import {
  heapPart,
  hidesHeaps,
  laidPart,
  lonePart,
  madePart,
  primeParts,
  TOTAL_PART,
  underPart,
} from "../../kinds/cards/heapsParts.js";
import { type Fitted, reckoned, said } from "../cells/alonePicture.js";
import type { Box } from "../frame.js";
import type { StagePart } from "../panel.js";
import {
  across,
  type CardLook,
  card,
  face,
  fitting,
  inset,
  MODE,
  type ModeLaid,
  type ModeLook,
  type ModeNow,
  type ModePanel,
  type ModeTarget,
  part,
  row,
} from "./modePanel.js";
import { type Device, device } from "./picture.js";

/** The sizes of heaps, in CSS px. */
interface HeapSizes {
  /** The most cards of the tray in a line. */
  readonly line: number;
  /** A prime under a card, where they are few, and where one card has more than four. */
  readonly chip: readonly [number, number];
  readonly between: number;
  /** What is left of a card's number. */
  readonly rest: number;
  /** A card laid in a heap, and the room between two. */
  readonly small: { readonly width: number; readonly height: number; readonly gap: number };
  readonly smallType: number;
  /** Between two heaps, and what a heap makes. */
  readonly apart: number;
  readonly made: number;
}

const SIZES: Readonly<Record<Device, HeapSizes>> = {
  phone: {
    line: 7,
    chip: [24, 18],
    between: 2,
    rest: 24,
    small: { width: 28, height: 24, gap: 3 },
    smallType: 13,
    apart: 6,
    made: 20,
  },
  ipad: {
    line: 10,
    chip: [32, 26],
    between: 3,
    rest: 34,
    small: { width: 48, height: 38, gap: 5 },
    smallType: 20,
    apart: 20,
    made: 32,
  },
};

/** The most primes of a card that stand at the larger size. */
const FEW_PRIMES = 4;
/** How much of its box a number on a chip takes. */
const CHIP_TYPE = 0.6;

/** A card of the tray: its number, its box, and the room under it. */
interface TrayCard {
  readonly n: number;
  readonly box: Box;
  readonly under: Box | null;
}

/** A heap: its box, the lines over it, a place for each card of the scene, and what it makes. */
interface HeapLaid {
  readonly box: Box;
  readonly head: readonly { readonly text: string; readonly box: Box }[];
  readonly name: string;
  readonly places: ReadonlyMap<number, Box>;
  readonly inside: Box;
  readonly made: Box;
}

interface HeapsLayout {
  readonly on: Device;
  readonly tray: readonly TrayCard[];
  readonly chip: number;
  readonly caption: { readonly text: string; readonly box: Box } | null;
  readonly heaps: readonly HeapLaid[];
  /** Where a fork's supposition says what stands in the way. */
  readonly line: Box | null;
  readonly height: number;
}

/** The words over a heap: its name, and its shares where the heaps are not all alike. */
function headOf(scene: HeapsScene, i: number, width: number, type: number, look: ModeLook) {
  const name = scene.names?.[i] ?? look.says.heap(i + 1);
  const shares = scene.shares.every((share) => share === 1)
    ? null
    : look.says.shares(scene.shares[i] as number);
  const whole = shares === null ? name : `${name} · ${shares}`;
  return { name, lines: reckoned(whole, type) <= width ? [whole] : [name, shares ?? ""] };
}

function layout(scene: HeapsScene, width: number, look: ModeLook): HeapsLayout {
  const on = device(width);
  const [m, s] = [MODE[on], SIZES[on]];
  const room = across(width, m);
  const { numbers, by, under, writes } = scene;
  const cols = numbers.length <= s.line ? numbers.length : Math.ceil(numbers.length / 2);
  const wide = fitting(cols, m.card.width, m.gap, room.width);
  const most = Math.max(...numbers.map((n) => primesOf(n).length), 1);
  const chip = by === "sum" ? s.rest : s.chip[most <= FEW_PRIMES ? 0 : 1];
  // Two primes stand beside each other under a card where its column has the room.
  const two = 2 * chip + s.between;
  const pairs =
    by === "product" && under && most > 1 && fitting(cols, two, m.gap, room.width) >= two;
  const column = pairs ? Math.max(wide, two) : wide;
  const beside = pairs ? 2 : 1;
  const deep = by === "sum" ? 1 : Math.ceil(most / beside);
  const tall = under ? deep * (chip + s.between) : 0;
  let y = m.edge;
  const tray: TrayCard[] = [];
  for (let from = 0; from < numbers.length; from += cols) {
    const line = numbers.slice(from, from + cols);
    const columns = row(line.length, { width: column, height: m.card.height }, m.gap, room, y);
    y += m.card.height + (under ? s.between + 1 : 0);
    line.forEach((n, i) => {
      const own = columns[i] as Box;
      const box = { ...own, x: own.x + (column - wide) / 2, width: wide };
      tray.push({ n, box, under: under ? { ...own, y, height: tall } : null });
    });
    y += tall + m.gap;
  }
  const { says } = look;
  const shares = allShares(scene);
  const text =
    by === "product"
      ? writes === null
        ? says.primes
        : says.showPrimes
      : writes === null
        ? says.rests(shares)
        : says.showRests(shares);
  const caption = under ? { text, box: { ...room, y, height: m.words } } : null;
  if (caption !== null) y += m.words;
  if (hidesHeaps(scene, look.hidden)) {
    const height = y + m.edge - (under ? 0 : m.gap);
    return { on, tray, chip, caption, heaps: [], line: null, height };
  }
  y += m.row - (under ? 0 : m.gap);
  const count = scene.shares.length;
  const heapWide = (room.width - (count - 1) * s.apart) / count;
  const inner = heapWide - 8;
  // Three heaps are narrow on a phone: their cards take a little less, and stand three in a line.
  const across1 = Math.max(3, Math.floor((inner + s.small.gap) / (s.small.width + s.small.gap)));
  const small = fitting(across1, s.small.width, s.small.gap, inner);
  const lays = scene.puts || scene.asides;
  const rows = lays ? Math.ceil(numbers.length / across1) : 1;
  const heads = scene.shares.map((_, i) => headOf(scene, i, inner, m.type, look));
  const headed = Math.max(...heads.map(({ lines }) => lines.length));
  const body = rows * (s.small.height + s.small.gap);
  const heapTall = 4 + headed * m.words + 2 + body + s.made + 2;
  const heaps = heads.map(({ name, lines }, i): HeapLaid => {
    const box = {
      x: room.x + i * (heapWide + s.apart),
      y,
      width: heapWide,
      height: heapTall,
    };
    const line = { x: box.x + 4, width: inner };
    const head = lines.map((text, k) => ({
      text,
      box: { ...line, y: y + 4 + k * m.words, height: m.words },
    }));
    const inside = { ...line, y: y + 6 + headed * m.words, height: body };
    const taken = across1 * (small + s.small.gap) - s.small.gap;
    const left = line.x + (inner - taken) / 2;
    const places = new Map(
      numbers.map((n, k) => [
        n,
        {
          x: left + (k % across1) * (small + s.small.gap),
          y: inside.y + Math.floor(k / across1) * (s.small.height + s.small.gap),
          width: small,
          height: s.small.height,
        },
      ]),
    );
    const made = { ...line, y: inside.y + body, height: s.made };
    return { box, head, name, places, inside, made };
  });
  y += heapTall;
  const line = scene.asides ? { ...room, y: y + 4, height: s.chip[0] } : null;
  return {
    on,
    tray,
    chip,
    caption,
    heaps,
    line,
    height: (line === null ? y : line.y + line.height) + m.edge,
  };
}

/** What a state lays in the heaps, and what it says of the rest where they fall into none. */
interface Lying {
  readonly heaps: Laying;
  /** The primes each heap shares, where the cards fall into no such heaps. */
  readonly shared: readonly number[];
  readonly lone: readonly number[];
  readonly total: string | null;
  readonly left: number;
  readonly words: string | null;
  readonly aside: number | null;
}

function lying(scene: HeapsScene, state: HeapsState, look: ModeLook, now: ModeNow): Lying {
  const none = { shared: [], lone: [], total: null, left: 0, words: null, aside: null };
  const [right] = scene.right;
  const lays = scene.puts || scene.asides;
  if (now.answered && right !== undefined) {
    return { ...none, heaps: lays ? right : heapsOf(scene, state) };
  }
  const aside = asideOf(scene, state);
  if (aside === null) return { ...none, heaps: heapsOf(scene, state) };
  const { stay, laying } = withAside(scene, aside);
  if (laying !== null) return { ...none, aside, heaps: laying, words: look.says.stand };
  const heaps = scene.shares.map(() => []);
  const count = scene.shares.length;
  if (scene.by === "product") {
    const counts = primeCounts(stay);
    const shared = counts.flatMap(([p, k]) => Array<number>(Math.floor(k / count)).fill(p));
    const lone = counts.flatMap(([p, k]) => Array<number>(k % count).fill(p));
    const words = lone.length === 0 ? look.says.noLaying : null;
    return { ...none, aside, heaps, shared, lone, words };
  }
  const shares = allShares(scene);
  const sum = madeOf("sum", stay) as number;
  const left = sum % shares;
  const total = `${sum} = ${shares} × ${(sum - left) / shares}`;
  return left === 0
    ? { ...none, aside, heaps, words: look.says.noLaying }
    : { ...none, aside, heaps, total, left };
}

const chipped = (look: string, box: Box, text: string): Fitted[] => [
  face(`play-chip ${look}`.trim(), box, box.height / 4),
  said(`play-chip-number ${look}`.trim(), box, box.height * CHIP_TYPE, text),
];

/** The boxes of the chips under a card, in lines within its width. */
function chipsUnder(under: Box, count: number, chip: number, between: number): Box[] {
  const beside = Math.max(1, Math.floor((under.width + between) / (chip + between)));
  return Array.from({ length: count }, (_, i) => {
    const line = Math.floor(i / beside);
    const here = Math.min(beside, count - line * beside);
    const whole = here * (chip + between) - between;
    return {
      x: under.x + (under.width - whole) / 2 + (i % beside) * (chip + between),
      y: under.y + line * (chip + between),
      width: chip,
      height: chip,
    };
  });
}

/** What stands under a card: a "?" to tap, its primes, or what is left of it. */
function underCard(scene: HeapsScene, l: HeapsLayout, { n, under }: TrayCard, shown: boolean) {
  if (under === null) return { figures: [], chips: [] };
  const top = { ...under, height: l.chip };
  const between = SIZES[l.on].between;
  if (!shown) {
    return {
      figures: [
        face("play-ask", top, top.height / 2),
        said("play-asked", top, l.chip * CHIP_TYPE, "?"),
      ],
      chips: [],
    };
  }
  if (scene.by === "sum") {
    const pill = { ...top, x: top.x + (top.width - l.chip) / 2, width: l.chip };
    const rest = restOf(scene, n);
    return { figures: chipped(rest === 0 ? "rest none" : "rest", pill, `${rest}`), chips: [] };
  }
  const primes = primesOf(n);
  const chips = chipsUnder(under, primes.length, l.chip, between);
  const figures = chips.flatMap((box, i) => chipped("", box, `${primes[i]}`));
  return {
    figures: primes.length === 0 ? [said("play-words", top, l.chip * CHIP_TYPE, "–")] : figures,
    chips,
  };
}

const makes = (scene: HeapsScene, heap: readonly number[], look: ModeLook): string => {
  if (heap.length === 0) return "";
  const made = madeOf(scene.by, heap);
  return made === null ? look.says.tooLarge : `${made}`;
};

/** What a heap writes at its foot: what it makes, the word before it where there is room. */
function footed(made: Box, text: string, word: string, type: number): string {
  if (text === "") return reckoned(word, type) <= made.width ? word : "";
  const whole = /^\d/.test(text) ? `${word} ${text}` : text;
  return reckoned(whole, type) <= made.width ? whole : /^\d/.test(text) ? `= ${text}` : text;
}

/** How wide a sum is reckoned: a space takes half a figure. */
const figuresWidth = (sum: string, size: number): number =>
  [...sum].reduce((width, c) => width + (c === " " ? 0.28 : 0.6) * size, 0);

/** What stands under the heaps where a fork supposes: the primes alone, the sum, or words. */
function underHeaps(l: HeapsLayout, lies: Lying, look: ModeLook) {
  const { line } = l;
  const none = { figures: [] as Fitted[], parts: [] as StagePart[] };
  if (line === null) return none;
  const type = MODE[l.on].type;
  if (lies.words !== null)
    return { ...none, figures: [said("play-words", line, type, lies.words)] };
  if (lies.total !== null) {
    const size = line.height * CHIP_TYPE;
    const sum = `${lies.total} +`;
    const text = figuresWidth(sum, size);
    const x = line.x + (line.width - text - size / 2 - line.height) / 2;
    const pill = { x: x + text + size / 2, y: line.y, width: line.height, height: line.height };
    const box = { ...line, x, width: pill.x + pill.width - x };
    return {
      figures: [
        said("play-sum", { ...line, x, width: text }, size, sum),
        ...chipped("lone", pill, `${lies.left}`),
      ],
      parts: [part(TOTAL_PART, `${lies.total} + ${lies.left}`, box)],
    };
  }
  if (lies.lone.length === 0) return none;
  const said1 = look.says.lone;
  const words = reckoned(said1, type) + 4;
  const between = SIZES[l.on].between + 1;
  const chip = fitting(lies.lone.length, line.height, between, line.width - words);
  const whole = words + lies.lone.length * (chip + between) - between;
  const left = line.x + (line.width - whole) / 2;
  const boxes = lies.lone.map((_, i) => ({
    x: left + words + i * (chip + between),
    y: line.y + (line.height - chip) / 2,
    width: chip,
    height: chip,
  }));
  const primes = [...new Set(lies.lone)];
  return {
    figures: [
      said("play-words lone", { ...line, x: left, width: words - 4 }, type, said1),
      ...boxes.flatMap((box, i) => chipped("lone", box, `${lies.lone[i]}`)),
    ],
    parts: primes.map((p) => {
      const own = boxes.filter((_, i) => lies.lone[i] === p);
      const [a, b] = [own[0] as Box, own[own.length - 1] as Box];
      return part(lonePart(p), `${p}`, { ...a, width: b.x + b.width - a.x }, said1);
    }),
  };
}

/** The primes each heap shares, in lines within it, as large as all of them fit. */
function sharedIn(inside: Box, primes: readonly number[], on: Device): Fitted[] {
  const between = SIZES[on].between;
  const fits = (chip: number): boolean => {
    const beside = Math.floor((inside.width + between) / (chip + between));
    return Math.ceil(primes.length / beside) * (chip + between) <= inside.height;
  };
  let chip = SIZES[on].chip[1];
  while (chip > 8 && !fits(chip)) chip--;
  const boxes = chipsUnder(inside, primes.length, chip, between);
  return boxes.flatMap((box, i) => chipped("", box, `${primes[i]}`));
}

function laid(
  scene: HeapsScene,
  state: HeapsState,
  width: number,
  look: ModeLook,
  now: ModeNow,
): ModeLaid {
  const l = layout(scene, width, look);
  const { says } = look;
  const { size } = MODE[l.on].card;
  const lies = lying(scene, state, look, now);
  const goes = goesOf(scene, state);
  const written = writtenOf(scene, state);
  const answers = now.answered ? gone(scene, scene.right[0] ?? []) : [];
  const figures: Fitted[] = [];
  const parts: StagePart[] = [];
  const targets: ModeTarget[] = [];
  const nameAt = (n: number): string => {
    const i = lies.heaps.findIndex((heap) => heap.includes(n));
    return i < 0 ? "" : says.inHeap(l.heaps[i]?.name ?? says.heap(i + 1));
  };
  for (const { n, box } of l.tray) {
    const id = heapCard(n);
    const inHeap = nameAt(n);
    const cardLook: CardLook = answers.includes(n)
      ? "right"
      : lies.aside === n
        ? "off"
        : now.taken === id
          ? "taken"
          : goes === n
            ? "on"
            : inHeap !== ""
              ? "away"
              : "";
    figures.push(...card(box, size, `${n}`, cardLook));
    if (lies.aside === n) figures.push(face("play-strike", strike(box), 1));
    parts.push(
      part(
        id,
        `${n}`,
        box,
        answers.includes(n) ? says.answer : "",
        now.taken === id ? says.taken : "",
        goes === n || lies.aside === n ? says.goes : "",
        inHeap,
      ),
    );
    if (scene.chooses) targets.push({ id, box, tap: { play: { choose: id } } });
    if (scene.puts && l.heaps.length > 0) targets.push({ id, box, tap: { take: id } });
    if (scene.writes?.includes(n) === true) {
      targets.push({ id, box, tap: { play: { write: n } } });
    }
  }
  for (const one of l.tray) {
    if (one.under === null) continue;
    const id = underPart(one.n);
    const shown = written.includes(one.n);
    const { figures: drawn, chips } = underCard(scene, l, one, shown);
    figures.push(...drawn);
    const shares = allShares(scene);
    const text = !shown
      ? says.untold
      : scene.by === "sum"
        ? says.rest(restOf(scene, one.n), shares)
        : primesOf(one.n).join(" × ") || "–";
    parts.push(part(id, says.under(one.n), one.under, text));
    if (shown) {
      primeParts(one.n).forEach((prime, i) => {
        const box = chips[i];
        if (box !== undefined) parts.push(part(prime, `${primesOf(one.n)[i]}`, box));
      });
    }
    if (scene.writes?.includes(one.n) === true) {
      targets.push({ id, box: one.under, tap: { play: { write: one.n } } });
    }
  }
  if (l.caption !== null) {
    figures.push(said("play-words", l.caption.box, MODE[l.on].type, l.caption.text));
  }
  const taken = scene.numbers.find((n) => heapCard(n) === now.taken);
  const right = now.answered && (scene.puts || scene.asides);
  // The cards of the answer and of a supposition are not where the learner laid them.
  const own = !now.answered && lies.aside === null;
  l.heaps.forEach((heap, i) => {
    const cards = lies.heaps[i] ?? [];
    const id = heapPart(i + 1);
    figures.push(face(`play-heap ${taken === undefined ? "" : "aim"}`.trim(), heap.box, 10));
    figures.push(...heap.head.map((h) => said("play-head", h.box, MODE[l.on].type, h.text)));
    if (lies.shared.length > 0) figures.push(...sharedIn(heap.inside, lies.shared, l.on));
    const made = now.answered ? (scene.right[0]?.[i] ?? []) : cards;
    const answered = now.answered && made.length > 0;
    const text = makes(scene, made, look);
    const word = says[scene.by];
    const type = MODE[l.on].type + 1;
    figures.push(
      said(
        `play-made ${answered ? "right" : ""}`.trim(),
        heap.made,
        type,
        footed(heap.made, text, word, type),
      ),
    );
    parts.push(part(id, heap.name, heap.box, cards.length === 0 ? says.empty : cards.join(", ")));
    parts.push(part(madePart(i + 1), word, heap.made, text));
    for (const n of cards) {
      const box = heap.places.get(n) as Box;
      figures.push(...card(box, SIZES[l.on].smallType, `${n}`, right ? "right" : ""));
      parts.push(part(laidPart(n), `${n}`, box, says.inHeap(heap.name)));
      if (scene.puts && own && taken === undefined) {
        targets.push({ id: laidPart(n), box, tap: { play: { put: { card: n, to: 0 } } } });
      }
    }
  });
  if (scene.puts) {
    l.heaps.forEach(({ box }, i) => {
      const tap =
        taken === undefined
          ? { tell: says.heapFirst }
          : { play: { put: { card: taken, to: i + 1 } } };
      targets.push({ id: heapPart(i + 1), box, tap });
    });
  }
  const beneath = underHeaps(l, lies, look);
  figures.push(...beneath.figures);
  parts.push(...beneath.parts);
  return { figures, parts, targets };
}

/** A stroke across a card that goes. */
const strike = (box: Box): Box => {
  const { x, y, width, height } = inset(box, 4);
  return { x, y: y + height / 2 - 1, width, height: 2 };
};

export const heapsPanel: ModePanel<HeapsScene, HeapsState> = {
  size: (scene, width, look) => ({ width, height: layout(scene, width, look).height }),
  laid,
  tapped: (scene, move) => {
    if ("write" in move) return [underPart(move.write)];
    if ("choose" in move) return [move.choose];
    if (!("put" in move)) return [];
    const { card: n, to } = move.put;
    return to === 0 ? [laidPart(n)] : [heapCard(n), heapPart(to)].slice(0, scene.puts ? 2 : 0);
  },
  // The card that goes is ringed in the tray, which no step hides; what a heap makes stands in it.
  refuses: ({ puts }) => puts,
  answered: ({ goal, numbers }) =>
    goal?.of === "left" ? heapCard(numbers[0] as number) : heapPart(goal?.heap ?? 1),
};

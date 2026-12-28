// The panel of cards as SVG in the widget's document: the groups and their cards, each creature
// drawn from its picture, each thing by the line's picture on its holder's backdrop with the number
// a state writes on it or faded, each domino tile with its dots, a gap with the tile laid or tried
// in it and the joints a tried tile breaks, circles with their parts, labels, totals and slots
// and the box of numbers to fill them with, the counts a fork supposes in them and the circles they
// break, the options as pills, the table of signs and the
// hairlines between the sections; the card chosen ringed in blue with its tag; the gap or the slot
// chosen; the learner's taps and keys as moves; and
// the marks of a lesson's step, the tutor's highlights with the tag «Hint» on a card, the
// answer the tutor shows with the table's ticks and crosses, and the keys' cursor. What lies where
// and what a touch means is worked out in layout.ts, picture.ts, gesture.ts and showing.ts; the
// document, its touch, keys and camera are the panel's every kind shares, panelDrawing.ts; this
// module lays what is the kind's own.
import { brokenBy, filledOf, wayOf } from "../../kinds/cards/circles.js";
import type { Move, Scene, State } from "../../kinds/cards/kind.js";
import { type Card, type CircleId, type Half, isGap, missIds } from "../../kinds/cards/scene.js";
import { halfId } from "../../kinds/cards/tiles.js";
import type { Surface, View } from "../../shell/widget.js";
import type { Box, Point } from "../frame.js";
import { holderFigures } from "../holders.js";
import { placed } from "../line/thing.js";
import type { StagePart } from "../panel.js";
import { type Laid, PanelDrawing } from "../panelDrawing.js";
import { layerKeeper, type Mark } from "../solver.js";
import {
  brokenTag,
  type CirclesLaid,
  countBox,
  countSize,
  type MissLaid,
  missWords,
  type TotalLaid,
} from "./circles.js";
import { type Acted, act, aimed, fills, holds, type Target } from "./gesture.js";
import { type LaidCard, type Layout, layout, partBoxes, type Text } from "./layout.js";
import { creature, type Shape } from "./picture.js";
import {
  type AnswerShown,
  answerBadge,
  cellMark,
  chosenOf,
  chosenTag,
  hintTag,
  hintTagged,
  markBox,
  missesOf,
  numberBadge,
  numbersOf,
  panelLines,
  panelMarks,
  panelParts,
  type Showings,
  type TilesAnswerLaid,
  type TilesShown,
  tilesAnswerLaid,
  tilesShown,
} from "./showing.js";
import { refusal, text } from "./text.js";
import { holderSizes, THING_SIZES, thingDrawn } from "./things.js";
import { type PartsTotalLaid, totalPill, totalSize, totalTag } from "./three.js";
import { halfFigures, split, type TileLaid, tileCorner } from "./tiles.js";

type Seen = View<Scene, State, Move>;

/** The gap chosen for a tile of the box, or the slot of the circles for a number, by its ID. */
type Chosen = string;

/** How far outside a circle its ring stands where a supposition breaks it. */
const BREAK_OUT = 4;

export class CardsDrawing
  extends PanelDrawing<Scene, State, Move, Layout, Target, Chosen>
  implements Showings
{
  readonly #solver: HTMLElement;
  /** The answer the tutor shows, until clear or another scene. */
  #answer?: AnswerShown;
  readonly #layer = layerKeeper<State>();
  /**
   * The gap to stay chosen once the tile's move just played is shown: every other new state, an
   * undo or a reset among them, lets it go.
   */
  #keep?: string;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "cards");
    this.#solver = doc.createElement("p");
    this.#solver.className = "solver";
    this.#solver.hidden = true;
  }

  answer(shown: AnswerShown): void {
    this.#answer = shown;
    this.lay();
  }

  override clear(): void {
    this.#answer = undefined;
    super.clear();
  }

  // The solver's lines, under the line a screen reader hears.
  protected override below(): readonly HTMLElement[] {
    return [this.#solver];
  }

  protected laidOut(scene: Scene, width: number, hidden: readonly string[]): Layout {
    return layout(scene, width, hidden);
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    return panelParts(view.scene, view.state, l, this.lang, this.chosen);
  }

  protected override boxes(_view: Seen, l: Layout): ReadonlyMap<string, Box> {
    return partBoxes(l);
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return aimed(view.scene, l);
  }

  protected override holds(target: Target, p: Point): boolean {
    return holds(target, p);
  }

  // The tile's move just played keeps the gap chosen, which the new state let go.
  protected turned(scene: boolean): void {
    if (!scene && this.#keep !== undefined) this.chosen = this.#keep;
    this.#keep = undefined;
    if (scene) this.#answer = undefined;
  }

  // A child who taps a tile of the box before the gap, a number before the part, or one the rules
  // refuse, sees why.
  protected override refuses(scene: Scene): boolean {
    return scene.box.length > 0 || fills(scene);
  }

  // The words under the panel were said in the language before.
  protected override spoken(): void {
    this.refuse("");
  }

  // A tap off every target lets the gap go, and the words under the panel with it.
  protected override missed(): void {
    if (!this.letGo()) this.refuse("");
  }

  protected entered(view: Seen, _l: Layout, target: Target): void {
    this.#act(act(view.scene, view.state, this.chosen, target.id), fills(view.scene));
  }

  #play(move: Move): void {
    this.tell("", false);
    const taken = this.surface.play(move);
    if (!taken.ok) this.tell(refusal(taken.reason, this.lang), true);
  }

  // Does what a tap or Enter meant: plays its move, keeping the gap chosen where it says so, or
  // chooses the gap or lets it go, or says to tap the gap first, on the line under the panel too.
  #act(acted: Acted, circles: boolean): void {
    const said = text(this.lang);
    if (acted.gapFirst === true) {
      this.tell(circles ? said.partFirst : said.gapFirst, true);
      this.lay();
      return;
    }
    if (acted.move === undefined) {
      this.chosen = acted.gap ?? undefined;
      this.tell(this.chosen === undefined ? "" : circles ? said.partChosen : said.gapChosen, false);
      this.owed = true;
      this.lay();
      return;
    }
    this.#keep = acted.gap ?? undefined;
    this.#play(acted.move);
    this.#keep = undefined;
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const said = text(this.lang);
    const scene = view.scene;
    const marks = panelMarks(
      scene,
      view.lesson,
      this.#answer?.parts ?? [],
      this.highlights,
      cursor,
    );
    const lines = panelLines(
      scene,
      view.lesson,
      (layers) => this.#layer(view, view.state, layers),
      this.lang,
    );
    this.#solver.textContent = lines.join(" — ");
    this.#solver.hidden = lines.length === 0;
    const chosen = chosenOf(scene, view.state);
    const misses = missIds(scene.circles).length > 0;
    const shown = new Set(hintTagged(scene, l, this.highlights, chosen));
    return {
      label: said.panel,
      keys:
        scene.box.length > 0
          ? `${said.keys} ${said.keysTiles}`
          : fills(scene)
            ? `${said.keys} ${said.keysFill}${misses ? ` ${said.keysMiss}` : ""}`
            : misses
              ? `${said.keys} ${said.keysMiss}`
              : said.keys,
      figures: this.#panel(scene, view.state, chosen, shown, l, marks),
    };
  }

  // What the panel draws, back to front: the hairlines, the holders' backdrops, the headings, the
  // cards, each thing with its number, the options, the table with the answer's ticks and crosses,
  // the marks, and the tags of the cards chosen and shown over all.
  #panel(
    scene: Scene,
    state: State,
    chosen: ReadonlySet<string>,
    shown: ReadonlySet<string>,
    l: Layout,
    marks: readonly Mark[],
  ): SVGElement[] {
    const out: SVGElement[] = [];
    const tags: SVGElement[] = [];
    const said = text(this.lang);
    for (const rule of l.rules) {
      out.push(
        this.el("line", "rule", {
          x1: String(rule.from.x),
          y1: String(rule.from.y),
          x2: String(rule.to.x),
          y2: String(rule.to.y),
        }),
      );
    }
    if (l.circles !== null) out.push(this.#circles(scene, state, chosen, l.circles));
    out.push(...l.totals.map((total) => this.#partsTotal(scene, state, total, l)));
    for (const group of l.groups) {
      if (group.backdrop !== null && group.holder !== null) {
        const back = this.el("g", `holder ${group.holder}`, {});
        back.append(
          ...holderFigures(group.holder, group.backdrop, holderSizes(l.device)).map((d) =>
            this.figure(d),
          ),
        );
        out.push(back);
      }
      out.push(...group.heading.map((t) => this.#text(t)));
    }
    const cards = new Map(scene.groups.flatMap((g) => g.cards.map((c) => [c.id, c] as const)));
    const { numbers, faded } = numbersOf(scene, state);
    const corner = THING_SIZES[l.device].corner;
    const tiles = tilesShown(scene, state);
    for (const laid of l.cards) {
      const card = cards.get(laid.id);
      if (card === undefined) continue;
      const on = chosen.has(laid.id);
      if (laid.tile !== null) {
        out.push(this.#tile(laid, laid.tile, card, tiles, on, l.half));
        continue;
      }
      const g = this.el(
        "g",
        [
          "card",
          laid.picture === null ? "task" : "",
          laid.thing ? "thing-card" : "",
          laid.learn ? "learn" : "",
          laid.choosable ? "choosable" : "",
          on ? "chosen" : "",
          faded.has(laid.id) ? "faded" : "",
        ]
          .filter((c) => c !== "")
          .join(" "),
        {},
      );
      if (laid.thing) {
        // A thing: its face, its picture, its number in its corner, and a ring where chosen; no
        // tag, which would cover its neighbours.
        g.append(this.rect("face", laid.box, corner));
        if (laid.picture !== null) g.append(this.#thing(card, laid.picture));
        g.append(...laid.lines.map((t) => this.#text(t)));
        if (on) {
          const ring = markBox(laid.box, "ring", corner);
          g.append(this.rect("ring", ring, ring.r));
        }
        g.append(...this.#number(laid.box, numbers.get(laid.id), l));
        out.push(g);
        continue;
      }
      g.append(this.rect("face", laid.box, 14));
      if (laid.picture !== null && card.picture !== null) {
        // A thing among creatures or tasks keeps its picture, laid in a creature's square.
        g.append(this.#thing(card, laid.picture));
      } else if (laid.picture !== null) {
        const drawn = creature(scene, card);
        const art = this.el("svg", `creature ${drawn.colour}`, {
          x: String(laid.picture.x),
          y: String(laid.picture.y),
          width: String(laid.picture.side),
          height: String(laid.picture.side),
          viewBox: "0 0 100 100",
        });
        art.append(...drawn.shapes.map((shape) => this.#shape(shape)));
        g.append(art);
      }
      g.append(...laid.lines.map((t) => this.#text(t)));
      g.append(...this.#number(laid.box, numbers.get(laid.id), l));
      if (on) {
        const b = laid.box;
        const ring = markBox(b, "ring");
        g.append(this.rect("ring", ring, ring.r));
        tags.push(this.#tag("tag", chosenTag(b, said.chosenTag, l.device, l.width)));
      } else if (shown.has(laid.id)) {
        tags.push(this.#tag("tag hint", hintTag(laid.box, said.hint, l.device, l.width)));
      }
      out.push(g);
    }
    // The numbers of the answer the tutor shows, over the cards so that a card faded keeps its
    // number bright, each on a green pill over the number the state writes there, which it hides
    // until the next reply, as the tutor's showing does.
    const counted = new Map((this.#answer?.numbers ?? []).map(({ id, n }) => [id, n] as const));
    for (const laid of l.cards) {
      const n = counted.get(laid.id);
      if (n === undefined) continue;
      const badge = answerBadge(laid.box, n, numbers.get(laid.id), l.device);
      const g = this.el("g", "answer-number", {});
      g.append(
        this.rect("answer-pill", badge.box, badge.box.height / 2),
        this.#text({ ...badge.text, look: "answer-digits" }),
      );
      out.push(g);
    }
    if (l.numbers !== null) {
      for (const pill of l.numbers.pills) {
        const g = this.el("g", "option choosable", { "data-part": pill.id });
        g.append(
          this.rect("pill", pill.box, 14),
          this.#text({
            look: "option",
            text: String(pill.n),
            x: pill.box.x + pill.box.width / 2,
            y: pill.box.y + pill.box.height / 2,
            size: l.circles?.size.count ?? 18,
            anchor: "middle",
          }),
        );
        out.push(g);
      }
    }
    if (l.circles !== null) {
      out.push(...this.#regionsAnswer(l.circles, l, scene.circles?.miss ?? ""));
    }
    const answered = tilesAnswerLaid(scene, l, this.#answer);
    out.push(...this.#tilesAnswer(answered, l));
    for (const option of l.options) {
      const g = this.el(
        "g",
        `option${option.choosable ? " choosable" : ""}${chosen.has(option.id) ? " chosen" : ""}`,
        {},
      );
      g.append(this.rect("pill", option.box, 14), ...option.lines.map((t) => this.#text(t)));
      out.push(g);
    }
    const boxes = partBoxes(l);
    const table = l.table;
    if (table !== null) {
      const g = this.el("g", "table", {});
      // Each run of the table drawn has its sheet, band of headings, hairlines and frame of its
      // own, so a hidden column's room stays empty.
      const [ids] = table.spans;
      for (const span of table.spans) {
        g.append(
          this.rect("sheet", span, 10),
          this.rect("head", { ...span, height: table.head }, 0),
        );
      }
      if (ids !== undefined) g.append(this.rect("ids", { ...ids, width: table.first }, 0));
      for (const row of table.rows) {
        for (const span of table.spans) {
          g.append(
            this.el("line", "grid", {
              x1: String(span.x),
              y1: String(row.box.y),
              x2: String(span.x + span.width),
              y2: String(row.box.y),
            }),
          );
        }
        g.append(...row.lines.map((t) => this.#text(t)));
      }
      // A column's left edge is a hairline where it borders a column or the IDs, and its run's
      // frame where the room on its left is hidden.
      for (const column of table.columns) {
        if (!table.spans.some((span) => span.x === column.box.x)) {
          g.append(
            this.el("line", "grid", {
              x1: String(column.box.x),
              y1: String(table.box.y),
              x2: String(column.box.x),
              y2: String(table.box.y + table.box.height),
            }),
          );
        }
        g.append(...column.heading.map((t) => this.#text(t)));
      }
      for (const { id, fits: fit } of this.#answer?.cells ?? []) {
        const box = boxes.get(id);
        if (box === undefined) continue;
        const m = cellMark(box, fit);
        g.append(this.el("path", m.look, { d: m.d }));
      }
      for (const span of table.spans) g.append(this.rect("frame", span, 10));
      g.setAttribute("aria-label", said.table);
      out.push(g);
    }
    // A joint a tried tile breaks, its two halves unequal, ringed in red: a supposition's break,
    // never a verdict; none while the answer's tile hides the tried one.
    for (const joint of l.joints) {
      if (answered.tile !== null || tiles.tried?.rings.includes(joint.id) !== true) continue;
      const ring = markBox(joint.box, "ring", 4);
      out.push(this.rect("break", ring, ring.r));
    }
    // A thing's mark has its card's corners, a tile's, its halves' and its joints' a tile's.
    const tileParts = [
      ...l.cards
        .filter((c) => c.tile !== null)
        .flatMap((c) => [c.id, halfId(c.id, 1), halfId(c.id, 2)]),
      ...l.joints.map((j) => j.id),
    ];
    const small = new Map([
      // A circle's mark is round, as the circle is.
      ...(l.circles?.circles ?? []).map((c) => [c.id, c.radius] as const),
      ...l.cards.filter((c) => c.thing).map((c) => [c.id, corner] as const),
      ...tileParts.map((id) => [id, tileCorner(l.half)] as const),
    ]);
    const tileSet = new Set(tileParts);
    for (const mark of marks) {
      const box = boxes.get(mark.id);
      if (box === undefined) continue;
      const tiled = tileSet.has(mark.id);
      const m = markBox(box, mark.kind, small.get(mark.id) ?? 14, tiled);
      out.push(this.rect(`mark ${mark.kind}`, m, m.r));
    }
    out.push(...tags);
    return out;
  }

  // The circles, back to front: the box round them and its label, each part a tap chooses shaded
  // where chosen, the rings, their labels, and each total, count, "?" and slot with the number
  // filled in it, the slot chosen on the marks' violet; the counts supposed, dashed in their parts,
  // and each circle, or the box, they break ringed in red, a tag over its total saying what its
  // parts hold: a supposition's break, never a verdict.
  #circles(scene: Scene, state: State, chosen: ReadonlySet<string>, c: CirclesLaid): SVGElement {
    const g = this.el("g", "circles", {});
    const filled = filledOf(scene.circles, state.filled);
    if (c.outside !== null) {
      g.append(
        this.rect("outside", c.outside.box, 14),
        ...c.outside.label.map((t) => this.#text(t)),
      );
    }
    for (const region of c.regions) {
      if (!scene.choosable.includes(region.id)) continue;
      const on = chosen.has(region.id);
      g.append(
        this.el("path", `region choosable${on ? " chosen" : ""}`, {
          d: region.path,
          "fill-rule": "evenodd",
          "data-part": region.id,
        }),
      );
    }
    for (const circle of c.circles) {
      g.append(
        this.el("circle", `ring-${circle.id}`, {
          cx: String(circle.centre.x),
          cy: String(circle.centre.y),
          r: String(circle.radius),
        }),
        ...circle.label.map((t) => this.#text(t)),
      );
    }
    // The box's total, never a slot, is no part of its own: it has no ID.
    const slot = (id: string | null, total: TotalLaid) => {
      const n = id === null ? undefined : filled.get(id);
      const fillable = total.slot;
      const picked = this.chosen === id;
      const s = this.el(
        "g",
        ["slot", fillable ? "fill" : "", picked ? "picked" : ""].filter((x) => x !== "").join(" "),
        id === null ? {} : { "data-part": id },
      );
      if (fillable) s.append(this.rect("slot-face", total.box, 8));
      if (picked) s.append(this.rect("pick", total.box, 8));
      const shows = n ?? total.shows;
      if (shows !== null) {
        s.append(
          this.#text({
            look: n === undefined ? "count" : "count filled",
            text: String(shows),
            x: total.box.x + total.box.width / 2,
            y: total.box.y + total.box.height / 2,
            size: fillable ? countSize(shows, c.size.count) : c.size.count,
            anchor: "middle",
          }),
        );
      }
      if (picked) {
        const ring = markBox(total.box, "ring", 8);
        s.append(this.rect("pick-ring", ring, ring.r));
      }
      return s;
    };
    if (c.outside?.total != null) g.append(slot(null, c.outside.total));
    for (const circle of c.circles)
      if (circle.total !== null) g.append(slot(circle.id, circle.total));
    const misses = missesOf(scene, state);
    for (const { miss } of c.circles) {
      if (miss !== null) g.append(this.#miss(miss, scene.circles?.miss ?? "", misses.get(miss.id)));
    }
    // Under the counts of the tutor's answer the supposition is not drawn, nor what it breaks.
    const answered = (this.#answer?.regions ?? []).length > 0;
    const way = answered ? null : wayOf(scene.circles, state.supposed);
    for (const region of c.regions) {
      const count = way?.[region.id];
      if (count !== undefined) {
        const box = countBox(region, c.size);
        const s = this.el("g", "supposed", { "data-part": region.id });
        s.append(
          this.rect("supposed-face", box, 8),
          this.#text({
            look: "count",
            text: String(count),
            x: box.x + box.width / 2,
            y: box.y + box.height / 2,
            size: countSize(count, c.size.count),
            anchor: "middle",
          }),
        );
        g.append(s);
      } else if (region.written !== null) g.append(slot(region.id, region.written));
    }
    const said = text(this.lang);
    for (const broken of brokenBy(scene, way)) {
      // A total of parts is ringed where it lies, under the circles.
      const id = broken.id;
      if (id !== "outside" && !c.circles.some((one) => one.id === id)) continue;
      const circle = c.circles.find((one) => one.id === broken.id);
      const tag = brokenTag(
        c,
        { id: id as CircleId | "outside" },
        said.holds(broken.holds, broken.total),
      );
      const b = this.el("g", "broken", { "data-part": broken.id });
      b.append(
        circle === undefined
          ? this.rect("break", c.box, 14)
          : this.el("circle", "break", {
              cx: String(circle.centre.x),
              cy: String(circle.centre.y),
              r: String(circle.radius + BREAK_OUT),
            }),
        this.rect("broken-tag", tag.box, tag.box.height / 2),
        this.#text(tag.text),
      );
      g.append(b);
    }
    return g;
  }

  // How many are outside a circle, by its name: a dashed pill to tap with a "?", then the number
  // written, with no frame, since a second tap does nothing.
  #miss(laid: MissLaid, words: string, n: number | undefined): SVGElement {
    const g = this.el("g", n === undefined ? "miss" : "miss written", { "data-part": laid.id });
    g.append(
      this.rect("miss-face", laid.box, laid.box.height / 2),
      this.#text({
        look: "miss-words",
        text: missWords(words, n ?? "?"),
        x: laid.box.x + laid.box.width / 2,
        y: laid.box.y + laid.box.height / 2,
        size: laid.size,
        anchor: "middle",
      }),
    );
    return g;
  }

  // A total of some parts together under the circles: its words and its number or "?", ringed in
  // the break's red where a supposition breaks it, a tag over the number saying what its parts
  // hold.
  #partsTotal(scene: Scene, state: State, laid: PartsTotalLaid, l: Layout): SVGElement {
    const g = this.el("g", "parts-total", { "data-part": laid.id });
    const { box, shows } = laid.total;
    g.append(
      ...laid.label.map((t) => this.#text(t)),
      this.#text({
        look: "count",
        text: String(shows),
        x: box.x,
        y: box.y + box.height / 2,
        size: totalSize(l.device),
        anchor: "start",
      }),
    );
    const answered = (this.#answer?.regions ?? []).length > 0;
    const way = answered ? null : wayOf(scene.circles, state.supposed);
    const broken = brokenBy(scene, way).find((one) => one.id === laid.id);
    if (broken !== undefined) {
      const tag = totalTag(laid, text(this.lang).holds(broken.holds, broken.total), l.device);
      const b = this.el("g", "broken", {});
      b.append(
        this.rect("break", laid.box, 8),
        this.rect("broken-tag", tag.box, tag.box.height / 2),
        this.#text(tag.text),
      );
      g.append(b);
    }
    return g;
  }

  // The counts the tutor's answer finds in the parts of the circles and their totals, in the
  // solver's green over the slot or the "?" there, until the next reply.
  #regionsAnswer(c: CirclesLaid, l: Layout, words: string): SVGElement[] {
    const boxes = new Map<string, Box>([
      ...(c.outside?.total == null ? [] : [["outside", c.outside.total.box] as const]),
      ...c.circles.flatMap((circle) =>
        circle.total === null ? [] : [[circle.id, circle.total.box] as const],
      ),
      ...c.regions.map((region) => [region.id, region.written?.box ?? region.box] as const),
    ]);
    const ofParts = new Map(l.totals.map((total) => [total.id, total] as const));
    const misses = new Map(
      c.circles.flatMap(({ miss }) => (miss === null ? [] : [[miss.id, miss] as const])),
    );
    return (this.#answer?.regions ?? []).flatMap(({ id, n }) => {
      const miss = misses.get(id);
      if (miss !== undefined) {
        const g = this.#miss(miss, words, n);
        g.setAttribute("class", "miss answer");
        return [g];
      }
      const total = ofParts.get(id);
      const box = total === undefined ? boxes.get(id) : totalPill(total, n, l.device);
      if (box === undefined) return [];
      const g = this.el("g", "answer-number", {});
      const pill = {
        x: box.x + box.width / 2 - Math.max(box.width, 24) / 2,
        y: box.y + box.height / 2 - Math.min(14, box.height / 2),
        width: Math.max(box.width, 24),
        height: Math.min(28, box.height),
      };
      g.append(
        this.rect("answer-pill", pill, 14),
        this.#text({
          look: "answer-digits",
          text: String(n),
          x: pill.x + pill.width / 2,
          y: pill.y + pill.height / 2,
          size: total !== undefined ? totalSize(l.device) : countSize(n, c.size.count),
          anchor: "middle",
        }),
      );
      return [g];
    });
  }

  // A domino tile where it lies: its face, the hairline across it between its halves and each
  // half's dots, a "?" or a cloud, as the state shows them. A gap is two dashed halves with a "?"
  // in each, the tile laid in it drawn whole in its place, a tile tried there faded over it; the
  // gap chosen for a tile of the box on the marks' violet; a tile of the box laid in a gap faded
  // in its own place; the tile chosen ringed in blue, with no tag.
  #tile(
    laid: LaidCard,
    tile: TileLaid,
    card: Card,
    tiles: TilesShown,
    chosen: boolean,
    half: number,
  ): SVGElement {
    const corner = tileCorner(half);
    const gap = isGap(card);
    const picked = this.chosen === laid.id;
    const g = this.el(
      "g",
      [
        "card",
        "tile",
        gap ? "gap" : "",
        laid.choosable ? "choosable" : "",
        chosen ? "chosen" : "",
        picked ? "picked" : "",
        tiles.faded.has(laid.id) ? "faded" : "",
      ]
        .filter((c) => c !== "")
        .join(" "),
      { "data-part": laid.id },
    );
    if (picked) g.append(this.rect("pick", tile.box, corner));
    const shown = tiles.halves.get(laid.id) ?? ["?", "?"];
    const whole = (className: string, halves: readonly [Half, Half]): SVGElement => {
      const t = this.el("g", className, {});
      const cut = split(tile.halves);
      t.append(
        this.rect("face", tile.box, corner),
        this.el("line", "split", {
          x1: String(cut.from.x),
          y1: String(cut.from.y),
          x2: String(cut.to.x),
          y2: String(cut.to.y),
        }),
        ...tile.halves.flatMap((box, i) =>
          halfFigures(halves[i] as Half, box).map((d) => this.figure(d)),
        ),
      );
      return t;
    };
    if (gap && tiles.laid.has(laid.id)) {
      g.append(whole("body", shown));
    } else if (gap) {
      g.append(...tile.halves.flatMap((box) => halfFigures("?", box).map((d) => this.figure(d))));
      if (tiles.tried?.gap === laid.id) g.append(whole("body tried", shown));
    } else {
      g.append(whole("body", shown));
    }
    g.append(...laid.lines.map((t) => this.#text(t)));
    if (chosen) {
      const ring = markBox(tile.box, "ring", corner);
      g.append(this.rect("ring", ring, ring.r));
    }
    if (picked) {
      const ring = markBox(tile.box, "ring", corner);
      g.append(this.rect("pick-ring", ring, ring.r));
    }
    return g;
  }

  // The answer of a goal of tiles the tutor shows, in the solver's green over what the state lays
  // there, until the next reply: the tile that fills the gap whole in the gap's box, and the dots
  // of a hidden half on a ground that hides its "?" or its cloud.
  #tilesAnswer(shown: TilesAnswerLaid, l: Layout): SVGElement[] {
    const green = (half: Half, box: Box) =>
      halfFigures(half, box).map((d) => this.figure({ ...d, look: "answer-pip" }));
    const out: SVGElement[] = [];
    const tile = shown.tile;
    if (tile !== null) {
      const g = this.el("g", "answer-tile", {});
      const cut = split(tile.halves);
      g.append(
        this.rect("answer-face", tile.box, tileCorner(l.half)),
        this.el("line", "answer-split", {
          x1: String(cut.from.x),
          y1: String(cut.from.y),
          x2: String(cut.to.x),
          y2: String(cut.to.y),
        }),
        ...tile.halves.flatMap((box, i) => green(tile.shows[i] as Half, box)),
      );
      out.push(g);
    }
    for (const { box, dots } of shown.halves) {
      const g = this.el("g", "answer-half", {});
      const inset = 1.5;
      g.append(
        this.rect(
          "answer-ground",
          {
            x: box.x + inset,
            y: box.y + inset,
            width: box.width - 2 * inset,
            height: box.height - 2 * inset,
          },
          tileCorner(l.half) / 2,
        ),
        ...green(dots, box),
      );
      out.push(g);
    }
    return out;
  }

  #tag(className: string, tag: { readonly box: Box; readonly text: Text }): SVGElement {
    const t = this.el("g", className, {});
    t.append(this.rect("pill", tag.box, tag.box.height / 2), this.#text(tag.text));
    return t;
  }

  // A thing's picture of the line's set in its square, as the line draws it.
  #thing(
    card: Card,
    square: { readonly x: number; readonly y: number; readonly side: number },
  ): SVGElement {
    const art = this.el("g", "thing", {
      transform: placed(
        { x: square.x + square.side / 2, y: square.y + square.side / 2 },
        square.side,
      ),
    });
    art.append(...thingDrawn(card).map((d) => this.figure(d)));
    return art;
  }

  // The number a state writes on a card, on its pill in the card's top right corner; none where
  // it writes none.
  #number(box: Box, n: number | undefined, l: Layout): SVGElement[] {
    if (n === undefined) return [];
    const badge = numberBadge(box, n, l.device);
    return [this.rect("number-pill", badge.box, badge.box.height / 2), this.#text(badge.text)];
  }

  #shape(shape: Shape): SVGElement {
    if (shape.shape === "ellipse") {
      return this.el("ellipse", shape.look, {
        cx: String(shape.cx),
        cy: String(shape.cy),
        rx: String(shape.rx),
        ry: String(shape.ry),
      });
    }
    if (shape.shape === "rect") {
      return this.rect(shape.look, shape, shape.r);
    }
    return this.el("path", shape.look, { d: shape.d });
  }

  #text(t: Text): SVGElement {
    const element = this.el("text", t.look, {
      x: String(t.x),
      y: String(t.y),
      "font-size": String(t.size),
      "text-anchor": t.anchor,
      "dominant-baseline": "central",
    });
    element.textContent = t.text;
    if (t.room !== undefined) element.dataset.room = String(t.room);
    return element;
  }
}

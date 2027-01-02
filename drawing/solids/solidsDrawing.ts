// The panel of solids as SVG in the widget's document: the building in depth, the dice, a die on
// its track, a tower of dice, a block of cubes, whole or sawn apart, or a net and the cube it folds
// into, the buttons that make a move, the views and the plan beside them, and the row of options;
// what the state paints — the eye, the squares painted, the cubes put on, the numbers written, a
// supposition's dots and rings —; the thing chosen and the marks of a lesson's step, the tutor's
// highlights and the keys' cursor over the panel; the solver's showings the tutor asks for, until
// another version is laid; the learner's taps and keys as moves, and why a tap on the plan or a
// wall wrote nothing, on a line under the panel. Where each figure lies, what the state paints and
// what a touch means is worked out in layout.ts, showing.ts, answer.ts and gesture.ts; the
// document, its touch, keys and camera are the panel's every kind shares, panelDrawing.ts; this
// module lays what is the kind's own.
import { offPart } from "../../kinds/solids/build.js";
import {
  flatPart,
  type Laying,
  layingPart,
  layings,
  sidesPart,
  squaresPart,
  wayPart,
} from "../../kinds/solids/cuboid.js";
import { inSight, inView, sidePart } from "../../kinds/solids/dice.js";
import { type Move, type Scene, type State, squareOf } from "../../kinds/solids/kind.js";
import { layOffPart, layPart } from "../../kinds/solids/pair.js";
import { rollBackPart, rollPart, trackSquare } from "../../kinds/solids/track.js";
import type { Change, Surface, View } from "../../shell/widget.js";
import type { Point } from "../frame.js";
import { lessonStep, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { joined, markBox, type Showing, type Showings, showingMarks } from "./answer.js";
import { polygon } from "./building.js";
import { buttonsOf, faceRoom } from "./buttons.js";
import { holds, refusesTap, type Target, tapOn, tapRefused, targets } from "./gesture.js";
import { type Layout, layout } from "./layout.js";
import { inPanel, panelMarks, type Shown, shown } from "./showing.js";
import { panelLabel, said, tapSaid } from "./text.js";
import { covers } from "./track.js";

type Seen = View<Scene, State, Move>;

/**
 * The square of the plan chosen, by its tower's part, or, where a learner builds, the button that
 * has a tap take a cube off, while it is pressed.
 */
type Chosen = string;

export class SolidsDrawing
  extends ShowingPanelDrawing<Scene, State, Move, Layout, Target, Chosen, Showing>
  implements Showings
{
  /** The target the keys' cursor stood on before the view now being shown. */
  #under: Target | undefined;
  /** The pair of a box's faces in sight before the view now being shown. */
  #pair: Laying | undefined;
  /** Whether the view now being shown is of the step that stood, its cubes taken off by a tap. */
  #off = false;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "solids", joined);
  }

  // The labels and the words of the box are the interface's: the panel is laid in the language.
  protected laidOut(
    scene: Scene,
    width: number,
    hidden: readonly string[],
    hosted: boolean,
  ): Layout {
    return layout(scene, width, this.lang, hidden, hosted);
  }

  // The pairs of a box's faces are buttons too, which carry their numbers with them.
  protected override buttons(scene: Scene): readonly string[] {
    const own = buttonsOf(scene);
    if (scene.cuboid?.flat !== true) return own;
    const pairs = layings.flatMap((of) => [layingPart(of), sidesPart(of), squaresPart(of)]);
    return [...own, flatPart, ...pairs];
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    return this.#shown(view, l).parts;
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return targets(view.scene, l, view.state);
  }

  // A cut and a layer take a touch on their faces in sight, where their boxes overlap.
  protected override holds(target: Target, p: Point): boolean {
    return holds(target, p);
  }

  // The cursor is held by its part, not its place: a roll may change how many buttons stand before it.
  override show(view: Seen, change: Change<Move>): void {
    this.#under = this.aimed;
    this.#pair = this.view?.state.shown ?? undefined;
    this.#off =
      this.chosen === offPart && lessonStep(view.lesson) === lessonStep(this.view?.lesson);
    super.show(view, change);
    this.#under = undefined;
    this.#pair = undefined;
    this.#off = false;
  }

  // A new scene, and every new state — the tap that wrote on the square, an undo, the tutor's
  // move —, takes the solver's showing away, which lies over the state. A state leaves the keys'
  // cursor on the target it stood on; at an end of a track or with the last layer of bricks laid or
  // taken off, whose button is dead, it goes to the other one, and with the last two faces laid
  // back, when no line can be drawn, to their pair, or Enter pressed again would choose a thing of
  // the box.
  protected turned(scene: boolean, state: boolean): void {
    if (state) this.unshown();
    // A new state lets a square chosen go, but a learner takes cubes off until the button is let go,
    // an undo or the tutor's move between two taps or none.
    if (!scene && this.#off) this.chosen = offPart;
    const under = this.#under;
    if (scene || under === undefined) return;
    const other = {
      [rollPart]: rollBackPart,
      [rollBackPart]: rollPart,
      [layPart]: layOffPart,
      [layOffPart]: layPart,
      ...(this.#pair === undefined ? {} : { [wayPart]: layingPart(this.#pair) }),
    }[under.id];
    if (other !== undefined) this.refocus(other);
    this.refocus(under.id);
  }

  protected override spoken(): void {
    this.relay();
    this.owed = true;
  }

  // What the panel lays for a view, the square chosen and the solver's showing with it: a showing
  // made for another version than the one laid shows nothing of the state on screen.
  #shown(view: Seen, l: Layout): Shown {
    return shown(view.scene, view.state, l, this.lang, this.chosen ?? null, this.showing(view));
  }

  // A tap on a target: its move played, or the square it chooses and what the panel says of it.
  protected entered(view: Seen, _l: Layout, target: Target): void {
    const square = this.chosen ?? null;
    const next = tapOn(view.scene, target, square);
    // The square chosen is in its part's look, so the host is told the parts again.
    if (next.square !== square) this.owed = true;
    this.chosen = next.square ?? undefined;
    const taken = next.move === undefined ? undefined : this.surface.play(next.move);
    const l = this.layout;
    const parts = l === undefined ? [] : this.#shown(this.view ?? view, l).parts;
    const label = parts.find((p) => p.id === `plan-${next.square ?? ""}`)?.label ?? "";
    const refused = taken === undefined || taken.ok ? null : taken.reason;
    this.tell(tapSaid(next, label, refused, this.lang), tapRefused(next, refused));
    this.lay();
  }

  // A child who taps a card too high for any tower, or a card before a square, sees why.
  protected override refuses(scene: Scene): boolean {
    return refusesTap(scene);
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const w = said(this.lang);
    const now = this.#shown(view, l);
    const showing = this.showing(view);
    const marks = [
      ...(showing === undefined ? [] : showingMarks(showing)),
      ...panelMarks(view.state, view.lesson, this.highlights, cursor),
    ];
    // A mark on a cut, a layer or a cube of a block, on a face of a die in depth or on a square of a
    // track runs along its faces in sight: a ring round its box would hold what is beside it too. On
    // a whole block, round a cube, small among edges like its own, and round a painted layer, and on
    // a die and its track the mark lies on a ground, or paint and edges would drown it; sawn apart,
    // where the ground would cover the painted sides, and beside the rings of a supposition, which it
    // would cover, on none. A square a die covers keeps the ring round its box, as its edges would
    // run over the die's dots. Every ground lies under every mark, and a second mark of one part has
    // its dashes in the first one's gaps.
    const paint = view.scene.block?.paint !== undefined;
    const { track } = view.scene;
    const stood = squareOf(view.state);
    const dice = view.state.supposed && "top" in view.state.supposed ? [stood, stood + 1] : [stood];
    const clear = (square: number) =>
      track !== null && !dice.some((on) => covers(track, on, square));
    const rung = now.figures.some((f) => f.look === "ring");
    const faces = new Set([
      ...(track?.squares.flatMap((_, i) => (clear(i + 1) ? [trackSquare(i + 1)] : [])) ?? []),
      ...view.scene.dice.filter(inView).flatMap((die) => inSight.map((f) => sidePart(die.id, f))),
    ]);
    const grounded = (id: string) =>
      (faces.has(id) && !rung) ||
      (view.state.sawn !== true && (id.startsWith("cube-") || (paint && id.startsWith("layer-"))));
    const between = (id: string, at: number) =>
      marks.findIndex((mark) => mark.id === id) < at ? " between" : "";
    const along = new Map(
      now.parts.flatMap((p) =>
        (faces.has(p.id) || /^(cut|layer|cube)-/.test(p.id)) && p.outline !== undefined
          ? [[p.id, p.outline] as const]
          : [],
      ),
    );
    const boxes = new Map(
      now.parts.flatMap((p) => (along.has(p.id) ? [] : [[p.id, p.box] as const])),
    );
    return {
      label: panelLabel(view.scene, this.lang),
      keys: w.keys,
      figures: [
        ...now.figures.map((f) => {
          if (f.el === "stamp") return this.stamp(f);
          return f.el === "text" && f.look.startsWith("button-face")
            ? this.roomed(f, faceRoom(l.buttons, f.x, l.sizes))
            : this.figure(f);
        }),
        ...[...new Set(marks.map(({ id }) => id).filter(grounded))].flatMap((id) =>
          (along.get(id) ?? []).map((face) => this.figure(polygon("mark-ground", face))),
        ),
        ...marks.flatMap(({ id, kind }, at) =>
          (along.get(id) ?? []).map((face) =>
            this.figure(polygon(`mark ${kind}${between(id, at)}`, face)),
          ),
        ),
        ...this.marked(marks, boxes, (mark, box) => inPanel(markBox(mark.id, box, mark.kind), l)),
      ],
    };
  }
}

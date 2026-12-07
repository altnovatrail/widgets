// The panel of cipher as SVG in the widget's document: the key's lines, each its code's signs, an
// "=" and its value in a cell; the note's codes, a smudged sign a grey blot, and the row of slots
// under them; the word's letters and the row of slots under them; Pip's box of words in pills or
// strips in cells. What the state lays over them — a slot's value or code, a fork's supposition
// faded with its ring, the thing chosen ringed —; the marks over all — the slot chosen, a lesson's
// parts and its next tap, the tutor's highlights and the keys' cursor —; and the learner's taps and
// keys as moves. Nothing moves: every part has its place whatever the state. What lies where, what
// a state lays and what a touch means are worked out in layout.ts, shown.ts and gesture.ts; the
// document, its touch, keys and camera are the panel's every kind shares, panelDrawing.ts; this
// module lays what is the kind's own.
import type { Move, Scene, State } from "../../kinds/cipher/kind.js";
import { type Supposition, supposition } from "../../kinds/cipher/suppose.js";
import type { Surface, View } from "../../shell/widget.js";
import type { StagePart } from "../panel.js";
import { type Laid, PanelDrawing } from "../panelDrawing.js";
import { markRound, panelMarks, type Target, tapOn, tapSaid, targets } from "./gesture.js";
import { type Layout, layout } from "./layout.js";
import { partsOf, shownFigures } from "./shown.js";
import { said } from "./text.js";

type Seen = View<Scene, State, Move>;

/** The slot chosen, by its part. */
type Chosen = string;

export class CipherDrawing extends PanelDrawing<Scene, State, Move, Layout, Target, Chosen> {
  /** The supposition of the state last laid, worked out once for it. */
  #supposed?: { readonly scene: Scene; readonly state: State; readonly laid: Supposition | null };

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "cipher");
  }

  protected laidOut(scene: Scene, width: number): Layout {
    return layout(scene, width);
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    return partsOf(l, view.scene, view.state, this.lang, this.#supposition(view));
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return targets(l, view.scene);
  }

  // The layout is the scene's and the width's alone: a new state keeps every part where it stands.
  protected turned(): void {
    // Nothing the kind holds of its own.
  }

  // The parts' labels are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  // A tap on a target: its move played, or the slot it chooses or lets go, and what the panel says
  // of it. No target's move is one the rules refuse; a tap the shell refuses, as on a widget
  // failed, says nothing of a move and keeps the slot chosen.
  protected entered(view: Seen, l: Layout, target: Target): void {
    const tap = tapOn(target, this.chosen ?? null);
    const played = tap.move === undefined ? true : this.surface.play(tap.move).ok;
    if (played) this.chosen = tap.slot ?? undefined;
    const now = this.view ?? view;
    this.say(tapSaid(tap, target, this.shown(now, this.layout ?? l), played, this.lang));
    this.lay();
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const words = said(this.lang);
    const state = shownFigures(l, view.scene, view.state, this.#supposition(view));
    const boxes = new Map(this.shown(view, l).map((part) => [part.id, part.box] as const));
    const marks = panelMarks(this.chosen ?? null, view.lesson, this.highlights, cursor);
    return {
      label: words.panel,
      keys: words.keys,
      figures: [
        ...l.figures.map((drawn) => this.figure(drawn)),
        ...l.stamps.map((stamp) => this.stamp(stamp)),
        ...state.figures.map((drawn) => this.figure(drawn)),
        ...state.stamps.map((stamp) => this.stamp(stamp)),
        ...this.marked(marks, boxes, (mark, box) => markRound(mark, box, l)),
      ],
    };
  }

  // The supposition a view's state lays, worked out once for each state: the core forces it.
  #supposition(view: Seen): Supposition | null {
    let kept = this.#supposed;
    if (kept === undefined || kept.scene !== view.scene || kept.state !== view.state) {
      kept = { scene: view.scene, state: view.state, laid: supposition(view.scene, view.state) };
      this.#supposed = kept;
    }
    return kept.laid;
  }
}

// The panel of cipher as SVG in the widget's document: the key's lines, each its code's signs, an
// "=" and its value in a cell; the note's codes, a smudged sign a grey blot, and the row of slots
// under them; the word's letters and the row of slots under them; the row of options of words in pills or
// strips in cells, lettered on a task. What the state lays over them — a slot's value or code, a fork's supposition
// faded with its ring, the thing chosen ringed —; the solver's showings the tutor calls — the
// lookup's pairs ringed with their badges, the answer laid under the codes and letters and its
// thing framed —; the marks over all — the slot chosen, a lesson's parts and its next tap, the
// tutor's highlights and the keys' cursor —; and the learner's taps and keys as moves. Nothing
// moves: every part has its place whatever the state. What lies where, what a state and a showing
// lay and what a touch means are worked out in layout.ts, shown.ts, showings.ts and gesture.ts; the
// document, its touch, keys and camera are the panel's every kind shares, panelDrawing.ts; this
// module lays what is the kind's own.
import type { Move, Scene, State } from "../../kinds/cipher/kind.js";
import { type Supposition, supposition } from "../../kinds/cipher/suppose.js";
import type { Surface, View } from "../../shell/widget.js";
import type { StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { markRound, panelMarks, type Target, tapBar, tapOn, tapSaid, targets } from "./gesture.js";
import { type Layout, layout } from "./layout.js";
import { covers, joined, laidLines, type Showing, shownLaid, shownSaid } from "./showings.js";
import { partsOf, shownFigures, underName } from "./shown.js";
import { said } from "./text.js";

type Seen = View<Scene, State, Move>;

/** The slot chosen, by its part. */
type Chosen = string;

export class CipherDrawing extends ShowingPanelDrawing<
  Scene,
  State,
  Move,
  Layout,
  Target,
  Chosen,
  Showing
> {
  /** The supposition of the state last laid, worked out once for it. */
  #supposed?: { readonly scene: Scene; readonly state: State; readonly laid: Supposition | null };

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "cipher", joined);
  }

  // A task's answers name a strip by its letter; a lesson's step has the strip itself tapped.
  protected laidOut(scene: Scene, width: number, hidden: readonly string[]): Layout {
    return layout(scene, width, hidden, this.view?.lesson === undefined);
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    const parts = partsOf(l, view.scene, view.state, this.lang, this.#laid(view));
    return shownSaid(parts, this.showing(view), this.lang, underName(view.scene, this.lang));
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return targets(l, view.scene);
  }

  // The layout is the scene's and the width's alone: a new state keeps every part where it stands.
  // A new scene takes the tutor's showings away.
  protected turned(scene: boolean): void {
    if (scene) this.unshown();
  }

  // The parts' labels are the interface's, and so are the words under the panel, said in the
  // language before; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
    this.unsay();
  }

  // A child who taps a line of the key, or a thing of a box that takes no tap, before a slot sees
  // why nothing came: the line under the panel keeps its room on a scene of slots, beside which
  // alone a box takes no tap, so nothing jumps.
  protected override refuses(scene: Scene): boolean {
    return scene.read || scene.write;
  }

  // A touch off every target takes the words under the panel away, as every tap does, and keeps
  // the slot chosen and what a screen reader heard.
  protected override missed(): void {
    this.unsay();
  }

  // A tap on a target: its move played, or the slot it chooses or lets go, and what the panel says
  // of it, to a screen reader and, where nothing came of it, on the line under the panel. No
  // target's move is one the rules refuse; a tap the shell refuses, as on a widget failed, says
  // nothing of a move and keeps the slot chosen.
  protected entered(view: Seen, l: Layout, target: Target): void {
    const tap = tapOn(target, this.chosen ?? null);
    const played = tap.move === undefined ? true : this.surface.play(tap.move).ok;
    if (played) this.chosen = tap.slot ?? undefined;
    const now = this.view ?? view;
    this.refuse(tapBar(tap, this.lang));
    this.say(tapSaid(tap, target, this.shown(now, this.layout ?? l), played, this.lang));
    this.lay();
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const words = said(this.lang);
    const showing = this.showing(view);
    const told = shownLaid(l, showing);
    const state = shownFigures(l, view.scene, view.state, this.#laid(view), laidLines(showing));
    const boxes = new Map(this.shown(view, l).map((part) => [part.id, part.box] as const));
    const marks = [
      ...told.marks,
      ...panelMarks(this.chosen ?? null, view.lesson, this.highlights, cursor),
    ];
    return {
      label: words.panel,
      keys: words.keys,
      figures: [
        ...l.figures.map((drawn) => this.figure(drawn)),
        ...l.stamps.map((stamp) => this.stamp(stamp)),
        ...state.figures.map((drawn) => this.figure(drawn)),
        ...state.stamps.map((stamp) => this.stamp(stamp)),
        ...told.figures.map((drawn) => this.figure(drawn)),
        ...this.marked(marks, boxes, (mark, box) => markRound(mark, box, l)),
      ],
    };
  }

  // The supposition the panel lays: none where the tutor's answer lays its letters under the note.
  #laid(view: Seen): Supposition | null {
    return covers(this.showing(view)) ? null : this.#supposition(view);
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

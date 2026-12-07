// The panel of sums as SVG in the widget's document: a wall's bricks or a magic figure's circles,
// lines and tags, and Pip's box with its caption and cards; what the state lays over them — the
// numbers put there, a fork's supposition faded, a pool's spent cards faded, the card chosen on its
// disc —; the solver's showings the tutor calls — the steps and the answer —; the marks over them —
// the rings of a showing, the part a supposition breaks at, the place chosen, a lesson's parts and
// its next tap, the tutor's highlights and the keys' cursor —; and the learner's taps and keys as
// moves. A target lays its room alone until its own layout comes. What lies where, what a state and
// a showing lay and what a touch means are worked out in layout.ts, shown.ts, showings.ts,
// gesture.ts and marks.ts; the
// document, its touch, keys and camera are the panel's every kind shares, panelDrawing.ts; this
// module lays what is the kind's own.
import type { Move, Scene, State } from "../../kinds/sums/kind.js";
import { type Supposition, supposition } from "../../kinds/sums/suppose.js";
import type { Surface, View } from "../../shell/widget.js";
import type { StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import {
  chosenAfter,
  mayRefuse,
  refusalOf,
  type Target,
  tapOn,
  tapSaid,
  targets,
} from "./gesture.js";
import { type Layout, panelLayout } from "./layout.js";
import { markShape, panelMarks } from "./marks.js";
import { joined, type Showing, shownLaid, shownSaid } from "./showings.js";
import { partsOf, shownFigures } from "./shown.js";
import { boxLabel, said } from "./text.js";

type Seen = View<Scene, State, Move>;

/** The place to fill chosen, by its part. */
type Chosen = string;

export class SumsDrawing extends ShowingPanelDrawing<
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
    super(doc, surface, "sums", joined);
  }

  protected laidOut(scene: Scene, width: number): Layout {
    return panelLayout(scene, width);
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    const parts = partsOf(l, view.scene, view.state, this.lang, this.#supposition(view));
    return shownSaid(parts, this.showing(view), this.lang);
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return targets(l, view.scene);
  }

  // A scene with a pool keeps the line under the panel for the one tap the rules may refuse.
  protected override refuses(scene: Scene): boolean {
    return mayRefuse(scene);
  }

  // The panel is laid out by its scene and width alone: a new state moves nothing. A new scene
  // takes the tutor's showings away.
  protected turned(scene: boolean): void {
    if (scene) this.unshown();
  }

  // The labels are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  // A tap on a target: its move played, or the place it chooses or lets go, and what the panel says
  // of it — on the line under the panel too, where the rules refused it.
  protected entered(view: Seen, l: Layout, target: Target): void {
    const before = this.chosen ?? null;
    const tap = tapOn(target, before);
    const taken = tap.move === undefined ? undefined : this.surface.play(tap.move);
    const refused = refusalOf(taken);
    this.chosen = chosenAfter(tap, before, refused) ?? undefined;
    const now = this.view ?? view;
    const words = tapSaid(tap, target, this.shown(now, this.layout ?? l), refused, this.lang);
    if (refused === undefined) this.say(words);
    else this.refuse(words);
    this.lay();
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const words = said(this.lang);
    const laid = this.#supposition(view);
    const showing = shownLaid(l, this.showing(view));
    const state = shownFigures(l, view.scene, view.state, laid, this.showing(view)?.numbers);
    const parts = new Map(this.shown(view, l).map((part) => [part.id, part] as const));
    const marks = [
      ...showing.marks,
      ...panelMarks(laid, this.chosen ?? null, view.lesson, this.highlights, cursor),
    ];
    return {
      label: words.panel[l.form] ?? "",
      keys: words.keys,
      figures: [
        ...l.figures.map((drawn) => this.figure(drawn)),
        ...(l.box === null ? [] : [this.caption("caption", l.box.caption, boxLabel(this.lang))]),
        // The disc of the card chosen under its card.
        ...state.figures.map((drawn) => this.figure(drawn)),
        ...state.stamps.map((stamp) => this.stamp(stamp)),
        ...showing.figures.map((drawn) => this.figure(drawn)),
        ...marks.flatMap((mark) => {
          const part = parts.get(mark.id);
          if (part === undefined) return [];
          const shape = markShape(mark, part, l);
          if ("rect" in shape) return [this.rect(`mark ${mark.kind}`, shape.rect, shape.rect.r)];
          const points = shape.polygon.map((p) => `${p.x} ${p.y}`).join(" ");
          return [this.el("polygon", `mark ${mark.kind}`, { points })];
        }),
      ],
    };
  }

  // The supposition a view's state lays, worked out once for each state: the core forces it.
  #supposition(view: Seen): Supposition | null {
    let kept = this.#supposed;
    if (kept === undefined || kept.scene !== view.scene || kept.state !== view.state) {
      kept = {
        scene: view.scene,
        state: view.state,
        laid: supposition(view.scene, view.state),
      };
      this.#supposed = kept;
    }
    return kept.laid;
  }
}

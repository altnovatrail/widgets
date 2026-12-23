// The panel of boxes as SVG in the widget's document: the bag, its look's holder, with a row of
// balls for each colour; a hairline; the table, a box for each colour with its slots; the button
// that takes a ball without looking; the options as pills. The state over them — each row's balls
// still in and the rings the balls taken leave, each box's slots filled from the left, the option
// chosen ringed —; the solver's showings the tutor asks, the balls the bag would give faded in
// their slots, numbered in green badges, and the answer ringed; the marks over all — a lesson's
// parts and its next tap, the tutor's highlights and the keys' cursor —, but for the badges, laid
// over them; the learner's taps and keys as moves; and, over a scene a tap plays a move on, the
// learner's undo and reset, PanelDrawing's. Nothing moves: every ball and slot has its place
// whatever the state or showing. What lies where, what a state and a showing lay and what a touch
// means are worked out in layout.ts, shown.ts, showings.ts and gesture.ts; the document, its touch,
// keys, camera, frames and the showings kept by their version are the panel's every kind shares,
// panelDrawing.ts; this module lays what is the kind's own.
import type { Move, Scene, State } from "../../kinds/boxes/kind.js";
import { DRAW } from "../../kinds/boxes/scene.js";
import type { Surface, View } from "../../shell/widget.js";
import type { Drawn } from "../line/shapes.js";
import { markBox, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { allMarks } from "../solver.js";
import { movedParts, type Target, tapSaid, targets, undoes } from "./gesture.js";
import { type Layout, layout, SIZES } from "./layout.js";
import { joined, type Showing, shownLaid, shownSaid } from "./showings.js";
import { partsOf, shownFigures } from "./shown.js";
import { said } from "./text.js";

type Seen = View<Scene, State, Move>;

export class BoxesDrawing extends ShowingPanelDrawing<
  Scene,
  State,
  Move,
  Layout,
  Target,
  never,
  Showing
> {
  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "boxes", joined);
  }

  protected override undoes(scene: Scene): boolean {
    return undoes(scene);
  }

  // The options a lesson's step hides are not laid.
  protected laidOut(
    scene: Scene,
    width: number,
    hidden: readonly string[],
    hosted: boolean,
  ): Layout {
    return layout(scene, width, hidden, hosted);
  }

  protected override buttons(scene: Scene): readonly string[] {
    return scene.draw === null ? [] : [DRAW];
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    const parts = partsOf(l, view.scene, view.state, this.lang);
    const showing = this.showing(view);
    return showing === undefined ? parts : shownSaid(parts, showing, this.lang);
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return targets(l, view.scene, view.state);
  }

  // The layout is the scene's and the width's alone: a new state keeps every part where it stands.
  protected turned(): void {
    // Nothing the kind holds of its own.
  }

  // The parts' labels are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  // A showing says the balls to come and the answer on the parts under it, and clear takes the
  // words away: the shell is owed word of the parts.
  override shows(showing: Showing, version: number): void {
    if (version === this.view?.version) this.owed = true;
    super.shows(showing, version);
  }

  override clear(): void {
    const view = this.view;
    if (view !== undefined && this.showing(view) !== undefined) this.owed = true;
    super.clear();
  }

  // A tap's move played — every target's is one the rules take —, and the part it acted on said as
  // it stands; a tap the shell refuses, as on a widget failed, says nothing.
  protected entered(view: Seen, _l: Layout, target: Target): void {
    const before = view.state;
    const taken = this.surface.play(target.move);
    const now = this.view;
    const l = this.layout;
    if (now === undefined || l === undefined) return;
    this.say(taken.ok ? tapSaid(target, now.scene, before, now.state, this.shown(now, l)) : "");
    this.lay();
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const words = said(this.lang);
    const state = shownFigures(l, view.scene, view.state);
    const showing = this.showing(view);
    const shown = showing === undefined ? undefined : shownLaid(l, showing);
    const marks = [
      ...(shown?.marks ?? []),
      ...allMarks(movedParts, view.lesson, undefined, this.highlights, cursor),
    ];
    const boxes = new Map(this.shown(view, l).map((part) => [part.id, part.box] as const));
    const holder = l.figures.filter((drawn) => drawn.look.startsWith("h-"));
    const bag = this.el("g", `holder ${view.scene.look}`, {});
    bag.append(...holder.map((drawn) => this.figure(drawn)));
    return {
      label: words.panel,
      keys: words.keys,
      figures: [
        bag,
        ...l.figures
          .filter((drawn) => !holder.includes(drawn))
          .map((drawn) => this.#laid(drawn, l)),
        ...l.stamps.map((stamp) => this.stamp(stamp)),
        ...state.stamps.map((stamp) => this.stamp(stamp)),
        ...state.figures.map((drawn) => this.figure(drawn)),
        ...(shown?.stamps ?? []).map((stamp) => this.stamp(stamp)),
        ...this.marked(marks, boxes, (mark, box) => markBox(mark, box, l)),
        // The badges over the marks: the ring round the slot that must help would hide its number.
        ...(shown?.figures ?? []).map((drawn) => this.figure(drawn)),
      ],
    };
  }

  // A figure as its element; the button's words, the module's own, kept to the room right of its
  // hidden ball, where a face lays them wider than the layout reckoned.
  #laid(drawn: Drawn, l: Layout): SVGElement {
    if (drawn.look !== "button-face" || l.button === null) return this.figure(drawn);
    const s = SIZES[l.device].button;
    return this.roomed(drawn, l.button.box.width - 3 * s.pad - s.icon);
  }
}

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
// means are worked out in modes.ts and the modules it names, showings.ts and gesture.ts; in the
// modes of things shared out and of heaps, the hand, the boxes with their things, and the buttons,
// one the rules would refuse drawn quiet, a tap on it saying why under the panel; the document, its touch,
// keys, camera, frames and the showings kept by their version are the panel's every kind shares,
// panelDrawing.ts; this module lays what is the kind's own.
import type { Scene, State } from "../../kinds/boxes/kind.js";
import { type AnyMove, type AnyScene, type AnyState, isBag } from "../../kinds/boxes/modes.js";
import type { Surface, View } from "../../shell/widget.js";
import { type Drawn, words as written } from "../line/shapes.js";
import { markBox, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { allMarks } from "../solver.js";
import { movedParts } from "./gesture.js";
import { type Layout, SIZES } from "./layout.js";
import {
  type AnyTarget,
  type BoxesLayout,
  buttonsOf,
  isUnits,
  laidFor,
  partsAt,
  reachOf,
  toldAfter,
  undoesOver,
} from "./modes.js";
import { joined, type Showing, shownLaid, shownSaid } from "./showings.js";
import { shownFigures } from "./shown.js";
import { refusals, refusedSaid, said } from "./text.js";
import type { LaidMove, UnitsLayout } from "./units.js";
import { isQuiet, type UnitsScene, type UnitsState, unitFigures } from "./unitsShown.js";

type Seen = View<AnyScene, AnyState, AnyMove>;

export class BoxesDrawing extends ShowingPanelDrawing<
  AnyScene,
  AnyState,
  AnyMove,
  BoxesLayout,
  AnyTarget,
  never,
  Showing
> {
  constructor(doc: Document, surface: Surface<AnyMove>) {
    super(doc, surface, "boxes", joined);
  }

  protected override undoes(scene: AnyScene): boolean {
    return undoesOver(scene);
  }

  // A bag's every target is a move the rules take; a button of the other modes may be refused.
  protected override refuses(scene: AnyScene): boolean {
    return !isBag(scene) && buttonsOf(scene).length > 0;
  }

  protected override barWords(scene: AnyScene): readonly string[] {
    return isBag(scene) ? [] : refusals(scene.mode, this.lang);
  }

  // The options a lesson's step hides are not laid.
  protected laidOut(
    scene: AnyScene,
    width: number,
    hidden: readonly string[],
    hosted: boolean,
  ): BoxesLayout {
    return laidFor(scene, width, hidden, hosted, this.lang);
  }

  protected override buttons(scene: AnyScene): readonly string[] {
    return buttonsOf(scene);
  }

  protected shown(view: Seen, l: BoxesLayout): readonly StagePart[] {
    const parts = partsAt(l, view.scene, view.state, this.lang);
    const showing = this.showing(view);
    return showing === undefined ? parts : shownSaid(parts, showing, this.lang);
  }

  protected reach(view: Seen, l: BoxesLayout): readonly AnyTarget[] {
    return reachOf(l, view.scene, view.state);
  }

  // The layout is the scene's and the width's alone: a new state keeps every part where it stands.
  protected turned(): void {
    // Nothing the kind holds of its own.
  }

  // The parts' labels are the interface's, and so is the letter of a left or a right ball, which the
  // layout holds.
  protected override spoken(): void {
    this.relay();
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

  // A tap's move played, and the part it acted on said as it stands; a button the rules refuse says
  // why under the panel, and a tap the shell refuses, as on a widget failed, nothing.
  protected entered(view: Seen, _l: BoxesLayout, target: AnyTarget): void {
    const before = view.state;
    const taken = this.surface.play(target.move);
    const now = this.view;
    const l = this.layout;
    if (now === undefined || l === undefined) return;
    if (taken.ok) {
      this.tell(toldAfter(target, now.scene, before, now.state, this.shown(now, l)), false);
    } else {
      const why = refusedSaid(taken.reason, this.lang);
      this.tell(why, why !== "");
    }
    this.lay();
  }

  protected draw(view: Seen, l: BoxesLayout, cursor: string | undefined): Laid {
    const showing = this.showing(view);
    const showings = (showing?.framed ?? []).map((id) => ({ id, kind: "answer" }));
    const marks = this.marked(
      [...showings, ...allMarks(movedParts, view.lesson, undefined, this.highlights, cursor)],
      new Map(this.shown(view, l).map((part) => [part.id, part.box] as const)),
      (mark, box) => markBox(mark, box, l),
    );
    return isUnits(l) ? this.#units(view, l, showing, marks) : this.#bag(view, l, showing, marks);
  }

  /** The panel of things shared out or of heaps, the marks over all. */
  #units(view: Seen, l: UnitsLayout, showing: Showing | undefined, marks: SVGElement[]): Laid {
    const scene = view.scene as UnitsScene;
    const state = view.state as UnitsState;
    const words = said(this.lang);
    return {
      label: words[l.mode],
      keys: words.keys,
      figures: [
        ...l.figures.map((drawn) =>
          // A name is the scene's, a button's words too: each is kept to its room.
          drawn.look === "box-name"
            ? this.roomed(drawn, (l.heaps[0]?.box.width ?? 0) - 4)
            : this.figure(drawn),
        ),
        ...l.buttons.flatMap((button) => this.#button(button, isQuiet(scene, state, button))),
        ...unitFigures(l, scene, state, this.lang, showing?.heaps).map((drawn) =>
          drawn.look === "laid-line" ? this.roomed(drawn, l.width) : this.figure(drawn),
        ),
        ...marks,
      ],
    };
  }

  /** A button with its words, quiet where the rules would refuse its move. */
  #button({ box, face, size }: LaidMove, quiet: boolean): SVGElement[] {
    const look = quiet ? " quiet" : "";
    const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    return [
      this.rect(`button${look}`, box, Math.min(8, box.height / 2)),
      this.roomed(written(`button-face${look}`, middle.x, middle.y, size, face), box.width - 4),
    ];
  }

  #bag(view: Seen, l: Layout, showing: Showing | undefined, marks: SVGElement[]): Laid {
    const words = said(this.lang);
    const scene = view.scene as Scene;
    const state = shownFigures(l, scene, view.state as State);
    const shown = showing === undefined ? undefined : shownLaid(l, showing);
    const holder = l.figures.filter((drawn) => drawn.look.startsWith("h-"));
    const bag = this.el("g", `holder ${scene.look}`, {});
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
        ...marks,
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

// The panel of moves as SVG in the widget's document. On jugs: the tap, the jugs with their water
// and the sink; on a road: the two on their lanes, the gap between them and the button of a minute;
// under either the log, a line for each move, or the logs of two ways side by side. The state over
// them, the solver's showings the tutor asks in green, and the marks over all — a lesson's parts and
// its next tap, the tutor's highlights and the keys' cursor. The learner's taps and keys are moves, on
// jugs by two taps, the first chosen until the second; the line under the panel says what to tap
// next, why the rules took no move, and that the log had a line already. The log is written from the
// view's trail, the moves that led to the state, which the shell keeps. A move flows and the two go
// over the time of a motion. What lies where, what a state and a showing lay, what a touch means and
// how a motion goes are worked out in layout.ts, logLayout.ts, rows.ts, shown.ts, showings.ts,
// gesture.ts and motion.ts; the document, its touch, keys, camera, frames, the part chosen and the
// showings kept by their version are the panel's every kind shares, panelDrawing.ts.
import type { Move, State } from "../../kinds/moves/kind.js";
import { MINUTE } from "../../kinds/moves/parts.js";
import type { Scene } from "../../kinds/moves/scene.js";
import type { Change, Surface, View } from "../../shell/widget.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Point } from "../frame.js";
import { chosenRing, cursorSaid, hiddenOf, markBox, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { allMarks } from "../solver.js";
import { act, barWords, movedParts, movedSaid, refused, type Target, undoes } from "./gesture.js";
import { type Layout, layout } from "./layout.js";
import { type Motion, momentAt, motion } from "./motion.js";
import { joined, type Showing, toldLesson } from "./showings.js";
import { type Item, type Over, partsOf, showingMarks, shownItems, targetsOf } from "./shown.js";
import { roadSaid, said } from "./text.js";

type Seen = View<Scene, State, Move>;

/** The radius of the corners of the ring round the part chosen. */
const CHOSEN_CORNER = 6;

export class MovesDrawing extends ShowingPanelDrawing<
  Scene,
  State,
  Move,
  Layout,
  Target,
  string,
  Showing
> {
  /** What the running motion goes through. */
  #motion?: Motion | undefined;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "moves", joined);
  }

  // A number a lesson's step hides is asked in its place, so the panel lies alike.
  protected laidOut(
    scene: Scene,
    width: number,
    _hidden: readonly string[],
    hosted: boolean,
  ): Layout {
    return layout(scene, width, hosted);
  }

  protected override buttons(scene: Scene): readonly string[] {
    return scene.mode === "road" && scene.minute ? [MINUTE] : [];
  }

  protected override undoes(scene: Scene): boolean {
    return undoes(scene);
  }

  // On a road beside the button of a minute, which they take back.
  protected override undoAt(l: Layout): Point | null {
    return l.road?.undo ?? null;
  }

  protected override refuses(scene: Scene): boolean {
    return barWords(scene, this.lang).length > 0;
  }

  protected override barWords(scene: Scene): readonly string[] {
    return barWords(scene, this.lang);
  }

  #over(view: Seen): Over {
    return { lang: this.lang, hidden: new Set(hiddenOf(view)), showing: this.showing(view) };
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    return partsOf(view, l, this.#over(view), this.chosen);
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return targetsOf(view.scene, view.state, l);
  }

  protected override motion(before: Seen, view: Seen, _change: Change<Move>): number {
    this.#motion = motion(view.scene, before, view);
    return this.#motion?.ms ?? 0;
  }

  // A way laid is a target no more, and the cursor stays among those left.
  protected turned(): void {
    // Nothing the kind holds of its own.
  }

  // The parts' labels are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  // A showing says the next move and the answer on the parts under it, and clear takes the words
  // away: the shell is owed word of the parts.
  override shows(showing: Showing, version: number): void {
    this.owed = true;
    super.shows(showing, version);
  }

  override clear(): void {
    const view = this.view;
    if (view !== undefined && this.showing(view) !== undefined) this.owed = true;
    super.clear();
  }

  // A tap on a part that begins a move chooses it, which is no move, the part's look changed, so the
  // shell is owed word; any other tap plays its move, and the part chosen is let go whether or not
  // the rules take it.
  protected entered(view: Seen, _l: Layout, target: Target): void {
    const does = act(view.scene, target.id, this.chosen, this.lang);
    if ("choose" in does) {
      this.owed = this.owed || this.chosen !== does.choose;
      this.chosen = does.choose;
      this.refuse(does.says);
      this.lay();
      return;
    }
    const taken = this.surface.play(does.move);
    if (this.chosen !== undefined) this.owed = true;
    this.chosen = undefined;
    if (taken.ok) this.#told(target);
    else this.refuse(refused(view.scene, taken.reason, this.lang));
    this.lay();
  }

  // What the panel says of the move just made, on the line under it too where the eye needs it.
  #told(target: Target): void {
    const [now, l] = [this.view, this.layout];
    if (now === undefined || l === undefined) return;
    const parts = this.shown(now, l);
    const log = l.logs.find(({ box }) => box === target.box) ?? l.logs[0];
    // A riddle's road keeps no log: the number chosen or let go is said.
    if (log === undefined) {
      this.tell(cursorSaid(parts.find(({ id }) => id === target.id)), false);
      return;
    }
    const told = movedSaid(now, log, parts, this.lang);
    this.tell(told.words, told.seen);
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const { scene } = view;
    const words = said(this.lang);
    const share = this.moving;
    const moment =
      share === undefined || this.#motion === undefined
        ? undefined
        : momentAt(this.#motion, share, scene.mode === "road");
    const over = { ...this.#over(view), moment };
    const boxes = new Map(this.shown(view, l).map((part) => [part.id, part.box] as const));
    const marks = [
      ...showingMarks(view, l, over.showing),
      ...allMarks(movedParts, toldLesson(view), undefined, this.highlights, cursor),
    ];
    const chosen = this.chosen === undefined ? undefined : boxes.get(this.chosen);
    return {
      ...this.#named(scene),
      keys: scene.mode === "road" && scene.box !== null ? words.numberKeys : words.keys,
      figures: [
        ...shownItems(view, l, over).map((item) => this.#laid(item)),
        ...(chosen === undefined ? [] : [this.figure(chosenRing(chosen, CHOSEN_CORNER))]),
        ...this.marked(marks, boxes, (mark, box) => markBox(mark, box, l)),
      ],
    };
  }

  /** What the panel is, for a screen reader. */
  #named(scene: Scene): { readonly label: string } {
    const words = said(this.lang);
    if (scene.mode === "jugs") return { label: scene.ways === null ? words.jugs : words.ways };
    return { label: scene.box === null ? roadSaid(scene.unit, this.lang).road : words.riddle };
  }

  #laid(item: Item): SVGElement {
    if ("roomed" in item) return this.roomed(item.roomed, item.room);
    return "el" in item ? this.figure(item) : this.stamp(item);
  }

  // A picture turned over is drawn so within its box.
  protected override stamp(stamp: Stamp): SVGElement {
    const group = super.stamp(stamp);
    if (stamp.within !== undefined) {
      group.setAttribute("transform", `${group.getAttribute("transform") ?? ""} ${stamp.within}`);
    }
    return group;
  }
}

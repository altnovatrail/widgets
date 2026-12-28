// The panel of games as SVG in the widget's document: the line of the turn, the heap or the strip,
// the buttons, the table and the log over the state, the tutor's showings in green, and the marks
// over all — a lesson's parts and its next tap, the tutor's highlights and the keys' cursor. A tap
// on a button takes, of two heaps the things a tap on one chose before it, which is no move, and the opponent's answer follows in the same move, one take after the other
// over the time of a motion. The log is written from the view's trail, the moves that led to the
// state, which the shell keeps. What lies where, what a state and a showing lay, what a touch means
// and how a motion goes are worked out in layout.ts, rounds.ts, shown.ts, showings.ts, gesture.ts,
// heaps.ts and motion.ts; the document, its touch, keys, camera, frames, the part chosen and the
// showings kept by their version are the panel's every kind shares, panelDrawing.ts.
import { type Move, positionOf, type State } from "../../kinds/games/kind.js";
import { ANSWER, GO, takePart } from "../../kinds/games/parts.js";
import { buttonTakes, type Scene } from "../../kinds/games/scene.js";
import type { Change, Surface, View } from "../../shell/widget.js";
import type { Point } from "../frame.js";
import { cursorSaid, hiddenOf, markBox, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { allMarks } from "../solver.js";
import { act, movedParts, movedSaid, type Target, undoes } from "./gesture.js";
import { heapsAct } from "./heaps.js";
import { type Layout, layout } from "./layout.js";
import { type Motion, momentAt, motion } from "./motion.js";
import { joined, type Showing } from "./showings.js";
import { type Item, type Over, partsOf, showingMarks, shownItems, targetsOf } from "./shown.js";
import { gameSaid, said } from "./text.js";

type Seen = View<Scene, State, Move>;

export class GamesDrawing extends ShowingPanelDrawing<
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
    super(doc, surface, "games", joined);
  }

  protected laidOut(
    scene: Scene,
    width: number,
    hidden: readonly string[],
    hosted: boolean,
  ): Layout {
    return layout(scene, width, hidden, hosted);
  }

  protected override buttons(scene: Scene): readonly string[] {
    if (!scene.plays.has("take")) return [];
    return scene.board.of === "heaps"
      ? [GO, ANSWER]
      : [...buttonTakes(scene).map(takePart), ANSWER];
  }

  protected override undoes(scene: Scene): boolean {
    return undoes(scene);
  }

  protected override undoAt(l: Layout): Point | null {
    return l.undo;
  }

  #over(view: Seen): Over {
    return {
      lang: this.lang,
      hidden: new Set(hiddenOf(view)),
      showing: this.showing(view),
      chosen: this.chosen,
    };
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    return partsOf(view, l, this.#over(view));
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return targetsOf(view, l, this.chosen);
  }

  protected override motion(before: Seen, view: Seen, _change: Change<Move>): number {
    this.#motion = motion(before, view);
    return this.#motion?.ms ?? 0;
  }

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

  protected entered(view: Seen, _l: Layout, target: Target): void {
    const move =
      view.scene.board.of === "heaps" ? this.#onHeaps(view, target) : act(view.scene, target.id);
    if (move === undefined || !this.surface.play(move).ok) return;
    const [now, l] = [this.view, this.layout];
    if (now === undefined || l === undefined) return;
    this.say(movedSaid(target.id, move, this.shown(now, l)));
  }

  // The move of a tap beside two heaps; one on a thing chooses it or lets it go, and says what the
  // button takes now. A move turns the state, which lets the thing chosen go by itself.
  #onHeaps(view: Seen, target: Target): Move | undefined {
    const position = positionOf(view.scene, view.state);
    const does = heapsAct(view.scene, position, target.id, this.chosen);
    if (does === undefined || "move" in does) return does?.move;
    this.chosen = does.choose;
    this.owed = true;
    const l = this.layout;
    if (l !== undefined) {
      this.say(cursorSaid(this.shown(view, l).find(({ id }) => id === GO)));
    }
    this.lay();
    return undefined;
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const { scene } = view;
    const share = this.moving;
    const moment =
      share === undefined || this.#motion === undefined ? undefined : momentAt(this.#motion, share);
    const over = { ...this.#over(view), moment };
    const boxes = this.boxes(view, l);
    const marks = [
      ...showingMarks(view, l, over.showing),
      ...allMarks(
        ({ move }: { readonly move: Move }) => movedParts(view, move),
        view.lesson,
        undefined,
        this.highlights,
        cursor,
      ),
    ];
    // A ring round a button is round at its ends as the button is.
    const pills = new Set(this.buttons(scene));
    return {
      label: gameSaid(scene, this.lang),
      keys: said(this.lang).keys,
      figures: [
        ...shownItems(view, l, over).map((item) => this.#laid(item)),
        ...this.marked(marks, boxes, (mark, box) => {
          const round = markBox(mark, box, l);
          return pills.has(mark.id) ? { ...round, r: round.height / 2 } : round;
        }),
      ],
    };
  }

  #laid(item: Item): SVGElement {
    if ("roomed" in item) return this.roomed(item.roomed, item.room);
    return "el" in item ? this.figure(item) : this.stamp(item);
  }
}

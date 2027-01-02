// The panel of moves as SVG in the widget's document. On jugs: the tap, the jugs with their water
// and the sink; on a road: the two on their lanes, the gap between them and the button of a minute;
// a river with its boat, or a row of things turned over; a train with the bridge, the post or
// the other train it passes; a board of numbers; under each the log, a line for each move, or the
// logs of two ways side by side. The state over them, the solver's showings the tutor asks in
// green, and the marks over all — a lesson's parts and its next tap, the tutor's highlights and the
// keys' cursor. The learner's taps and keys are moves, on jugs by two taps, the first chosen until
// the second, on a river and of things as many chosen as go and then the button, on a board the
// second number at once; the line under the panel says what to tap next, why the rules took no
// move, and that the log had a line already. The log is written from the view's trail, the moves
// that led to the state, which the shell keeps. A move flows and the two go over the time of a
// motion. What lies where, what a state and a showing lay, what a touch means and how a motion goes
// are worked out in layout.ts, logLayout.ts, rows.ts, shown.ts, showings.ts, gesture.ts and
// motion.ts, and in their like whose names begin with sides, train and board; those of beads, of two
// days and of a stream in files of their own, which own.ts gathers by the mode; the document, its
// touch, keys, camera, frames, the part chosen and the showings kept by their version are the
// panel's every kind shares, panelDrawing.ts.
import type { Move, State } from "../../kinds/moves/kind.js";
import { CROSS, MINUTE, SECOND, TURN } from "../../kinds/moves/parts.js";
import type { Scene } from "../../kinds/moves/scene.js";
import type { Change, Surface, View } from "../../shell/widget.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box, Point } from "../frame.js";
import { chosenRing, cursorSaid, hiddenOf, markBox, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { allMarks } from "../solver.js";
import { boardAct } from "./board.js";
import { boardSaid } from "./boardText.js";
import { act, barWords, movedParts, movedSaid, refused, type Target, undoes } from "./gesture.js";
import type { Item, Over } from "./items.js";
import { type Layout, layout } from "./layout.js";
import { type Motion, momentAt, motion } from "./motion.js";
import { panelOf } from "./own.js";
import { isOwn } from "./ownPanel.js";
import { isTimed } from "./rows.js";
import { joined, type Showing, toldLesson } from "./showings.js";
import { partsOf, showingMarks, shownItems, standingParts, targetsOf } from "./shown.js";
import { onSides, type Picks } from "./sides.js";
import { sidesAct } from "./sidesGesture.js";
import { sidesSaid, turningSaid, vesselSaid } from "./sidesText.js";
import { roadSaid, said } from "./text.js";
import { trainSaid } from "./trainText.js";

type Seen = View<Scene, State, Move>;

/** The radius of the corners of the ring round the part chosen. */
const CHOSEN_CORNER = 6;

/** The cell of a thing within the ring round it, so that two side by side keep theirs apart. */
const inset = (box: Box | undefined): Box | undefined =>
  box && { x: box.x + 5, y: box.y + 5, width: box.width - 10, height: box.height - 10 };

export class MovesDrawing extends ShowingPanelDrawing<
  Scene,
  State,
  Move,
  Layout,
  Target,
  readonly string[],
  Showing
> {
  /** What the running motion goes through. */
  #motion?: Motion | undefined;
  /**
   * Whom the learner's own moves took over or turned, or which places of a board, by the move's
   * place in the trail: a state counts those alike, and the one tapped must be the one to go. A
   * move of another at a place whom it does not fit is told by the count.
   */
  #picks: Picks = [];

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
    if (isOwn(scene)) return panelOf(scene).buttons(scene);
    if (scene.mode === "boat") return scene.cross ? [CROSS] : [];
    if (scene.mode === "things") return scene.turn ? [TURN] : [];
    if (scene.mode === "train") return scene.second ? [SECOND] : [];
    return scene.mode === "road" && scene.minute ? [MINUTE] : [];
  }

  protected override undoes(scene: Scene): boolean {
    return undoes(scene);
  }

  // Beside the button that makes the move they take back.
  protected override undoAt(l: Layout): Point | null {
    const own = l.own === null || l.own.mode === "counters" ? null : l.own.undo;
    return l.road?.undo ?? l.sides?.undo ?? l.train?.undo ?? own;
  }

  protected override refuses(scene: Scene): boolean {
    return barWords(scene, this.lang).length > 0;
  }

  protected override barWords(scene: Scene): readonly string[] {
    return barWords(scene, this.lang);
  }

  #over(view: Seen): Over {
    return {
      lang: this.lang,
      hidden: new Set(hiddenOf(view)),
      showing: this.showing(view),
      picks: this.#picks,
      chosen: this.chosen,
    };
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    return partsOf(view, l, this.#over(view));
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return targetsOf(view, l, { picks: this.#picks, chosen: this.chosen });
  }

  protected override motion(before: Seen, view: Seen, _change: Change<Move>): number {
    this.#motion = motion(view.scene, before, view);
    return this.#motion?.ms ?? 0;
  }

  // A way laid is a target no more, and the cursor stays among those left.
  protected turned(scene: boolean): void {
    if (scene) this.#picks = [];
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
    const { scene } = view;
    if (onSides(scene) || scene.mode === "board") {
      this.#chosenOn(view, target);
      return;
    }
    const does = isOwn(scene)
      ? panelOf(scene).act({ ...view, scene }, target.id, this.chosen?.[0], this.lang)
      : act(scene, target.id, this.chosen?.[0], this.lang);
    if ("choose" in does) {
      this.owed = this.owed || this.chosen?.[0] !== does.choose;
      this.chosen = does.choose === undefined ? undefined : [does.choose];
      this.refuse(does.says);
      this.lay();
      return;
    }
    const taken = this.surface.play(does.move);
    if (this.chosen !== undefined) this.owed = true;
    this.chosen = undefined;
    if (taken.ok) this.#told(target, does.move);
    else this.refuse(refused(view.scene, taken.reason, this.lang));
    this.lay();
  }

  // On a river and of things a tap chooses one more or lets it go, and the button makes the move of
  // all those chosen, who stay chosen where the rules take none; on a board the second number does.
  #chosenOn(view: Seen, target: Target): void {
    const { scene } = view;
    if (!onSides(scene) && scene.mode !== "board") return;
    const over = { picks: this.#picks, chosen: this.chosen };
    const does =
      scene.mode === "board"
        ? boardAct(scene, view, target.id, over, this.lang)
        : sidesAct(scene, view, target.id, over, this.lang);
    if ("choose" in does) {
      this.owed = true;
      this.chosen = does.choose.length === 0 ? undefined : does.choose;
      this.refuse(does.says);
      this.lay();
      return;
    }
    const before = this.#picks;
    const made = view.trail?.moves.length ?? 0;
    this.#picks = Array.from({ length: made + 1 }, (_, i) => (i < made ? before[i] : does.took));
    const taken = this.surface.play(does.move);
    if (taken.ok) this.#told(target, does.move);
    else {
      this.#picks = before;
      this.refuse(refused(scene, taken.reason, this.lang, does.move, view.state));
    }
    this.lay();
  }

  // What the panel says of the move just made, on the line under it too where the eye needs it.
  #told(target: Target, move: Move): void {
    const [now, l] = [this.view, this.layout];
    if (now === undefined || l === undefined) return;
    const parts = this.shown(now, l);
    const { scene } = now;
    if (isOwn(scene)) {
      const own = panelOf(scene).told({ ...now, scene }, l, move, parts, this.lang);
      this.tell(own.words, own.seen);
      return;
    }
    const log = l.logs.find(({ box }) => box === target.box) ?? l.logs[0];
    // A riddle keeps no log: the number chosen or let go is said.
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
        : momentAt(this.#motion, share, isTimed(scene) || scene.mode === "stream");
    const over = { ...this.#over(view), moment };
    const boxes = new Map(this.shown(view, l).map((part) => [part.id, part.box] as const));
    const marks = [
      ...showingMarks(view, l, over),
      ...allMarks(
        (stage) => this.#moved(view, stage.move),
        toldLesson(view),
        undefined,
        this.highlights,
        cursor,
      ),
    ];
    // A rider chosen sits in the boat already, so nothing is ringed there.
    const chosen = scene.mode === "boat" ? [] : (this.chosen ?? []);
    return {
      ...this.#named(scene),
      keys: "box" in scene && scene.box !== null ? words.numberKeys : words.keys,
      figures: [
        ...shownItems(view, l, over).map((item) => this.#laid(item)),
        ...chosen.flatMap((id) => {
          const box = boxes.get(id);
          const out = scene.mode === "things" ? inset(box) : box;
          return out === undefined ? [] : [this.figure(chosenRing(out, CHOSEN_CORNER))];
        }),
        ...this.marked(marks, boxes, (mark, box) => markBox(mark, box, l)),
      ],
    };
  }

  // The parts the taps of a lesson's next move land on.
  #moved(view: Seen, move: Move): readonly string[] {
    const over = { picks: this.#picks, chosen: this.chosen };
    return standingParts(view, move, over) ?? movedParts({ move });
  }

  /** What the panel is, for a screen reader. */
  #named(scene: Scene): { readonly label: string } {
    if (isOwn(scene)) return { label: panelOf(scene).label(scene, this.lang) };
    const words = said(this.lang);
    if (onSides(scene)) {
      const w = sidesSaid(this.lang);
      if (scene.mode === "boat") {
        const { river } = vesselSaid(scene.boat, this.lang);
        return { label: scene.ways === null ? river : w.riverWays };
      }
      return { label: scene.ways === null ? w.row : turningSaid(scene, this.lang).ways };
    }
    if (scene.mode === "train") {
      const w = trainSaid(scene.train, this.lang);
      return { label: scene.box === null ? w.panel : w.riddle };
    }
    if (scene.mode === "board") {
      const w = boardSaid(scene, this.lang);
      return { label: scene.ways === null ? w.panel : w.ways };
    }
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

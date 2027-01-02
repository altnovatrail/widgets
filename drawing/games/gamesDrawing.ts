// The panel of games as SVG in the widget's document: the line of the turn, the heap or the strip,
// the buttons, the table and the log over the state, the tutor's showings in green, and the marks
// over all — a lesson's parts and its next tap, the tutor's highlights and the keys' cursor. A tap
// on a button takes, of two heaps the things a tap on one chose before it, which is no move, and the opponent's answer follows in the same move, one take after the other
// over the time of a motion. The log is written from the view's trail, the moves that led to the
// state, which the shell keeps. What lies where, what a state and a showing lay, what a touch means
// and how a motion goes are worked out in layout.ts, rounds.ts, shown.ts, showings.ts, gesture.ts,
// heaps.ts and motion.ts, and for a game on places in placesLayout.ts, placesShown.ts and
// placesShowings.ts; the document, its touch, keys, camera, frames, the part chosen and the
// showings kept by their version are the panel's every kind shares, panelDrawing.ts.
import { type Move, positionOf, type State } from "../../kinds/games/kind.js";
import { type AnyMove, type AnyScene, type AnyState, isPlaces } from "../../kinds/games/modes.js";
import { ANSWER, GO, takePart } from "../../kinds/games/parts.js";
import type { PlacesMove, PlacesState } from "../../kinds/games/placesKind.js";
import type { PlacesScene } from "../../kinds/games/placesScene.js";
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
import { type PlacesLayout, placesLayout } from "./placesLayout.js";
import {
  type PlacesSeen,
  placesAct,
  placesAfter,
  placesItems,
  placesMarks,
  placesMotion,
  placesMoved,
  placesPartsOf,
  placesTargets,
} from "./placesShown.js";
import { placesSaid, placesWords } from "./placesText.js";
import { joined, type Showing } from "./showings.js";
import { type Item, type Over, partsOf, showingMarks, shownItems, targetsOf } from "./shown.js";
import { gameSaid, said } from "./text.js";

type Seen = View<AnyScene, AnyState, AnyMove>;

// A view of a game on one count, or of one on places: its state, its trail and its layout are of its
// scene's own board, as the shell keeps one scene with its states and this class lays it.
interface OnCount {
  readonly of: "count";
  readonly view: View<Scene, State, Move>;
  readonly l: Layout;
}
interface OnPlaces {
  readonly of: "places";
  readonly view: View<PlacesScene, PlacesState, PlacesMove>;
  readonly l: PlacesLayout;
}
const onBoard = (view: Seen, l: Layout | PlacesLayout): OnCount | OnPlaces =>
  ({ of: isPlaces(view.scene) ? "places" : "count", view, l }) as unknown as OnCount | OnPlaces;

export class GamesDrawing extends ShowingPanelDrawing<
  AnyScene,
  AnyState,
  AnyMove,
  Layout | PlacesLayout,
  Target,
  string,
  Showing
> {
  /** What the running motion goes through. */
  #motion?: Motion | undefined;

  constructor(doc: Document, surface: Surface<AnyMove>) {
    super(doc, surface, "games", joined);
  }

  protected laidOut(
    scene: AnyScene,
    width: number,
    hidden: readonly string[],
    hosted: boolean,
  ): Layout | PlacesLayout {
    return isPlaces(scene)
      ? placesLayout(scene, width, hidden, hosted)
      : layout(scene, width, hidden, hosted);
  }

  protected override buttons(scene: AnyScene): readonly string[] {
    if (isPlaces(scene)) return [ANSWER];
    if (!scene.plays.has("take")) return [];
    return scene.board.of === "heaps"
      ? [GO, ANSWER]
      : [...buttonTakes(scene).map(takePart), ANSWER];
  }

  protected override undoes(scene: AnyScene): boolean {
    return isPlaces(scene) ? scene.plays.has("cover") : undoes(scene);
  }

  protected override undoAt(l: Layout | PlacesLayout): Point | null {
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

  protected shown(view: Seen, l: Layout | PlacesLayout): readonly StagePart[] {
    const now = onBoard(view, l);
    return now.of === "places"
      ? placesPartsOf(now.view, now.l, this.#over(view))
      : partsOf(now.view, now.l, this.#over(view));
  }

  protected reach(view: Seen, l: Layout | PlacesLayout): readonly Target[] {
    const now = onBoard(view, l);
    return now.of === "places"
      ? placesTargets(now.view, now.l)
      : targetsOf(now.view, now.l, this.chosen);
  }

  protected override motion(before: Seen, view: Seen, _change: Change<AnyMove>): number {
    this.#motion = isPlaces(view.scene)
      ? placesMotion(before as PlacesSeen, view as PlacesSeen)
      : motion(before as View<Scene, State, Move>, view as View<Scene, State, Move>);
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

  protected entered(view: Seen, laid: Layout | PlacesLayout, target: Target): void {
    const on = onBoard(view, laid);
    if (on.of === "places") {
      const move = placesAct(on.view.scene, target.id);
      if (move === undefined || !this.surface.play(move).ok) return;
      this.#after(placesAfter);
      return;
    }
    const { scene } = on.view;
    const move =
      scene.board.of === "heaps" ? this.#onHeaps(on.view, target) : act(scene, target.id);
    if (move === undefined || !this.surface.play(move).ok) return;
    this.#after((parts) => movedSaid(target.id, move, parts));
  }

  // Says what a move a tap made has come to, read off the parts as they stand now.
  #after(said: (parts: readonly StagePart[]) => string): void {
    const [now, l] = [this.view, this.layout];
    if (now !== undefined && l !== undefined) this.say(said(this.shown(now, l)));
  }

  // The move of a tap beside two heaps; one on a thing chooses it or lets it go, and says what the
  // button takes now. A move turns the state, which lets the thing chosen go by itself.
  #onHeaps(view: View<Scene, State, Move>, target: Target): Move | undefined {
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

  protected draw(view: Seen, l: Layout | PlacesLayout, cursor: string | undefined): Laid {
    const { scene } = view;
    const on = onBoard(view, l);
    const share = this.moving;
    const moment =
      share === undefined || this.#motion === undefined ? undefined : momentAt(this.#motion, share);
    const over = { ...this.#over(view), moment };
    const boxes = this.boxes(view, l);
    const marks = [
      ...(on.of === "places"
        ? placesMarks(over.showing)
        : showingMarks(on.view, on.l, over.showing)),
      ...allMarks(
        ({ move }: { readonly move: AnyMove }) =>
          on.of === "places" ? placesMoved(move as PlacesMove) : movedParts(on.view, move as Move),
        view.lesson,
        undefined,
        this.highlights,
        cursor,
      ),
    ];
    // A ring round a button is round at its ends as the button is.
    const pills = new Set(this.buttons(scene));
    return {
      label:
        on.of === "places"
          ? placesSaid(on.view.scene.ground.places, this.lang)
          : gameSaid(on.view.scene, this.lang),
      keys: on.of === "places" ? placesWords(this.lang).keys : said(this.lang).keys,
      figures: [
        ...(on.of === "places"
          ? placesItems(on.view, on.l, over)
          : shownItems(on.view, on.l, over)
        ).map((item) => this.#laid(item)),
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

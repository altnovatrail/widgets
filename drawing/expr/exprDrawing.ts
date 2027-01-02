// The panel of expr as SVG in the widget's document: the chain with its tiles, boxes and arrows, the
// turned row, and the row of options with its cards; what the state writes on the places — a card
// put there, a supposition's numbers faded, the "?" asked —; the part a supposition breaks at, the
// card chosen and the place chosen, marked over the panel; the learner's taps and keys as moves; the
// marks of a lesson's step, the tutor's highlights and the keys' cursor; and the solver's showings
// — the run, the machine turned round and the answer. What lies where and what a touch means is
// worked out in layout.ts, gesture.ts, showing.ts and answer.ts, and for a scene with a letter in
// letterLayout.ts, letterShown.ts and letterShowings.ts; the document, its touch, keys and
// camera are the panel's every kind shares, panelDrawing.ts; this module lays what is the kind's
// own.
import type { Move, Scene, State } from "../../kinds/expr/kind.js";
import type { LetterMove } from "../../kinds/expr/letterKind.js";
import type { Settings, Surface, View } from "../../shell/widget.js";
import { type Aimed, cursorSaid, hiddenOf, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { allMarks } from "../solver.js";
import {
  joined,
  laidTurned,
  type Showing,
  type Showings,
  showingMarks,
  shownOn,
} from "./answer.js";
import { refusesTap, type Target, tapOn, targets } from "./gesture.js";
import { type Layout, layout } from "./layout.js";
import { type LetterLayout, letterLayout } from "./letterLayout.js";
import {
  answerCard,
  type LetterOver,
  type LetterSeen,
  letterAct,
  letterAimed,
  letterItems,
  letterMoved,
  letterPartsOf,
  letterTargets,
  lineOf,
  putCard,
} from "./letterShown.js";
import { letterWords, refusalText } from "./letterText.js";
import { heldOf, inPanel, markBox, panelMarks, partBoxes, shownParts, written } from "./showing.js";
import { said, tapSaid } from "./text.js";

type Seen = View<Scene, State, Move>;

/** The place to fill chosen, or the box chosen for the next one to be added to, by its part. */
type Chosen = string;

/** The view as a scene with a letter has it, whose layout is its own; undefined of another. */
const withLetter = (
  view: Seen,
  l: Layout | LetterLayout,
): { readonly seen: LetterSeen; readonly l: LetterLayout } | undefined =>
  view.scene.mode === "letter" && "of" in l
    ? { seen: { scene: view.scene, state: view.state }, l }
    : undefined;

export class ExprDrawing
  extends ShowingPanelDrawing<
    Scene,
    State,
    Move,
    Layout | LetterLayout,
    Target | Aimed,
    Chosen,
    Showing
  >
  implements Showings
{
  /** The parts the lesson's step hid when the showings were last kept, by their IDs. */
  #hidden = "";
  /** Whether the moves are the learner's now, as the host's settings say. */
  #moves = true;
  /** Why the last tap was refused, which a letter's scene says on the line over its picture. */
  #refusal = "";

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "expr", joined);
  }

  // A turned box or a card a lesson's step hides keeps its room.
  protected laidOut(
    scene: Scene,
    width: number,
    hidden: readonly string[],
    hosted: boolean,
  ): Layout | LetterLayout {
    if (scene.mode === "letter") {
      return letterLayout(scene, width, hidden, this.view?.lesson === undefined, hosted);
    }
    return layout(scene, width, hidden, this.lang, this.view?.lesson === undefined);
  }

  // A card a place does not take is told on the line under the panel, whose room a scene of such
  // cards keeps.
  protected override refuses(scene: Scene): boolean {
    return refusesTap(scene);
  }

  protected override refuse(words: string): void {
    this.#refusal = words;
    super.refuse(words);
  }

  // A box added wrong stands until the learner takes it back; a machine makes no wrong one.
  protected override undoes(scene: Scene): boolean {
    return scene.mode === "letter" && scene.form !== "machines";
  }

  // The line over a letter's picture says what a tap does next only while taps are the learner's.
  override settings(settings: Settings): void {
    this.#moves = settings.learnerMoves;
    super.settings(settings);
  }

  #over(view: Seen): LetterOver {
    return {
      lang: this.lang,
      chosen: this.chosen,
      showing: this.showing(view)?.letter ?? null,
      moves: this.#moves,
      refusal: this.#refusal,
    };
  }

  protected shown(view: Seen, l: Layout | LetterLayout): readonly StagePart[] {
    const on = withLetter(view, l);
    if (on !== undefined) return letterPartsOf(on.seen, on.l, this.#over(view));
    return shownParts(view.scene, view.state, l as Layout, this.lang);
  }

  protected reach(view: Seen, l: Layout | LetterLayout): readonly (Target | Aimed)[] {
    const on = withLetter(view, l);
    return on === undefined ? targets(view.scene, l as Layout) : letterTargets(on.seen, on.l);
  }

  // A new scene takes the tutor's showings away, and so does a step that hides or shows a part: a
  // turned machine shown in the room while the step hid the turned boxes would else be written in
  // them once the next step shows them, the answer of that step before the learner's first tap.
  protected turned(scene: boolean): void {
    this.#refusal = "";
    // In any order: the same parts hidden are no change.
    const hidden =
      this.view === undefined
        ? ""
        : [...hiddenOf(this.view)].sort((a, b) => a.localeCompare(b)).join(" ");
    if (scene || hidden !== this.#hidden) this.unshown();
    this.#hidden = hidden;
  }

  // The labels are the interface's, and so are the words of a box that doubles or halves, which
  // the layout writes: the panel is laid anew, every box where it was, since a box is as wide as
  // the longest word of either language. A refusal told in the language before goes.
  protected override spoken(): void {
    this.refuse("");
    this.relay();
    this.owed = true;
  }

  // A tap on a target: its move played, or the place it chooses and what the panel says of it — on
  // the line under the panel too, where the place or the rules refused it.
  protected entered(view: Seen, l: Layout | LetterLayout, target: Target | Aimed): void {
    const on = withLetter(view, l);
    if (on !== undefined) this.#onLetter(view, on.seen, on.l, target);
    else this.#onChain(view, l as Layout, target as Target);
  }

  // A tap beside a letter plays its move, or chooses the box the next one is added to; what has
  // come of it is said as the line says it, and the box chosen by its own words.
  #onLetter(view: Seen, seen: LetterSeen, l: LetterLayout, target: Aimed): void {
    const act = letterAct(seen, l, target.id, this.chosen);
    this.refuse("");
    if ("choose" in act) {
      this.chosen = act.choose ?? undefined;
      this.owed = true;
      this.say(cursorSaid(this.shown(view, l).find(({ id }) => id === target.id)));
      this.lay();
      return;
    }
    const taken = this.surface.play(act.move as Move);
    const now = this.view;
    if (!taken.ok || now === undefined) {
      this.refuse(refusalText(taken.ok ? "" : taken.reason, seen.scene.letter, this.lang));
      this.lay();
      return;
    }
    const after = withLetter(now, l);
    if (after === undefined) return;
    const next = letterAimed(after.seen, l, target.id);
    if (next !== undefined) this.refocus(next);
    this.lay();
    this.say(lineOf(after.seen, this.#over(now)));
  }

  #onChain(view: Seen, l: Layout, target: Target): void {
    const next = tapOn(view.scene, target, this.chosen ?? null);
    this.chosen = next.place ?? undefined;
    const taken = next.move === undefined ? undefined : this.surface.play(next.move);
    const label = this.shown(view, l).find((p) => p.id === next.place)?.label ?? "";
    const refused = taken?.ok === false || next.said === "number" || next.said === "op";
    this.tell(tapSaid(next, label, taken?.ok ?? true, this.lang), refused);
    this.lay();
  }

  protected draw(view: Seen, laid: Layout | LetterLayout, cursor: string | undefined): Laid {
    const on = withLetter(view, laid);
    return on === undefined
      ? this.#chain(view, laid as Layout, cursor)
      : this.#letter(view, on.seen, on.l, cursor);
  }

  #letter(view: Seen, seen: LetterSeen, l: LetterLayout, cursor: string | undefined): Laid {
    const w = letterWords(this.lang);
    const over = this.#over(view);
    const [put, answer] = [putCard(seen), answerCard(seen, over.showing)];
    const marks = [
      ...(answer === null ? [] : [{ id: answer, kind: "answer" }]),
      ...(put === null ? [] : [{ id: put, kind: "chosen" }]),
      ...(this.chosen === undefined ? [] : [{ id: this.chosen, kind: "picked" }]),
      ...allMarks(
        ({ move }: { readonly move: Move }) => letterMoved(move as LetterMove),
        view.lesson,
        undefined,
        this.highlights,
        cursor,
      ),
    ];
    return {
      label: w[seen.scene.form],
      keys: w.keys,
      figures: [
        ...letterItems(seen, l, over).map((item) =>
          "roomed" in item ? this.roomed(item.roomed, item.room) : this.figure(item),
        ),
        ...this.marked(marks, this.boxes(view, l), (mark, box) =>
          inPanel(markBox(mark.id, box, mark.kind), l),
        ),
      ],
    };
  }

  #chain(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const w = said(this.lang);
    const scene = view.scene;
    const held = heldOf(scene, view.state);
    const showing = this.showing(view);
    const place = this.chosen ?? null;
    const marks = [
      ...showingMarks(scene, showing, held.filled, place),
      ...panelMarks(held, place, view.lesson, this.highlights, cursor),
    ];
    const out: SVGElement[] = l.figures.map((drawn) => this.figure(drawn));
    out.push(
      ...[
        ...laidTurned(scene, l, showing),
        ...written(scene, held, l, shownOn(scene, showing)),
      ].map((drawn) => this.figure(drawn)),
      ...this.marked(marks, partBoxes(scene, l, this.lang), (mark, box) =>
        inPanel(markBox(mark.id, box, mark.kind), l),
      ),
    );
    return { label: w.panel, keys: w.keys, figures: out };
  }
}

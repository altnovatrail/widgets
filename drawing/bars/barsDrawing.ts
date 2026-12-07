// The panel of bars as SVG in the widget's document, for a scene of the mode of parts: the groups in
// their holders, each thing's picture and the strip of its parts, the fence closed, open or over
// heads, the buttons under a group, the bar of the whole with its numbers and the options; the
// state over them — the bar filled in the groups' tints with the counts in steps, the option chosen
// ringed —; over all the marks of a lesson's parts and its next tap, the tutor's highlights and the
// keys' cursor; the learner's taps and keys as moves; and, under the panel, the line that says why
// the rules refused a tap. A move that fills more of the bar fills each cell it changes one after
// another. A scene of rows lays a bare panel until its own layout comes. What lies where, what a touch
// means, what a state shows and how the bar fills are worked out in layout.ts, gesture.ts, shown.ts,
// marks.ts and motion.ts; the document, its touch, keys, camera and frames are the panel's every
// kind shares, panelDrawing.ts; this module lays what is the kind's own.
import { countsOf } from "../../kinds/bars/counts.js";
import { chosenOf, type Move, type Scene, type State } from "../../kinds/bars/kind.js";
import type { Change, Surface, View } from "../../shell/widget.js";
import type { StagePart } from "../panel.js";
import { type Laid, PanelDrawing } from "../panelDrawing.js";
import { type Target, tapSaid, targets } from "./gesture.js";
import { bareLayout, type Figure, inParts, type Layout, layout } from "./layout.js";
import { markBox, panelMarks } from "./marks.js";
import { type Fill, fillMs, fillOf, unfilledAt } from "./motion.js";
import { partsOf, shownFigures } from "./shown.js";
import { said } from "./text.js";

type Seen = View<Scene, State, Move>;

/** Whether a figure is a holder's, whose look the shared look of holders paints within `.holder`. */
const holderLook = (figure: Figure): boolean =>
  figure.el !== "stamp" && figure.look.startsWith("h-");

export class BarsDrawing extends PanelDrawing<Scene, State, Move, Layout, Target> {
  /** The cells the running motion fills, one after another. */
  #fill?: Fill;

  constructor(doc: Document, surface: Surface<Move>) {
    super(doc, surface, "bars");
  }

  // The panel is laid at the counts of the state now, so a group grown past its room, or things
  // past the bar's kept room, move what lies under them.
  protected laidOut(scene: Scene, width: number): Layout {
    if (!inParts(scene)) return bareLayout(width);
    return layout(scene, width, countsOf(scene, this.view?.state ?? {}));
  }

  protected shown(view: Seen, l: Layout): readonly StagePart[] {
    if (!inParts(view.scene)) return [];
    return partsOf(l, view.scene, chosenOf(view.scene, view.state), this.lang);
  }

  protected reach(view: Seen, l: Layout): readonly Target[] {
    return inParts(view.scene) ? targets(l) : [];
  }

  // A thing added past twenty, a head past those left plain.
  protected override refuses(scene: Scene): boolean {
    return inParts(scene) && (scene.adds.length > 0 || scene.grow);
  }

  // The cells a new state fills with a look they did not have, one after another; the layout is
  // still the state before's, laid anew once the motion is timed.
  protected override motion(_before: Seen, view: Seen, _change: Change<Move>): number {
    const { scene } = view;
    const was = this.layout;
    if (!inParts(scene) || was === undefined) return 0;
    this.#fill = fillOf(was, layout(scene, was.width, countsOf(scene, view.state)), scene);
    return fillMs(this.#fill);
  }

  // A new state lays the panel at its counts; a new scene is laid out anew already.
  protected turned(scene: boolean, state: boolean): void {
    if (state && !scene) this.relay();
  }

  // The parts' labels are the interface's; the boxes stay where they were.
  protected override spoken(): void {
    this.owed = true;
  }

  // A tap's move played — the panel holds nothing chosen: every tap is a move —, and what the panel
  // says of it: why, on the line under the panel too, where the rules refused it.
  protected entered(_view: Seen, _l: Layout, target: Target): void {
    const taken = this.surface.play(target.move);
    const refused = taken.ok ? undefined : taken.reason;
    const view = this.view;
    const l = this.layout;
    if (view === undefined || l === undefined) return;
    const words = tapSaid(target, view.scene, l, this.shown(view, l), refused, this.lang);
    if (refused === undefined) this.say(words);
    else this.refuse(words);
    this.lay();
  }

  protected draw(view: Seen, l: Layout, cursor: string | undefined): Laid {
    const words = said(this.lang);
    if (!inParts(view.scene)) return { label: words.panel, keys: words.keys, figures: [] };
    const share = this.moving;
    const unfilled =
      share === undefined || this.#fill === undefined ? undefined : unfilledAt(this.#fill, share);
    const state = shownFigures(l, view.scene, chosenOf(view.scene, view.state), unfilled);
    const marks = panelMarks(view.lesson, this.highlights, cursor);
    const boxes = new Map(this.shown(view, l).map((part) => [part.id, part.box] as const));
    return {
      label: words.panel,
      keys: words.keys,
      figures: [
        ...this.#laid([...l.figures, ...state]),
        ...this.marked(marks, boxes, (mark, box) => markBox(mark, box, l)),
      ],
    };
  }

  // The figures as elements, back to front: a picture or a part's figure in the look of a thing,
  // each run of a holder's figures within the look of holders.
  #laid(figures: readonly Figure[]): SVGElement[] {
    const out: SVGElement[] = [];
    let holder: SVGElement | undefined;
    for (const figure of figures) {
      if (!holderLook(figure)) holder = undefined;
      if (figure.el === "stamp") {
        out.push(this.stamp({ look: "thing", box: figure.box, figures: figure.figures }));
      } else if (holderLook(figure)) {
        if (holder === undefined) {
          holder = this.el("g", "holder", {});
          out.push(holder);
        }
        holder.append(this.figure(figure));
      } else {
        out.push(this.figure(figure));
      }
    }
    return out;
  }
}

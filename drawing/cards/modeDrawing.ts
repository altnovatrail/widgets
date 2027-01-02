// The drawing of a mode of cards with a root member of its own, as SVG in the widget's document: the
// taps and keys as moves, a card taken up for the next tap, the tutor's showing of the answer, the
// marks, and the line that says why a tap was refused. What lies where, what a tap plays and what
// every part says are the mode's; the rest is the panel every kind shares.

import type { Json } from "../../cores/kind.js";
import { KEEP_PART } from "../../kinds/cards/modeForms.js";
import type { ModeMove } from "../../kinds/cards/modes.js";
import type { Surface, View } from "../../shell/widget.js";
import type { Box, Size } from "../frame.js";
import { markBox, type StagePart } from "../panel.js";
import { type Laid, ShowingPanelDrawing } from "../panelDrawing.js";
import { allMarks } from "../solver.js";
import type { ModeLaid, ModeLook, ModePanel, ModeShowing, ModeTarget } from "./modePanel.js";
import { modeText, whyRefused } from "./modeText.js";

interface Layout extends Size {
  readonly look: ModeLook;
}

/** What a panel says of itself, by the name of its mode. */
type Spoken = "heaps" | "set" | "places";

export class ModeDrawing<
  Scene extends { readonly mode: Spoken },
  State extends Json,
> extends ShowingPanelDrawing<Scene, State, ModeMove, Layout, ModeTarget, string, ModeShowing> {
  readonly #panel: ModePanel<Scene, State>;

  constructor(doc: Document, surface: Surface<ModeMove>, panel: ModePanel<Scene, State>) {
    super(doc, surface, "cards", (_before, showing) => showing);
    this.#panel = panel;
  }

  protected laidOut(
    scene: Scene,
    width: number,
    hidden: readonly string[],
    hosted: boolean,
  ): Layout {
    const look = { says: modeText(this.lang), hidden, hosted };
    return { ...this.#panel.size(scene, width, look), look };
  }

  #laid(view: View<Scene, State, ModeMove>, l: Layout): ModeLaid {
    const now = { taken: this.chosen ?? null, answered: this.showing(view) !== undefined };
    return this.#panel.laid(view.scene, view.state, l.width, l.look, now);
  }

  protected override buttons(): readonly string[] {
    return [KEEP_PART];
  }

  protected shown(view: View<Scene, State, ModeMove>, l: Layout): readonly StagePart[] {
    return this.#laid(view, l).parts;
  }

  protected reach(view: View<Scene, State, ModeMove>, l: Layout): readonly ModeTarget[] {
    return this.#laid(view, l).targets;
  }

  protected override refuses(scene: Scene): boolean {
    return this.#panel.refuses(scene);
  }

  // The layout lives by the scene, the width and the words alone.
  protected turned(): void {}

  protected override spoken(): void {
    this.owed = true;
    this.refuse("");
    this.relay();
  }

  override shows(showing: ModeShowing, version: number): void {
    this.owed = true;
    super.shows(showing, version);
  }

  // The targets change with the card taken up and the cards laid: the cursor stays where the
  // learner acted, and on a card taken back out of a heap, where it stands in the tray.
  #stand(id: string): void {
    this.refocus(id.replace(/^laid-/, "card-"));
    this.refocus(id);
  }

  protected override letGo(): boolean {
    const under = this.aimed;
    if (!super.letGo()) return false;
    if (under !== undefined) this.#stand(under.id);
    this.lay();
    return true;
  }

  override clear(): void {
    if (this.view !== undefined && this.showing(this.view) !== undefined) this.owed = true;
    super.clear();
  }

  protected entered(view: View<Scene, State, ModeMove>, l: Layout, target: ModeTarget): void {
    const { tap } = target;
    if ("tell" in tap) {
      this.refuse(tap.tell);
      this.lay();
      return;
    }
    if ("take" in tap) {
      if (this.chosen === tap.take) {
        this.#stand(target.id);
        this.letGo();
        return;
      }
      this.chosen = tap.take;
      this.owed = true;
      this.refuse("");
      this.#stand(target.id);
      this.lay();
      this.#say(view, l, target.id);
      return;
    }
    const taken = this.surface.play(tap.play);
    if (!taken.ok) this.refuse(whyRefused(l.look.says, taken.reason));
    else if (this.view !== undefined && this.layout !== undefined) {
      this.refuse("");
      this.#say(this.view, this.layout, target.id);
      this.#stand(target.id);
    }
    this.lay();
  }

  // What a tap did, to a screen reader: the look of the part it landed on, where it still stands.
  #say(view: View<Scene, State, ModeMove>, l: Layout, id: string): void {
    const part = this.shown(view, l).find((one) => one.id === id);
    if (part !== undefined) this.say([part.label, part.look].filter((w) => w !== "").join(", "));
  }

  protected draw(view: View<Scene, State, ModeMove>, l: Layout, cursor: string | undefined): Laid {
    const { figures, parts } = this.#laid(view, l);
    const { panel, keys } = l.look.says[view.scene.mode];
    const boxes = new Map<string, Box>(parts.map((part) => [part.id, part.box]));
    const marks = allMarks<State, ModeMove>(
      ({ move }) => this.#panel.tapped(view.scene, move, view.state),
      view.lesson,
      undefined,
      this.highlights,
      cursor,
    );
    return {
      label: panel,
      keys,
      figures: [
        ...figures.map(({ room, ...drawn }) =>
          room === undefined ? this.figure(drawn) : this.roomed(drawn, room),
        ),
        ...this.marked(marks, boxes, (mark, box) => markBox(mark, box, l)),
      ],
    };
  }
}

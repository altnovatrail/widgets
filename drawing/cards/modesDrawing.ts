// The drawing of cards as the shell takes it: one panel for each of the kind's modes, by the scene
// laid. Cards in groups and circles have a drawing of their own; every other mode is a panel that
// one drawing plays. A lesson's view that lays a scene of another mode takes the panel laid away and
// starts that one in the same document, with the settings and the highlights that stand; the widget
// then asks its size anew.
import {
  type AnyMove,
  type AnyScene,
  type AnyState,
  type ModeName,
  modeOf,
} from "../../kinds/cards/modes.js";
import type { Size } from "../../shell/messages.js";
import type { Change, Drawing, DrawnPart, Settings, Surface, View } from "../../shell/widget.js";
import type { SceneShowings } from "../handles.js";
import { CardsDrawing } from "./cardsDrawing.js";
import { heapsPanel } from "./heaps.js";
import { ModeDrawing } from "./modeDrawing.js";
import type { ModeShowing } from "./modePanel.js";
import { placesPanel } from "./places.js";
import { setPanel } from "./set.js";
import type { AnswerShown, Showings } from "./showing.js";

type Seen = View<AnyScene, AnyState, AnyMove>;

/** The panel of a mode in the document, which gives way to another's. */
type Panel = Required<Omit<Drawing<AnyScene, AnyState, AnyMove>, "start">> & {
  start(view: Seen, settings: Settings): void;
  leave(): void;
  focus(): void;
};
/** What the tutor shows of the answer: of cards in groups by one member, of the modes by the other. */
type Answers = Partial<Showings & SceneShowings<ModeShowing>>;

type Makes = (doc: Document, surface: Surface<AnyMove>) => Panel & Answers;

// The table holds every mode's drawing by one type: each is given its own mode's scenes, states and
// showings alone, by the scene of the view.
const drawings: Readonly<Record<ModeName | "things", Makes>> = {
  things: (doc, surface) =>
    new CardsDrawing(doc, surface as Surface<never>) as unknown as Panel & Showings,
  heaps: (doc, surface) =>
    new ModeDrawing(doc, surface as Surface<never>, heapsPanel) as unknown as Panel & Answers,
  set: (doc, surface) =>
    new ModeDrawing(doc, surface as Surface<never>, setPanel) as unknown as Panel & Answers,
  places: (doc, surface) =>
    new ModeDrawing(doc, surface as Surface<never>, placesPanel) as unknown as Panel & Answers,
};

export class ModesDrawing
  implements Drawing<AnyScene, AnyState, AnyMove>, Showings, SceneShowings<ModeShowing>
{
  readonly #doc: Document;
  readonly #surface: Surface<AnyMove>;
  #laid?: { readonly mode: ModeName | null; readonly panel: Panel & Answers };
  #settings?: Settings;
  #highlights: readonly string[] = [];

  constructor(doc: Document, surface: Surface<AnyMove>) {
    this.#doc = doc;
    this.#surface = surface;
  }

  start(view: Seen, settings: Settings): void {
    this.#settings = settings;
    this.#start(view);
  }

  show(view: Seen, change: Change<AnyMove>): void {
    const laid = this.#laid;
    if (laid === undefined) return;
    if (laid.mode === modeOf(view.scene)) {
      laid.panel.show(view, change);
      return;
    }
    // A learner at the keys stays at them: the focus would fall to the document with the element
    // that held it.
    const active = this.#doc.activeElement;
    const keyed = active !== null && active !== this.#doc.body;
    laid.panel.leave();
    const next = this.#start(view);
    next.highlight(this.#highlights);
    if (keyed) next.focus();
    this.#surface.resized();
  }

  settings(settings: Settings): void {
    this.#settings = settings;
    this.#laid?.panel.settings(settings);
  }

  parts(): readonly DrawnPart[] | undefined {
    return this.#laid?.panel.parts();
  }

  size(): Size {
    return this.#laid?.panel.size() ?? { ratio: 2 };
  }

  highlight(parts: readonly string[]): void {
    this.#highlights = parts;
    this.#laid?.panel.highlight(parts);
  }

  clear(): void {
    this.#laid?.panel.clear();
  }

  camera(parts: readonly string[]): void {
    this.#laid?.panel.camera(parts);
  }

  // The handle reads the answer off the scene laid, so it is that scene's mode's.
  answer(shown: AnswerShown): void {
    this.#laid?.panel.answer?.(shown);
  }

  shows(showing: ModeShowing, version: number): void {
    this.#laid?.panel.shows?.(showing, version);
  }

  // Starts the panel of the view's scene in the document, in place of whatever lies there.
  #start(view: Seen): Panel {
    const mode = modeOf(view.scene);
    const panel = drawings[mode ?? "things"](this.#doc, this.#surface);
    this.#laid = { mode, panel };
    panel.start(view, this.#settings as Settings);
    return panel;
  }
}

// The drawing of bars as the shell takes it: one panel for each of the kind's modes, by the scene
// laid. Things in groups and rows, strips of amounts and heads with their points have a drawing
// each; every other mode is a panel that one drawing plays. A lesson's view that lays a scene of
// another mode takes the panel laid away and starts that one in the same document, with the
// settings and the highlights that stand; the widget then asks its size anew.
import type { Json } from "../../cores/kind.js";
import {
  type AnyMove,
  type AnyScene,
  type AnyState,
  type ModeName,
  modeOf,
} from "../../kinds/bars/modes.js";
import type { Size } from "../../shell/messages.js";
import type { Change, Drawing, DrawnPart, Settings, Surface, View } from "../../shell/widget.js";
import type { SceneShowings } from "../handles.js";
import { BarsDrawing } from "./barsDrawing.js";
import { doublingPanel } from "./doublingShown.js";
import { jobPanel } from "./jobShown.js";
import { leastPanel } from "./leastShown.js";
import { ModeDrawing } from "./modeDrawing.js";
import type { ModePanel } from "./modePanel.js";
import { percentPanel } from "./percentShown.js";
import { plansPanel } from "./plansShown.js";
import { PointsDrawing } from "./pointsDrawing.js";
import { ratioPanel } from "./ratioShown.js";
import type { AnyShowing } from "./show.js";
import { storePanel } from "./storeShown.js";
import { StripsDrawing } from "./stripsDrawing.js";
import { tenfoldPanel } from "./tenfoldShown.js";

type Seen = View<AnyScene, AnyState, AnyMove>;

/** The panel of a mode in the document, which gives way to another's. */
type Panel = Required<Omit<Drawing<AnyScene, AnyState, AnyMove>, "shows" | "start">> &
  SceneShowings<AnyShowing> & {
    start(view: Seen, settings: Settings): void;
    leave(): void;
    focus(): void;
  };

type Makes = (doc: Document, surface: Surface<AnyMove>) => Panel;

// The table holds every mode's drawing by one type: each is given its own mode's scenes, states
// and showings alone, by the scene of the view.
const drawn =
  (Mode: new (doc: Document, surface: never) => unknown): Makes =>
  (doc, surface) =>
    new Mode(doc, surface as never) as Panel;

const panelled =
  <
    Scene,
    State extends Json,
    Move extends Json,
    Layout extends Size & { height: number; width: number },
  >(
    panel: ModePanel<Scene, State, Move, Layout>,
  ): Makes =>
  (doc, surface) =>
    new ModeDrawing(doc, surface as unknown as Surface<Move>, panel) as unknown as Panel;

const drawings: Readonly<Record<ModeName | "things", Makes>> = {
  things: drawn(BarsDrawing),
  strips: drawn(StripsDrawing),
  points: drawn(PointsDrawing),
  ratio: panelled(ratioPanel),
  percent: panelled(percentPanel),
  plans: panelled(plansPanel),
  job: panelled(jobPanel),
  doubling: panelled(doublingPanel),
  tenfold: panelled(tenfoldPanel),
  least: panelled(leastPanel),
  store: panelled(storePanel),
};

export class ModesDrawing
  implements Drawing<AnyScene, AnyState, AnyMove>, SceneShowings<AnyShowing>
{
  readonly #doc: Document;
  readonly #surface: Surface<AnyMove>;
  #laid?: { readonly mode: ModeName | null; readonly panel: Panel };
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

  // The handles read a showing off the scene laid, so it is that scene's mode's.
  shows(showing: AnyShowing, version: number): void {
    this.#laid?.panel.shows(showing, version);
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

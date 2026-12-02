// The test kind's drawing: a die the learner taps to roll and the faces rolled beside it, as one
// part. It runs in the engines alone; what its part shows is `look` of widget.ts.
import type { Size } from "../../protocol/messages.js";
import type { Change, Drawing, DrawnPart, Settings, Surface, View } from "../../shell/widget.js";
import type { Move, Scene, State } from "./kind.js";
import { look } from "./widget.js";

export class DiceDrawing implements Drawing<Scene, State, Move> {
  readonly #doc: Document;
  readonly #surface: Surface<Move>;
  #die?: HTMLButtonElement;
  #rolls?: HTMLElement;
  #state: State = { rolls: [] };

  constructor(doc: Document, surface: Surface<Move>) {
    this.#doc = doc;
    this.#surface = surface;
  }

  start(view: View<Scene, State, Move>, settings: Settings): void {
    const doc = this.#doc;
    const root = doc.createElement("main");
    const die = doc.createElement("button");
    die.type = "button";
    die.className = "die";
    die.addEventListener("click", () => this.#surface.play({ roll: {} }));
    const rolls = doc.createElement("p");
    rolls.className = "rolls";
    rolls.setAttribute("aria-live", "polite");
    root.append(die, rolls);
    doc.body.replaceChildren(root);
    this.#die = die;
    this.#rolls = rolls;
    new ResizeObserver(() => this.#surface.settled()).observe(root);
    this.settings(settings);
    this.show(view, { animate: false });
  }

  show(view: View<Scene, State, Move>, _change: Change<Move>): void {
    this.#state = view.state;
    const die = this.#die as HTMLButtonElement;
    die.textContent = String(view.state.rolls.at(-1) ?? "?");
    (this.#rolls as HTMLElement).textContent = look(view.state);
  }

  settings(settings: Settings): void {
    const html = this.#doc.documentElement;
    html.dataset.theme = settings.theme;
    html.lang = settings.language;
  }

  parts(): readonly DrawnPart[] | undefined {
    const die = this.#die;
    if (die === undefined) return undefined;
    const { x, y, width, height } = die.getBoundingClientRect();
    return [{ id: "die", label: "The die", box: { x, y, width, height }, look: look(this.#state) }];
  }

  size(): Size {
    return { ratio: 4 };
  }

  highlight(parts: readonly string[]): void {
    this.#die?.classList.toggle("highlighted", parts.includes("die"));
  }

  clear(): void {}
}

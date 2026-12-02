// The bar over the sheet, which both drawings of cells lay: the learner's undo and reset, the
// switch of the view where the canvas draws the sheet, what the drawing says of a move refused or a
// cell reached by keys, and what the solver says. Ctrl or Cmd with Z undoes anywhere in the widget.
import type { Language } from "./text.js";
import { text } from "./text.js";

/** The bar, laid in its element. */
export interface Bar {
  readonly element: HTMLElement;
  /** Writes the buttons' words in a language. */
  words(lang: Language): void;
  /** Says the words, for the eye and for a screen reader. */
  say(words: string): void;
  /** Writes the solver's lines, hidden where there are none. */
  solver(lines: readonly string[]): void;
  /** Names the view the switch goes to, or hides it where there is none. */
  view(label: string | undefined): void;
  /** Takes the widget's undo by keys away. */
  stop(): void;
}

/** What the bar's buttons do. */
export interface Acts {
  undo(): void;
  reset(): void;
  view(): void;
}

export function bar(doc: Document, acts: Acts): Bar {
  const element = doc.createElement("div");
  element.className = "bar";
  const button = (kind: string, act: () => void) => {
    const b = doc.createElement("button");
    b.type = "button";
    b.className = kind;
    b.addEventListener("click", act);
    return b;
  };
  const undo = button("undo", () => acts.undo());
  const reset = button("reset", () => acts.reset());
  const view = button("view", () => acts.view());
  view.hidden = true;
  const status = doc.createElement("p");
  status.className = "status";
  status.setAttribute("aria-live", "polite");
  const solver = doc.createElement("p");
  solver.className = "solver";
  element.append(undo, reset, view, status, solver);
  const keys = (event: KeyboardEvent) => {
    const chord = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey;
    if (chord && event.key.toLowerCase() === "z") {
      event.preventDefault();
      acts.undo();
    }
  };
  doc.addEventListener("keydown", keys);
  return {
    element,
    words(lang) {
      const said = text(lang);
      undo.textContent = said.undo;
      reset.textContent = said.reset;
    },
    say(words) {
      status.textContent = words;
    },
    solver(lines) {
      solver.textContent = lines.join(" — ");
      solver.hidden = lines.length === 0;
    },
    view(label) {
      view.hidden = label === undefined;
      view.textContent = label ?? "";
    },
    stop() {
      doc.removeEventListener("keydown", keys);
    },
  };
}

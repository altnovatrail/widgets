// The bar over the line: the learner's undo and reset, and what the drawing says of a move refused
// or a place reached by keys. Ctrl or Cmd with Z undoes anywhere in the widget.
import { type Language, text } from "./text.js";

/** The bar, laid in its element. */
export interface Bar {
  readonly element: HTMLElement;
  /** Writes the buttons' words in a language. */
  words(lang: Language): void;
  /** Says the words, for the eye and for a screen reader. */
  say(words: string): void;
}

/** What the bar's buttons do. */
export interface Acts {
  undo(): void;
  reset(): void;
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
  const status = doc.createElement("p");
  status.className = "status";
  status.setAttribute("aria-live", "polite");
  element.append(undo, reset, status);
  doc.addEventListener("keydown", (event) => {
    const chord = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey;
    if (chord && event.key.toLowerCase() === "z") {
      event.preventDefault();
      acts.undo();
    }
  });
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
  };
}

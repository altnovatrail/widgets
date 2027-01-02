// The bar over the line: the learner's undo and reset, hidden where the moves are the host's, what
// the drawing says of a move refused or a place reached by keys, and what the solver says. Ctrl or
// Cmd with Z undoes anywhere in the widget, in any layout of the keyboard.
import { keyLetter } from "../keys.js";
import { type Language, text } from "./text.js";

/** The bar, laid in its element. */
export interface Bar {
  readonly element: HTMLElement;
  /**
   * Stands the line the bar says its words on after an element, where it keeps its room, as under a
   * log a finger saws, so that a refusal moves nothing; in the bar, by its buttons, with none.
   */
  saysAfter(element: Element | undefined): void;
  /** Writes the buttons' words in a language. */
  words(lang: Language): void;
  /** Says the words, for the eye and for a screen reader. */
  say(words: string): void;
  /**
   * Keeps room in the bar for each of the words given, so that saying any of them leaves the bar's
   * height as it is; none, and the words take room only while they are said.
   */
  keep(room: readonly string[]): void;
  /** Writes the solver's lines, hidden where there are none. */
  solver(lines: readonly string[]): void;
  /**
   * Shows the buttons of undo and reset where the learner makes moves on the widget, and hides them
   * where the host takes every touch, their room kept so that nothing under the bar moves; the
   * undo's chord is the page's then.
   */
  moves(learner: boolean): void;
}

/** What the bar's buttons do. */
export interface Acts {
  undo(): void;
  reset(): void;
}

/** The bar in a document, whose keys it listens to until the signal ends it. */
export function bar(doc: Document, acts: Acts, signal: AbortSignal): Bar {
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
  // The words said and, hidden in the same place of a grid, the words kept room for: the place is
  // as tall as the tallest, whatever is said.
  const said = doc.createElement("div");
  said.className = "said";
  const room = doc.createElement("div");
  room.className = "room";
  room.setAttribute("aria-hidden", "true");
  said.append(status, room);
  let kept = "";
  const solver = doc.createElement("p");
  solver.className = "solver";
  solver.hidden = true;
  element.append(undo, reset, said, solver);
  doc.addEventListener(
    "keydown",
    (event) => {
      // While the host takes every touch the key is the page's, not the widget's.
      if (element.hasAttribute("data-host-moves")) return;
      const chord = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey;
      if (chord && keyLetter(event.key, event.code) === "z") {
        event.preventDefault();
        acts.undo();
      }
    },
    { signal },
  );
  return {
    element,
    saysAfter(after) {
      // Moved only where it stands elsewhere: a line taken out and put back is said anew.
      if (after === undefined) {
        if (status.parentElement !== said) said.prepend(status);
      } else if (after.nextElementSibling !== status) after.after(status);
    },
    words(lang) {
      const words = text(lang);
      undo.textContent = words.undo;
      reset.textContent = words.reset;
    },
    say(words) {
      status.textContent = words;
    },
    keep(lines) {
      const joined = lines.join("\n");
      if (joined === kept) return;
      kept = joined;
      said.classList.toggle("kept", lines.length > 0);
      room.replaceChildren(
        ...lines.map((line) => {
          const p = doc.createElement("p");
          p.textContent = line;
          return p;
        }),
      );
    },
    solver(lines) {
      solver.textContent = lines.join(" — ");
      solver.hidden = lines.length === 0;
    },
    moves(learner) {
      element.toggleAttribute("data-host-moves", !learner);
    },
  };
}

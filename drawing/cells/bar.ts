// The bar over the sheet: the learner's undo and reset, hidden where the moves are the host's, the
// switch of the view, what the drawing says of a move refused or a cell reached by keys, and what
// the solver says. Ctrl or Cmd with Z undoes anywhere in the widget, in any layout of the keyboard.
import { keyLetter } from "../keys.js";
import type { Language } from "./text.js";
import { text } from "./text.js";

/** The bar, laid in its element. */
export interface Bar {
  readonly element: HTMLElement;
  /** Writes the buttons' words in a language. */
  words(lang: Language): void;
  /** Says the words, for the eye and for a screen reader; nothing said, the words at rest. */
  say(words: string): void;
  /**
   * Keeps the words to say while nothing else is said, and room for each of the words given, so
   * that saying any of them leaves the bar's height as it is.
   */
  keep(rest: string, room: readonly string[]): void;
  /** Writes the solver's lines, hidden where there are none. */
  solver(lines: readonly string[]): void;
  /** Names the view the switch goes to. */
  view(label: string): void;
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
  view(): void;
}

/**
 * The bar, laid in an element of its own. It listens to the document's keys until the signal
 * given ends, as the drawing does once it is taken away.
 */
export function bar(doc: Document, acts: Acts, until: AbortSignal): Bar {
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
  // The words said and, hidden in the same place of a grid, the words kept room for: the place is
  // as tall as the tallest, whatever is said.
  const said = doc.createElement("div");
  said.className = "said";
  const status = doc.createElement("p");
  status.className = "status";
  status.setAttribute("aria-live", "polite");
  const room = doc.createElement("div");
  room.className = "room";
  room.setAttribute("aria-hidden", "true");
  said.append(status, room);
  const solver = doc.createElement("p");
  solver.className = "solver";
  element.append(undo, reset, view, said, solver);
  let rest = "";
  let spoken = "";
  let kept = "";
  // Words written again as they stand would be read out again by a screen reader.
  const show = (words: string) => {
    if (status.textContent !== words) status.textContent = words;
  };
  const keys = (event: KeyboardEvent) => {
    // While the host takes every touch the key is the page's, not the widget's.
    if (element.hasAttribute("data-host-moves")) return;
    const chord = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey;
    if (chord && keyLetter(event.key, event.code) === "z") {
      event.preventDefault();
      acts.undo();
    }
  };
  doc.addEventListener("keydown", keys, { signal: until });
  return {
    element,
    words(lang) {
      const said = text(lang);
      undo.textContent = said.undo;
      reset.textContent = said.reset;
    },
    say(words) {
      spoken = words;
      show(words === "" ? rest : words);
    },
    keep(words, lines) {
      rest = words;
      if (spoken === "") show(rest);
      const joined = lines.join("\n");
      if (joined === kept) return;
      kept = joined;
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
    view(label) {
      view.textContent = label;
    },
    moves(learner) {
      element.toggleAttribute("data-host-moves", !learner);
    },
  };
}

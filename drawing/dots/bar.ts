// The bar over a text of digits: the learner's undo and reset, line's own, where the learner moves
// the sticks of a text, `undoes` of symbols.ts — a stick moved back counts a move more, so without
// them a wrong move could never be taken back to one, and a finger has no key chord. Hidden, their
// room kept, where the host takes every touch, so that the text stands where it stood when the
// moves become the learner's.
import type { Scene } from "../../kinds/dots/kind.js";
import { undoes } from "./symbols.js";
import { type Language, said } from "./text.js";

/** The bar, laid in its element. */
export interface Bar {
  readonly element: HTMLElement;
  /** Lays the bar over a scene, or takes it away with its room. */
  over(scene: Scene): void;
  /** Writes the buttons' words in a language. */
  words(lang: Language): void;
  /**
   * Shows the buttons where the learner makes moves on the widget, and hides them where the host
   * takes every touch, their room kept.
   */
  moves(learner: boolean): void;
}

/** What the bar's buttons do. */
export interface Acts {
  undo(): void;
  reset(): void;
}

export function bar(doc: Document, acts: Acts): Bar {
  const element = doc.createElement("div");
  element.className = "bar";
  element.hidden = true;
  const button = (name: string, act: () => void) => {
    const b = doc.createElement("button");
    b.type = "button";
    b.className = name;
    b.addEventListener("click", act);
    return b;
  };
  const undo = button("undo", () => acts.undo());
  const reset = button("reset", () => acts.reset());
  element.append(undo, reset);
  return {
    element,
    over(scene) {
      element.hidden = !undoes(scene);
    },
    words(lang) {
      const w = said(lang);
      undo.textContent = w.undo;
      reset.textContent = w.reset;
    },
    moves(learner) {
      element.toggleAttribute("data-host-moves", !learner);
    },
  };
}

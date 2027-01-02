// The tag «Hint» over a panel, in the widget's document: what the panel has laid is measured where it
// stands, `hintTag.ts` works out the place, and the tag is laid there, taking no touch and no room.
// It is one element of HTML for every kind, whether its panel is an SVG or a canvas, so that it is as
// large on a panel the camera has come near as on the whole of it.
import type { DrawnPart } from "../shell/widget.js";
import type { Box } from "./frame.js";
import { hintWord, outlineOf, tagPlace } from "./hintTag.js";
import type { Language } from "./line/text.js";

/** The share of a text's box in an SVG above and below its letters, its face's room for accents. */
const LEADING = 0.15;
/** `NodeFilter.SHOW_TEXT`, which a drawing, reaching no global of the page, has no name for. */
const TEXT = 4;

export class HintTag {
  readonly #doc: Document;
  #element?: HTMLElement;
  /** What the tag was last laid by, and where: it stays there while the hint shows the same. */
  #laid?: { readonly by: string; readonly at: Box };

  constructor(doc: Document) {
    this.#doc = doc;
  }

  /**
   * Lays the tag by the parts a hint shows, by their IDs, or takes it away where none of them is on
   * the panel. `root` is the whole drawing, and the parts' boxes are as the shell is told them, as
   * those of the words a canvas has `painted`, which are no text of the document.
   */
  lay(
    ids: readonly string[],
    root: Element | undefined,
    parts: readonly DrawnPart[] | undefined,
    lang: Language,
    painted: readonly Box[] = [],
  ): void {
    const boxes = new Map(parts?.map(({ id, box }) => [id, box]));
    const named = ids.flatMap((id) => boxes.get(id) ?? []);
    if (named.length === 0 || root === undefined) {
      this.remove();
      return;
    }
    const tag = this.#made(hintWord(lang));
    const marks = [...root.querySelectorAll("rect.mark.highlight, circle.mark.highlight")];
    const laid = marks.map((mark) => this.#box(mark));
    const shown = named.map((box) => outlineOf(box, laid));
    const size = { width: tag.offsetWidth, height: tag.offsetHeight };
    const room = {
      panel: this.#box(root),
      named,
      shown,
      words: [...painted, ...this.#words(root)],
      parts: [...boxes.values()],
    };
    const by = JSON.stringify([shown, size, room.panel]);
    const place = tagPlace(size, room, this.#laid?.by === by ? this.#laid.at : undefined);
    if (place === undefined) {
      this.remove();
      return;
    }
    this.#laid = { by, at: place.box };
    tag.style.setProperty("left", `${place.box.x}px`);
    tag.style.setProperty("top", `${place.box.y}px`);
    tag.toggleAttribute("data-over", !place.free);
  }

  remove(): void {
    this.#element?.remove();
    this.#laid = undefined;
  }

  #made(words: string): HTMLElement {
    const tag = this.#element ?? this.#doc.createElement("span");
    this.#element = tag;
    tag.className = "hint-tag";
    // The host says the hint in words; the tag only ties them to the part.
    tag.setAttribute("aria-hidden", "true");
    if (tag.textContent !== words) tag.textContent = words;
    if (!tag.isConnected) this.#doc.body.append(tag);
    return tag;
  }

  /** An element's box on the document, as the parts' boxes are, less its face's leading. */
  #box(element: Element, leading = 0): Box {
    const scroller = this.#doc.scrollingElement;
    const { left, top, width, height } = element.getBoundingClientRect();
    return {
      x: left + (scroller?.scrollLeft ?? 0),
      y: top + (scroller?.scrollTop ?? 0) + height * leading,
      width,
      height: height * (1 - 2 * leading),
    };
  }

  /** The boxes of everything the drawing has written in sight. */
  #words(root: Element): readonly Box[] {
    const texts = this.#doc.createTreeWalker(root, TEXT);
    const written = new Set<Element>();
    while (texts.nextNode() !== null) {
      const { parentElement: element, textContent } = texts.currentNode;
      if (element !== null && (textContent ?? "").trim() !== "") written.add(element);
    }
    // A pill is its words' ground: a tag over its end would read as one with it.
    return [...written, ...root.querySelectorAll(".pill")]
      .filter((each) => each.checkVisibility?.({ visibilityProperty: true }) ?? true)
      .map((each) => this.#box(each, "ownerSVGElement" in each ? LEADING : 0));
  }
}

// Every part a kind reports with an outline, as the platform's host reads it: on every state every
// scene vector of every kind that reports outlines reaches — cards, cells seen flat, cycle's dials,
// wheels, pages, strips, clocks that part and rings, dots, line's rings, solids and sums —, laid at
// a phone's panel, an iPad's, the test host's and a wide one, each polygon lies within its part's
// box by the very comparison the platform's host makes, in floating point and with no slack, and
// the host takes the parts whole; on the stage, and again on the screen, the stage framed by a
// camera and the panel at an origin of the page off the pixels' grid.
import { describe, expect, test } from "vitest";
import { things as cards } from "../kinds/cards/index.ts";
import { columnId } from "../kinds/cards/parts.ts";
import { cells } from "../kinds/cells/index.ts";
import type { Scene as CellsScene } from "../kinds/cells/kind.ts";
import { cycle } from "../kinds/cycle/index.ts";
import { onDrift, onPage, onRing, onWheel } from "../kinds/cycle/kind.ts";
import { dots } from "../kinds/dots/index.ts";
import { line } from "../kinds/line/index.ts";
import type { Scene as LineScene } from "../kinds/line/kind.ts";
import { solids } from "../kinds/solids/index.ts";
import { sums } from "../kinds/sums/index.ts";
import { PAGE_WIDTH } from "../template/host.ts";
import { layout as cardsLayout } from "./cards/layout.ts";
import { panelParts as cardsParts } from "./cards/showing.ts";
import { flatLayout, flatParts } from "./cells/flat.ts";
import { driftLayout } from "./cycle/drift.ts";
import { driftHeldOf, driftShownParts } from "./cycle/driftShowing.ts";
import { layout as dialLayout } from "./cycle/layout.ts";
import { pageAt, pageLayout } from "./cycle/page.ts";
import { pageHeldOf, pageShownParts } from "./cycle/pageShowing.ts";
import { ringLayout } from "./cycle/ring.ts";
import { ringHeldOf, ringShownParts } from "./cycle/ringShowing.ts";
import { heldOf as dialHeldOf, shownParts as dialParts } from "./cycle/showing.ts";
import { wheelLayout } from "./cycle/wheel.ts";
import { wheelHeldOf, wheelShownParts } from "./cycle/wheelShowing.ts";
import { layout as dotsLayout } from "./dots/layout.ts";
import {
  heldOf as dotsHeldOf,
  stateLaid as dotsLaid,
  shownParts as dotsParts,
  sized,
} from "./dots/showing.ts";
import { fitOf, framing } from "./frame.ts";
import { layout as lineLayout } from "./line/layout.ts";
import { picture, raised, stageParts, stillPosts } from "./line/picture.ts";
import { partsOnScreen, type StagePart } from "./panel.ts";
import { refusedParts } from "./partsFit.fixture.ts";
import { layout as solidsLayout } from "./solids/layout.ts";
import { shown as solidsShown } from "./solids/showing.ts";
import { panelLayout } from "./sums/layout.ts";
import { totalsLaid } from "./sums/showings.ts";
import { partsOf as sumsParts } from "./sums/shown.ts";
import { targetParts } from "./sums/targetShown.ts";
import { PANEL, vectorsOf } from "./vectors.fixture.ts";

/** A phone's panel, an iPad's, the test host's and one wider than any sheet. */
const WIDTHS = [PANEL, 630, PAGE_WIDTH, 1024] as const;

/** A panel's corner on the page off the pixels' grid, as a sheet scrolled and centred lays it. */
const ORIGIN = { x: 17.3, y: 241.9 };

const folder = (kind: string) => new URL(`../kinds/${kind}/vectors/`, import.meta.url);

/**
 * Each kind that reports outlines: the parts its panel shows of each state of a vector at a width.
 */
interface Panel {
  readonly kind: string;
  readonly vectors: readonly { readonly file: string; readonly states: readonly unknown[] }[];
  readonly parts: (file: string, width: number) => readonly (readonly StagePart[])[];
}

function panelOf<Scene, State>(
  kind: string,
  reads: Parameters<typeof vectorsOf<Scene, State>>[1],
  keep: (scene: Scene) => boolean,
  partsAt: (scene: Scene, states: readonly State[], width: number) => readonly StagePart[][],
): Panel {
  const vectors = vectorsOf(folder(kind), reads).filter((v) => keep(v.scene));
  const byFile = new Map(vectors.map((v) => [v.file, v] as const));
  return {
    kind,
    vectors,
    parts: (file, width) => {
      const v = byFile.get(file);
      return v === undefined ? [] : partsAt(v.scene, v.states, width);
    },
  };
}

const all = () => true;

const PANELS: readonly Panel[] = [
  // A row of the table is outlined where a step hides a column between two shown: laid with
  // nothing hidden, and with each column hidden in turn.
  panelOf("cards", cards, all, (scene, states, width) => {
    const hiding = [[], ...(scene.table?.columns ?? []).map((c) => [columnId(c.id)])];
    return hiding.flatMap((hidden) => {
      const l = cardsLayout(scene, width, hidden);
      return states.map((state) => [...cardsParts(scene, state, l, "en")]);
    });
  }),
  panelOf(
    "cells",
    cells,
    (scene: CellsScene) => scene.view === "flat",
    (scene, states, width) => {
      const l = flatLayout(scene, width);
      return states.map((state) => [...flatParts(scene, state, l, "en")]);
    },
  ),
  panelOf("cycle", cycle, all, (scene, states, width) => {
    if (onWheel(scene)) {
      const l = wheelLayout(scene, width);
      return states.map((s) => wheelShownParts(scene, l, wheelHeldOf(scene, s), "en"));
    }
    if (onPage(scene)) {
      const l = pageLayout(scene, width);
      return states.map((s) =>
        pageShownParts(scene, pageAt(scene, l, s), pageHeldOf(scene, s), "en"),
      );
    }
    if (onDrift(scene)) {
      const l = driftLayout(scene, width);
      return states.map((s) => driftShownParts(l, driftHeldOf(scene, s), "en"));
    }
    if (onRing(scene)) {
      const l = ringLayout(scene, width);
      return states.map((s) => ringShownParts(l, ringHeldOf(scene, s), "en"));
    }
    const l = dialLayout(scene, width);
    return states.map((s) => dialParts(l, dialHeldOf(scene, s), "en"));
  }),
  panelOf("dots", dots, all, (scene, states, width) => {
    const laid = dotsLayout(scene, width);
    return states.map((state) => {
      const l = sized(laid, scene, state);
      const held = dotsHeldOf(scene, state);
      return dotsParts(l, held, dotsLaid(l, held), "en");
    });
  }),
  // A line reports the gaps of a ring by the frames of their hops.
  panelOf(
    "line",
    line,
    (scene: LineScene) => scene.line.closed,
    (scene, states, width) =>
      states.map((state) => {
        const shown = picture(scene, state);
        const l = lineLayout(scene.line, width, raised(shown), shown.posted, stillPosts(shown));
        return stageParts(shown, l, "en");
      }),
  ),
  panelOf("solids", solids, all, (scene, states, width) => {
    const l = solidsLayout(scene, width, "en");
    return states.map((state) => [...solidsShown(scene, state, l, "en", null).parts]);
  }),
  panelOf("sums", sums, all, (scene, states, width) => {
    const l = totalsLaid(panelLayout(scene, width), undefined);
    return states.map((state) =>
      l.target === null
        ? sumsParts(l, scene, state, "en")
        : targetParts(l.target, scene, state, "en"),
    );
  }),
];

/** The parts on the screen, a camera framing the first part with an outline. */
function framed(parts: readonly StagePart[]): StagePart[] {
  const width = Math.max(1, ...parts.map((p) => p.box.x + p.box.width));
  const height = Math.max(1, ...parts.map((p) => p.box.y + p.box.height));
  const stage = { width, height };
  const first = parts.find((p) => p.outline !== undefined);
  const view = framing(stage, first === undefined ? [] : [first.box]);
  return partsOnScreen(parts, fitOf(view, stage), ORIGIN);
}

describe("every part with an outline, as the platform's host reads it", () => {
  test("is tried on every kind that reports outlines, on scenes that report them", {
    timeout: 60_000,
  }, () => {
    for (const panel of PANELS) {
      const outlined = panel.vectors.some(({ file }) =>
        panel.parts(file, PANEL).some((parts) => parts.some((p) => p.outline !== undefined)),
      );
      expect(outlined, panel.kind).toBe(true);
    }
  });

  for (const panel of PANELS) {
    for (const { file } of panel.vectors) {
      test(`${panel.kind} ${file}: within its box on the stage and on the screen, at every width and state`, () => {
        for (const width of WIDTHS) {
          for (const [i, parts] of panel.parts(file, width).entries()) {
            const at = `at ${width}, state ${i}`;
            expect(refusedParts(parts), `${at}, on the stage`).toEqual([]);
            expect(
              refusedParts(partsOnScreen(parts, fitOf(whole(parts), whole(parts)), ORIGIN)),
              `${at}, on the page`,
            ).toEqual([]);
            expect(refusedParts(framed(parts)), `${at}, framed`).toEqual([]);
          }
        }
      });
    }
  }
});

/** The stage the parts lie on, at least a pixel each way. */
function whole(parts: readonly StagePart[]) {
  return {
    x: 0,
    y: 0,
    width: Math.max(1, ...parts.map((p) => p.box.x + p.box.width)),
    height: Math.max(1, ...parts.map((p) => p.box.y + p.box.height)),
  };
}

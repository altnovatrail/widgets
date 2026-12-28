// The parts of a scene of cycle as the kind gives them from the scene alone, which a module's gate
// holds a step's names to, against those the panel reports on a phone's sheet, the test host and
// an iPad, at the start and at every state the vector's sequences reach: the same IDs in the same
// order on every scene vector of a dial, a wheel, a page, a strip, two clocks that part and a ring,
// a wheel's cells of the days counted after them; and the clocks to choose a lesson's step hides,
// gone from both alike.
import { describe, expect, test } from "vitest";
import { firstOf } from "../../kinds/cycle/pagePlay.ts";
import { hiddenClocks, parts } from "../../kinds/cycle/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { driftLayout } from "./drift.ts";
import { driftHeldOf, driftShownParts } from "./driftShowing.ts";
import { layout } from "./layout.ts";
import { pageAt, pageLayout } from "./page.ts";
import { pageHeldOf, pageShownParts } from "./pageShowing.ts";
import { ringLayout } from "./ring.ts";
import { ringHeldOf, ringShownParts } from "./ringShowing.ts";
import { heldOf, shownParts } from "./showing.ts";
import {
  drifts,
  named,
  namedPage,
  namedWheel,
  PANEL,
  pages,
  rings,
  vectors,
  wheels,
} from "./vectors.fixture.ts";
import { wheelLayout } from "./wheel.ts";
import { cellsLaid, wheelHeldOf, wheelShownParts } from "./wheelShowing.ts";

const WIDTHS = [PANEL, PAGE_WIDTH, 1024];
const idsOf = (list: readonly { readonly id: string }[]) => list.map((p) => p.id);

describe("the parts of the kind", () => {
  test.each(vectors.map(({ file, scene, states }) => [file, scene, states] as const))(
    "are those the panel of a dial reports at every state of %s",
    (_file, scene, states) => {
      const ids = idsOf(parts(scene));
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        for (const state of states) {
          expect(ids, String(width)).toEqual(idsOf(shownParts(l, heldOf(scene, state), "en")));
        }
      }
    },
  );

  test.each(wheels.map(({ file, scene, states }) => [file, scene, states] as const))(
    "are those the panel of a wheel reports at every state of %s, the cells counted after them",
    (_file, scene, states) => {
      const ids = idsOf(parts(scene));
      for (const width of WIDTHS) {
        const l = wheelLayout(scene, width);
        for (const state of states) {
          const held = wheelHeldOf(scene, state);
          const cells = cellsLaid(scene, l, held).map((cell) => `count-${cell.count}`);
          const panel = idsOf(wheelShownParts(scene, l, held, "en"));
          expect([...ids, ...cells], String(width)).toEqual(panel);
        }
      }
    },
  );

  test.each(rings.map(({ file, scene, states }) => [file, scene, states] as const))(
    "are those the panel of a ring reports at every state of %s",
    (_file, scene, states) => {
      const ids = idsOf(parts(scene));
      for (const width of WIDTHS) {
        const l = ringLayout(scene, width);
        for (const state of states) {
          const panel = idsOf(ringShownParts(l, ringHeldOf(scene, state), "en"));
          expect(ids, String(width)).toEqual(panel);
        }
      }
    },
  );

  test.each(pages.map(({ file, scene, states }) => [file, scene, states] as const))(
    "are those the panel of a page or a strip reports at every state of %s",
    (_file, scene, states) => {
      const all = parts(scene);
      for (const width of WIDTHS) {
        const l = pageLayout(scene, width);
        for (const state of states) {
          // The dates of a page whose 1st is laid under no day yet stand nowhere.
          const open = scene.begins && firstOf(scene, state) === null;
          const ids = idsOf(open ? all.filter((part) => part.of !== "date") : all);
          const at = pageAt(scene, l, state);
          const panel = idsOf(pageShownParts(scene, at, pageHeldOf(scene, state), "en"));
          expect(ids, String(width)).toEqual(panel);
        }
      }
    },
  );

  test.each(drifts.map(({ file, scene, states }) => [file, scene, states] as const))(
    "are those the panel of two clocks that part reports at every state of %s",
    (_file, scene, states) => {
      const ids = idsOf(parts(scene));
      for (const width of WIDTHS) {
        const l = driftLayout(scene, width);
        for (const state of states) {
          const panel = idsOf(driftShownParts(l, driftHeldOf(scene, state), "en"));
          expect(ids, String(width)).toEqual(panel);
        }
      }
    },
  );

  test("name the key's clock A whole, its hours, gaps, hands and buttons, and the clocks to choose whole", () => {
    const key = named("cycle-lesson-key");
    const all = parts(key);
    const hours = Array.from({ length: 12 }, (_, i) => `A-${i + 1}`);
    const gaps = Array.from({ length: 12 }, (_, i) => `A-${i + 1}-${((i + 1) % 12) + 1}`);
    expect(idsOf(all)).toEqual([
      "A",
      ...hours,
      ...gaps,
      "A-short",
      "A-long",
      "A-back",
      "A-on",
      "x",
      "y",
      "z",
    ]);
    expect(all.find((p) => p.id === "A-12-1")).toEqual({
      id: "A-12-1",
      of: "gap",
      clock: "A",
      hours: [12, 1],
    });
    expect(all.find((p) => p.id === "A-9")).toEqual({ id: "A-9", of: "hour", clock: "A", hour: 9 });
    expect(all.find((p) => p.id === "A-on")).toEqual({
      id: "A-on",
      of: "button",
      clock: "A",
      button: "on",
    });
    expect(all.filter((p) => p.of === "clock").map((p) => p.id)).toEqual(["A", "x", "y", "z"]);
  });

  test("leave out each clock to choose a step names, every one where each is, and nothing else", () => {
    const key = named("cycle-lesson-key");
    const all = idsOf(parts(key));
    expect(idsOf(parts(key, ["y"]))).toEqual(all.filter((id) => id !== "y"));
    expect(idsOf(parts(key, ["x", "y", "z"]))).toEqual(all.filter((id) => !"xyz".includes(id)));
    expect(hiddenClocks(key, ["x", "y", "z"]).whole).toBe(true);
    expect(hiddenClocks(key, ["x", "A"])).toEqual({ whole: false, members: new Set(["x"]) });
    // The clock that turns, its hours, hands and buttons, and a name of no part hide nothing.
    expect(idsOf(parts(key, ["A", "A-9", "A-9-10", "A-short", "A-on", "w"]))).toEqual(all);
    const riddle = named("cycle-lesson-riddle");
    expect(idsOf(parts(riddle, ["p", "q", "s"]))).toEqual(
      idsOf(parts(riddle)).filter((id) => !["p", "q", "s"].includes(id)),
    );
    // A wheel's day and a page's date never hide.
    const wheel = namedWheel("cycle-wheel-key");
    expect(parts(wheel, ["mon", "peg", "back"])).toEqual(parts(wheel));
    const page = namedPage("cycle-page-asked");
    expect(parts(page, ["1", "head-sun", "peg"])).toEqual(parts(page));
    // The panel reports the same parts with the same clocks hidden.
    for (const hidden of [["x"], ["y"], ["x", "y", "z"]]) {
      for (const width of WIDTHS) {
        const l = layout(key, width, hidden);
        const held = heldOf(key, { hops: { A: 0 }, chosen: null });
        expect(idsOf(shownParts(l, held, "en")), hidden.join(" ")).toEqual(
          idsOf(parts(key, hidden)),
        );
      }
    }
  });

  test("name the riddle's R with no buttons, as it does not turn, and the fork's T with them", () => {
    const riddle = idsOf(parts(named("cycle-lesson-riddle")));
    expect(riddle.slice(-5)).toEqual(["R-short", "R-long", "p", "q", "s"]);
    expect(riddle).toHaveLength(1 + 12 + 12 + 2 + 3);
    const fork = idsOf(parts(named("cycle-lesson-fork")));
    expect(fork.slice(-4)).toEqual(["T-short", "T-long", "T-back", "T-on"]);
  });

  test("name a wheel's days, its gaps round past the last, its sheet, the peg and the buttons a week's hop plays", () => {
    const key = parts(namedWheel("cycle-wheel-key"));
    const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
    expect(key.map((p) => [p.id, p.of])).toEqual([
      ...days.map((day) => [day, "day"]),
      ...days.map((day, i) => [`${day}-${days[(i + 1) % 7]}`, "gap"]),
      ["sheet-sat", "sheet"],
      ["peg", "peg"],
      ["back", "button"],
      ["on", "button"],
      ["week", "button"],
    ]);
    const asked = idsOf(parts(namedWheel("calendar-trip-second-sheet")));
    expect(asked.slice(14)).toEqual(["sheet-fri", "sheet-asked", "peg", "back", "on", "week"]);
  });

  test("name a page's dates, headings and weeks with the peg where it starts; a strip's dates alone", () => {
    const page = parts(namedPage("cycle-page-asked"));
    expect(page.slice(0, 3)).toEqual([
      { id: "1", of: "date" },
      { id: "2", of: "date" },
      { id: "3", of: "date" },
    ]);
    expect(idsOf(page).slice(29)).toEqual([
      "head-sun",
      "head-mon",
      "head-tue",
      "head-wed",
      "head-thu",
      "head-fri",
      "head-sat",
      "week-1",
      "week-2",
      "week-3",
      "week-4",
      "week-5",
      "peg",
      "back",
      "on",
    ]);
    expect(idsOf(parts(namedPage("cycle-page-look")))).not.toContain("peg");
    expect(parts(namedPage("cycle-strip-look"))).toEqual([
      { id: "30", of: "date" },
      { id: "31", of: "date" },
    ]);
  });
});

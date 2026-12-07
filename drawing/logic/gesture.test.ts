// What a touch means on the panel of logic: the targets in the keys' order — the slots a tap
// fills, then the items of Pip's box —, each 24 by 24 or more on every scene vector; a tap on a
// slot that chooses it and lets it go, an item that fills the slot chosen or says why it goes in
// none, an item chosen with no slot, a fill of the member a slot holds already, which the rules
// take; a touch that starts and ends on the same target; and what the panel says after a tap.
import { describe, expect, test } from "vitest";
import { logic } from "../../kinds/logic/index.ts";
import type { Scene, State } from "../../kinds/logic/kind.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { hit, kept, type Target, tap, tapOn, targets } from "./gesture.ts";
import { layout, panelParts } from "./layout.ts";
import { tapSaid } from "./text.ts";
import { named, overlap, PANEL, vectors, within } from "./vectors.fixture.ts";

const centre = (b: Box) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
const target = (scene: Scene, id: string): Target => {
  const t = targets(scene, layout(scene, PANEL)).find((x) => x.id === id);
  if (t === undefined) throw new Error(`no target ${id}`);
  return t;
};
const ids = (scene: Scene) => targets(scene, layout(scene, PANEL)).map((t) => t.id);

const key = named("logic-lesson-key");
const cases = named("logic-cases");
const row = named("logic-row-cases");

describe("the targets", () => {
  test("are the slots of the line of pairs, under the table's columns, then the items of the box", () => {
    expect(ids(key)).toEqual([
      "slot:drum",
      "slot:kite",
      "slot:robot",
      "box-kit",
      "box-remy",
      "box-zuri",
    ]);
  });

  test("leave out a slot whose pair the scene gives: under a name, and under a place of the row", () => {
    expect(ids(cases)).toEqual([
      "slot:ben",
      "slot:cal",
      "box-cap",
      "box-cup",
      "box-pencil",
      "box-untold",
      "box-none",
    ]);
    expect(ids(row)).toEqual(["slot:1", "slot:2", "slot:3", "box-lio", "box-mae", "box-teo"]);
  });

  test("are the items of the box alone where the scene plays no fill, though a row lays slots", () => {
    expect(ids(named("logic-lesson-riddle"))).toEqual(["box-nia", "box-otto", "box-suri"]);
    expect(ids(named("logic-lesson-fork-answer"))).toEqual(["box-lio", "box-mae", "box-teo"]);
  });

  test("are parts the panel reports, each with its part's box", () => {
    for (const { file, scene } of vectors) {
      const l = layout(scene, PANEL);
      const parts = new Map(panelParts(scene, l, "en").map((p) => [p.id, p.box]));
      for (const t of targets(scene, l)) expect(parts.get(t.id), `${file}: ${t.id}`).toEqual(t.box);
    }
  });

  test("are 24 by 24 or more, within the panel and apart, on every scene vector at a phone's widths and an iPad's", () => {
    for (const { file, scene } of vectors) {
      for (const width of [PANEL, 390, PAGE_WIDTH]) {
        const l = layout(scene, width);
        const all = targets(scene, l);
        const panel = { x: 0, y: 0, width: l.width, height: l.height };
        all.forEach((t, i) => {
          const at = `${file} at ${width}: ${t.id}`;
          expect(t.box.width, at).toBeGreaterThanOrEqual(24);
          expect(t.box.height, at).toBeGreaterThanOrEqual(24);
          expect(within(t.box, panel), at).toBe(true);
          for (const other of all.slice(i + 1)) {
            expect(overlap(t.box, other.box), `${at} and ${other.id}`).toBe(false);
          }
        });
      }
    }
  });
});

describe("a tap", () => {
  test("on a slot chooses it, on the slot chosen lets it go, on another chooses that one", () => {
    expect(tapOn(key, target(key, "slot:drum"), null)).toEqual({ slot: "drum", said: "picked" });
    expect(tapOn(key, target(key, "slot:drum"), "drum")).toEqual({ slot: null });
    expect(tapOn(key, target(key, "slot:kite"), "drum")).toEqual({ slot: "kite", said: "picked" });
  });

  test("on an item of the box puts it in the slot chosen, and lets the slot go", () => {
    expect(tapOn(key, target(key, "box-kit"), "drum")).toEqual({
      move: { fill: { at: "drum", thing: "kit" } },
      slot: null,
    });
    expect(tapOn(row, target(row, "box-mae"), "1")).toEqual({
      move: { fill: { at: "1", thing: "mae" } },
      slot: null,
    });
    expect(tapOn(cases, target(cases, "box-pencil"), "ben")).toEqual({
      move: { fill: { at: "ben", thing: "pencil" } },
      slot: null,
    });
  });

  test("on an item with no slot chosen chooses it, the words of an option too", () => {
    expect(tapOn(key, target(key, "box-remy"), null)).toEqual({
      move: { choose: "remy" },
      slot: null,
    });
    expect(tapOn(cases, target(cases, "box-untold"), null)).toEqual({
      move: { choose: "untold" },
      slot: null,
    });
  });

  test("puts no words and no member the scene gives in a slot: it plays nothing, keeps the slot and says why", () => {
    expect(kept(cases, "untold")).toBe("words");
    expect(kept(cases, "none")).toBe("words");
    expect(kept(cases, "cap")).toBe("given");
    expect(kept(cases, "cup")).toBeUndefined();
    expect(tapOn(cases, target(cases, "box-none"), "ben")).toEqual({ slot: "ben", said: "words" });
    expect(tapOn(cases, target(cases, "box-cap"), "ben")).toEqual({ slot: "ben", said: "given" });
    // A name the scene gives a place is kept as a thing it gives a name is.
    const given = { ...row, box: [...row.box, "una"] };
    expect(kept(given, "una")).toBe("given");
  });

  test("fills a slot again with the member it holds: the move is the rules' to take, as a scene vector plays it", () => {
    const again = tapOn(key, target(key, "box-kit"), "drum");
    expect(again).toEqual({ move: { fill: { at: "drum", thing: "kit" } }, slot: null });
    const kit: State = { pairs: { kit: "drum" }, chosen: null };
    const played = logic.play(key, kit, again.move as never, { version: 1, seed: "0" });
    expect(played.ok).toBe(true);
  });

  test("plays every move a tap makes by the kind's rules, and the rules take it", () => {
    const fills: [Scene, string, string][] = [
      [key, "slot:robot", "box-remy"],
      [cases, "slot:cal", "box-cup"],
      [row, "slot:3", "box-teo"],
    ];
    for (const [scene, slot, item] of fills) {
      const picked = tapOn(scene, target(scene, slot), null);
      const made = tapOn(scene, target(scene, item), picked.slot);
      const start: State = logic.start(scene);
      const played = logic.play(scene, start, made.move as never, { version: 0, seed: "0" });
      expect(played.ok, `${slot} ${item}`).toBe(true);
    }
  });
});

describe("a touch", () => {
  const l = layout(key, PANEL);
  const at = (id: string) => centre(target(key, id).box);

  test("is a tap where it starts and ends on the same target", () => {
    expect(hit(key, l, at("slot:kite"))?.id).toBe("slot:kite");
    expect(tap(key, l, at("slot:kite"), at("slot:kite"), null)).toEqual({
      slot: "kite",
      said: "picked",
    });
    expect(tap(key, l, at("box-zuri"), at("box-zuri"), "kite")).toEqual({
      move: { fill: { at: "kite", thing: "zuri" } },
      slot: null,
    });
  });

  test("is none where it ends on another target, or off every target: a cell and a head are the pen's", () => {
    expect(tap(key, l, at("slot:kite"), at("slot:drum"), null)).toBeUndefined();
    const cell = l.table?.cells[0]?.box as Box;
    const head = l.table?.things[0]?.box as Box;
    expect(hit(key, l, centre(cell))).toBeUndefined();
    expect(tap(key, l, centre(cell), centre(cell), "drum")).toBeUndefined();
    expect(tap(key, l, centre(head), centre(head), null)).toBeUndefined();
    expect(tap(key, l, at("box-kit"), centre(cell), null)).toBeUndefined();
  });

  test("takes no tap on a place's picture, nor on the slot of a place the scene gives", () => {
    const r = layout(row, PANEL);
    const place = r.places[0]?.box as Box;
    expect(hit(row, r, { x: place.x + place.width / 2, y: place.y + 10 })).toBeUndefined();
    const given = r.slots.find((slot) => slot.of === "4")?.box as Box;
    expect(hit(row, r, centre(given))).toBeUndefined();
    expect(hit(row, r, centre(target(row, "slot:1").box))?.id).toBe("slot:1");
  });
});

describe("what the panel says after a tap", () => {
  test("names the slot chosen and that an item tapped goes there", () => {
    expect(tapSaid({ said: "picked" }, "Slot: drum", true, "en")).toBe(
      "Slot: drum: tap a name or a thing of Pip's box to put it there.",
    );
    expect(tapSaid({ said: "picked" }, "Ячейка: Ben", true, "ru")).toBe(
      "Ячейка: Ben: коснитесь имени или вещи в коробке Пипа, чтобы поставить сюда.",
    );
  });

  test("says why an item goes in no slot, that the rules refused a move, and nothing after a move taken", () => {
    expect(tapSaid({ said: "words" }, "", true, "en")).toBe(
      "A slot takes a name or a thing, not these words.",
    );
    expect(tapSaid({ said: "given" }, "", true, "en")).toBe(
      "That one is given already: it goes in no slot.",
    );
    expect(tapSaid({ said: "given" }, "", true, "ru")).toBe(
      "Это уже дано: в ячейку оно не ставится.",
    );
    expect(tapSaid({}, "", false, "en")).toBe("That tap is not allowed.");
    expect(tapSaid({}, "", true, "en")).toBe("");
  });
});

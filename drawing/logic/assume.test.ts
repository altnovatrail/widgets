// The learner's own supposition on the panel of logic: the button under the places, whose room stays
// where a step hides it and is none where the host takes the touches; the taps that make the
// supposition, from the button or from a place, and take it back; the names that stand on it on a tint
// and the name crossed under a place it left, each said by the parts; its marks; and the solver's
// showings over it.
import { describe, expect, test } from "vitest";
import { logic } from "../../kinds/logic/index.ts";
import type { Move, Scene, State } from "../../kinds/logic/kind.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { tapOn, targets } from "./gesture.ts";
import { layout, panelParts, SIZES } from "./layout.ts";
import {
  heldOf,
  markBox,
  panelMarks,
  shownParts,
  stateLaid,
  stateMarks,
  tapped,
} from "./showing.ts";
import { assumeWords, tapSaid } from "./text.ts";
import { stepShown, toldLaid } from "./told.ts";
import { named, overlap, PANEL, within } from "./vectors.fixture.ts";

const key = named("ordering-5-key");
const five = named("ordering-5-row-of-five");
const played = (scene: Scene, ...moves: Move[]): State =>
  moves.reduce<State>((state, move) => {
    const next = logic.play(scene, state, move, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(next.reason);
    return next.state;
  }, logic.start(scene));
const assume = (at: string): Move => ({ assume: { at } });
const fill = (at: string, thing: string): Move => ({ fill: { at, thing } });
const drop: Move = { drop: {} };
const looksOf = (state: State, lang: "en" | "ru" = "en") =>
  Object.fromEntries(
    shownParts(key, state, layout(key, PANEL), lang).map((p) => [p.id, [p.label, p.look]]),
  );

describe("the button of the supposition", () => {
  test("stands between the places and the options, a finger's size, as wide in every state and language", () => {
    for (const scene of [key, five]) {
      for (const width of [PANEL, 306, PAGE_WIDTH]) {
        const l = layout(scene, width);
        const box = l.button?.box as NonNullable<typeof l.button>["box"];
        expect(box.height).toBe(SIZES[l.device].button);
        expect(l.places.every((place) => !overlap(place.box, box))).toBe(true);
        expect(box.y + box.height).toBeLessThan(l.box?.rule.y as number);
        expect(l.bar).toBeNull();
        const parts = panelParts(scene, l, "en").map((p) => p.id);
        expect(parts.indexOf("assume")).toBeGreaterThan(parts.indexOf("slot:4"));
        expect(parts.indexOf("assume")).toBeLessThan(parts.indexOf("box"));
      }
    }
  });

  test("leaves its room where a step hides it, and has none where the host takes the touches", () => {
    const [shown, hidden, hosted] = [
      layout(key, PANEL),
      layout(key, PANEL, ["assume"]),
      layout(key, PANEL, [], true),
    ];
    expect(hidden.button).toBeNull();
    expect(hidden.box).toEqual(shown.box);
    expect(targets(key, hidden).map((t) => t.id)).not.toContain("assume");
    expect(hosted.button).toBeNull();
    // In its place lies the room of the bar, which every row of places keeps.
    expect(hosted.height).toBe(shown.height - SIZES.phone.button - 8 + SIZES.phone.bar);
    expect(hosted.places).toEqual(shown.places);
    expect(layout(named("ordering-5-riddle"), PANEL).button).toBeNull();
  });

  test("says the name to suppose, and that it takes it back while it stands, in both languages", () => {
    expect(looksOf(logic.start(key)).assume).toEqual(["Suppose: Ana", ""]);
    expect(looksOf(played(key, assume("1"))).assume).toEqual(["Take it back", ""]);
    expect(looksOf(played(key, assume("1")), "ru").assume).toEqual(["Убрать предположение", ""]);
    expect(assumeWords(key, false, "ru")).toBe("Предположим: Ana");
  });
});

describe("a tap", () => {
  const target = (id: string) => {
    const found = targets(key, layout(key, PANEL)).find((t) => t.id === id);
    if (found === undefined) throw new Error(`no target ${id}`);
    return found;
  };

  test("on the button and then on a place supposes the name there, and so does the place first", () => {
    const armed = tapOn(key, target("assume"), null);
    expect(armed).toEqual({ slot: "assume", said: "assume" });
    expect(tapOn(key, target("slot:2"), armed.slot)).toEqual({ move: assume("2"), slot: null });
    expect(tapOn(key, target("assume"), "2")).toEqual({ move: assume("2"), slot: null });
  });

  test("on the button again lets it go, and on an option says that a place is wanted", () => {
    expect(tapOn(key, target("assume"), "assume")).toEqual({ slot: null });
    expect(tapOn(key, target("box-ben"), "assume")).toEqual({ slot: "assume", said: "assume" });
  });

  test("on the button takes back a supposition that stands, whatever is chosen", () => {
    for (const slot of [null, "2", "assume"]) {
      expect(tapOn(key, target("assume"), slot, null, true)).toEqual({ move: drop, slot: null });
    }
  });

  test("is answered under the panel in words, a fill that would move the name supposed too", () => {
    expect(tapSaid({ said: "assume" }, key, undefined, "en")).toBe("Tap a place for Ana.");
    expect(tapSaid({ said: "assume" }, key, undefined, "ru")).toBe("Ana: нажми на место.");
    expect(tapSaid({}, key, "assumed", "en")).toBe("Take the supposition back first.");
    expect(tapSaid({}, key, "assumed", "ru")).toBe("Сначала убери предположение.");
  });

  test("where a step hides the button, sends a fill that would move the name to the other places", () => {
    expect(tapSaid({}, key, "assumed", "en", false)).toBe(
      "Ana stays: we supposed it. Fill the others.",
    );
    expect(tapSaid({}, key, "assumed", "ru", false)).toBe(
      "Ana: место предположили. Заполни другие.",
    );
    expect(tapSaid({}, key, "no-slot", "en", false)).toBe("That tap is not allowed.");
  });
});

describe("a supposition of the learner", () => {
  const stands = played(key, fill("4", "dot"), assume("1"), fill("2", "ben"));
  const l = layout(key, PANEL);

  test("lays the names that stand on it on a tint, the one supposed apart, and the one before on none", () => {
    const laid = stateLaid(key, heldOf(key, stands), l, "en");
    expect(laid.figures.map((f) => f.look)).toEqual([
      "slot assumed",
      "slot assumed after",
      "button",
    ]);
    expect(laid.written.map((w) => [w.look, w.text])).toEqual([
      ["held assumed", "Ana"],
      ["held assumed after", "Ben"],
      ["held filled", "Dot"],
      ["button-face", "Take it back"],
    ]);
    expect(looksOf(stands)).toMatchObject({
      "slot:1": ["Slot: Place 1", "Ana, supposed"],
      "2": ["Place 2", "Ben, put after the supposition"],
      "slot:4": ["Slot: Place 4", "Dot"],
    });
  });

  test("crosses the name under each place it was taken back from, within the place", () => {
    const back = played(key, assume("1"), drop, assume("2"), drop, fill("1", "dot"));
    const { figures, written } = stateLaid(key, heldOf(key, back), l, "en");
    const crossed = written.filter((w) => w.look === "crossed-name");
    expect(crossed.map((w) => w.text)).toEqual(["Ana", "Ana"]);
    expect(figures.filter((f) => f.look === "crossed-line")).toHaveLength(2);
    crossed.forEach((w, i) => {
      const place = l.places[i]?.box as (typeof l.places)[number]["box"];
      const box = { x: w.at.x - w.room / 2, y: w.at.y - w.size / 2, width: w.room, height: w.size };
      expect(within(box, place)).toBe(true);
      expect(l.slots.every((slot) => !overlap(slot.box, box))).toBe(true);
    });
    expect(looksOf(back)["slot:1"]?.[1]).toBe("Dot, Ana: crossed out");
    expect(looksOf(back, "ru")["2"]?.[1]).toBe("пусто, Ana: зачёркнуто");
  });

  test("marks the button and the place of its moves, and the button chosen on its own frame", () => {
    expect(tapped({ move: assume("3") })).toEqual(["assume", "slot:3"]);
    expect(tapped({ move: drop })).toEqual(["assume"]);
    const held = heldOf(key, logic.start(key));
    expect(panelMarks(key, held, l, "assume", undefined, [], undefined)).toEqual([
      { id: "assume", kind: "picked" },
    ]);
    const box = l.button?.box as NonNullable<typeof l.button>["box"];
    expect(markBox("assume", box, "picked")).toEqual({ ...box, r: box.height / 2 });
  });

  test("gives its slot to a step the tutor shows there, the tint with it", () => {
    const shown = stepShown(key, 1);
    if (typeof shown === "string") throw new Error(shown);
    const held = heldOf(key, played(key, assume("3")));
    const told = toldLaid(key, held, l, shown, "en");
    const laid = stateLaid(key, held, l, "en", told.covered);
    for (const id of told.covered) {
      const slot = l.slots.find((s) => s.of === id)?.box;
      expect(laid.figures.some((f) => "x" in f && f.x === slot?.x && f.look !== "button")).toBe(
        false,
      );
    }
    expect(told.covered.has("3")).toBe(true);
  });
});

describe("a count of liars supposed", () => {
  const scene = named("true-and-false-5-key");
  const l = layout(scene, PANEL);
  const supposed = (id: string) => ({ chosen: null, supposed: { case: id } }) as unknown as State;
  const said = (id: string, lang: "en" | "ru") =>
    stateLaid(scene, heldOf(scene, supposed(id)), l, lang).written.map((w) => [w.look, w.text]);

  test("signs each sentence and says what comes of it, ringing none", () => {
    expect(said("lie-5", "en")).toEqual([
      ["bar-said", "Lying: 5? True: 1, false: 4. Does not fit."],
    ]);
    expect(said("lie-3", "ru")).toEqual([
      ["bar-held", "Лгут: 3? Правда: 2, ложь: 3. Всё сходится."],
    ]);
    expect(stateMarks(scene, heldOf(scene, supposed("lie-5")), l)).toEqual([]);
  });

  test("shows a step of a scene that asks counts by the case of a teller", () => {
    const shown = stepShown(scene, 1);
    if (typeof shown === "string") throw new Error(shown);
    const told = toldLaid(scene, heldOf(scene, logic.start(scene)), l, shown, "en");
    expect(told.line).toBe("Step 1. Lying: 0? True: 0, false: 5. Does not fit.");
  });

  test("keeps five tellers and their squares a finger's size within a phone's panel", () => {
    expect(l.height).toBeLessThanOrEqual(400);
    for (const { box } of l.tellers?.marks ?? []) {
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
      expect(within(box, { x: 0, y: 0, width: l.width, height: l.height })).toBe(true);
    }
    expect(layout(named("true-and-false-5-at-least"), PANEL).height).toBeLessThanOrEqual(400);
  });
});

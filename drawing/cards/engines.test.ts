// The bundle of cards in Chromium, WebKit and Firefox, opened by the test host as the platform's
// host opens it — its own origin, the iframe's sandbox, the CSP that lets its script and look alone
// run —, played by touch on the parts the widget reports: every target a finger's size, a tap that
// chooses and one that lets go, the ring and the tag of the card chosen, a card no tap chooses,
// the keys, the tutor's camera, highlights and handles, the settings, and the table at a phone's
// width. The scene vectors themselves are played by the files of their shares,
// `vectors-<n>.engines.test.ts`, as play.engines.ts splits them. Every message the widget sends
// is held to the protocol by the test host. The engines are those the environment's ENGINES
// names, all three without it.

import { beforeAll, expect, test } from "vitest";
import { cards } from "../../kinds/cards/index.ts";
import {
  type Box,
  quiet,
  messages as sentBy,
  settled,
  widgetFrame,
} from "../../template/harness.ts";
import type { Page } from "../../template/host.ts";
import {
  bundleInEngines,
  choosing,
  click,
  laysSettings,
  noHintTag,
  oneHintTag,
  openSegment,
  playedIn,
  type Tab,
  viewStep,
} from "../play.engines.ts";
import { acted, ROOM, TARGET } from "./layout.ts";
import { named, shares, vectors, weight } from "./play.engines.ts";
import { SAMPLE } from "./sample.ts";

test("splits the plays of the scene vectors into shares, each file numbered in turn", () => {
  const files = shares();
  expect(files.length).toBeGreaterThan(1);
  expect(files).toEqual(files.map((_, i) => `vectors-${i + 1}.engines.test.ts`));
  expect(
    weight({ sequences: [[{ move: { choose: "A" }, state: {} }, { move: { choose: "B" } }], []] }),
  ).toBe(4);
});

const slow = { timeout: 60_000 };
/** The riddle with an option a tap chooses beside its cards. */
const withOption = {
  ...(named("riddle.json").scene as object),
  options: [{ id: "unsure", label: "Not sure yet" }],
};

/** Whether two boxes share an area, more than a side. */
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width - 0.5 &&
  b.x < a.x + a.width - 0.5 &&
  a.y < b.y + b.height - 0.5 &&
  b.y < a.y + a.height - 0.5;
/** The box round a polygon. */
const around = (polygon: readonly { readonly x: number; readonly y: number }[]): Box => {
  const xs = polygon.map((p) => p.x);
  const ys = polygon.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
};
// Chromium opens every scene vector, the tiles' among them, and their number grows with each lesson:
// each part of them is a test of its own, a minute and less of a busy host.
const SWEEPS = 3;
const everyVector = { timeout: 120_000 };

bundleInEngines("cards", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt, status, call } = on;

  choosing(on, {
    panel: "cards",
    scene: named("lesson-dominoes-key.json").scene,
    part: "gap",
    mark: "g.tile.picked",
    // The key chooses no tile: a tap on C with no gap chosen plays nothing.
    next: { part: "C", state: null },
  });
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state");
  const width = (to: string) =>
    tab.locator("#widget iframe").evaluate((el: { style: { width: string } }, to: string) => {
      const was = el.style.width;
      el.style.width = to;
      return was;
    }, to);

  test.each(Array.from({ length: SWEEPS }, (_, i) => i + 1))(
    `gives every card, tile and option a tap acts on a finger's size, on every scene vector the engine plays, part %i of ${SWEEPS}`,
    everyVector,
    async (part) => {
      const played = playedIn(on.engine, vectors, SAMPLE);
      for (const { file, vector } of played.filter((_, i) => i % SWEEPS === part - 1)) {
        const read = cards.read(vector.scene);
        if (!read.ok) throw new Error(`${file} is no scene`);
        // The targets of a mode with a root member of its own are held in Node, at every state.
        if ("mode" in read.scene) continue;
        const ready = await open(vector.scene, { seed: vector.seed });
        expect(ready.result, file).toMatchObject({ kind: "cards", version: 0 });
        const at = await parts();
        for (const id of acted(read.scene)) {
          const box = at.get(id);
          expect(box?.width, `${file}: ${id}`).toBeGreaterThanOrEqual(TARGET);
          expect(box?.height, `${file}: ${id}`).toBeGreaterThanOrEqual(TARGET);
        }
      }
    },
  );

  test(
    "chooses a card by a tap, rings it with its tag, moves the choice, and lets it go",
    slow,
    async () => {
      await open(withOption);
      const frame = await widgetFrame(tab);
      await click(tab, (await parts()).get("A"));
      expect(await stateAt(1)).toEqual({ chosen: ["A"] });
      expect(await frame.locator("g.card.chosen").count()).toBe(1);
      expect(await frame.locator("g.tag text").textContent()).toBe("my choice");
      await click(tab, (await parts()).get("C"));
      expect(await stateAt(2)).toEqual({ chosen: ["C"] });
      await click(tab, (await parts()).get("C"));
      expect(await stateAt(3)).toEqual({ chosen: [] });
      expect(await frame.locator("g.tag").count()).toBe(0);
      await click(tab, (await parts()).get("unsure"));
      expect(await stateAt(4)).toEqual({ chosen: ["unsure"] });
      expect(await frame.locator("g.option.chosen").count()).toBe(1);
      // A Bip no tap chooses takes none, nor a hairline between the cards.
      await click(tab, (await parts()).get("b1"));
      await settled(tab);
      expect(await states()).toHaveLength(4);
    },
  );

  test("chooses nothing by a touch the panel was laid anew under", slow, async () => {
    await open(withOption);
    const choosable = ["A", "B", "C", "D", "E", "unsure"];
    const centre = (b: Box) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
    const inside = (p: { x: number; y: number }, b: Box) =>
      p.x > b.x && p.x < b.x + b.width && p.y > b.y && p.y < b.y + b.height;
    const page = await parts();
    const wide = await width("390px");
    try {
      await quiet(tab);
      const phone = await parts();
      // A point that a card a tap chooses covers at either width, so a touch there that ends on
      // the phone's panel would choose a card were it read on the layout it began on.
      const at = choosable
        .map((id) => centre(page.get(id) as Box))
        .find((p) => choosable.some((id) => inside(p, phone.get(id) as Box)));
      expect(at).toBeDefined();
      const { x, y } = at as { x: number; y: number };
      await width(wide);
      await quiet(tab);
      await tab.mouse.move(x, y);
      await tab.mouse.down();
      await width("390px");
      await quiet(tab);
      await tab.mouse.up();
      await settled(tab);
      expect(await states()).toHaveLength(0);
      await click(tab, (await parts()).get("A"));
      expect(await stateAt(1)).toEqual({ chosen: ["A"] });
    } finally {
      await width(wide);
      await settled(tab);
    }
  });

  test("chooses nothing by a tap on a scene only for the pen, a cell neither", slow, async () => {
    await open(named("key.json").scene);
    await click(tab, (await parts()).get("B"));
    await click(tab, (await parts()).get("cell:B:horns"));
    await settled(tab);
    expect(await states()).toHaveLength(0);
    const frame = await widgetFrame(tab);
    expect(await frame.locator("main.cards > svg").getAttribute("role")).toBe("img");
  });

  test(
    "plays by keys: the arrows move along what a tap chooses, Enter chooses, Ctrl and Z undo",
    slow,
    async () => {
      await open(withOption);
      const frame = await widgetFrame(tab);
      await frame.locator("main.cards > svg").focus();
      await tab.keyboard.press("ArrowRight");
      expect(await status()).toBe("B: blue, spots, two eyes, no horns, no hat, two legs");
      expect(await frame.locator("rect.mark.cursor").count()).toBe(1);
      await tab.keyboard.press("Enter");
      expect(await stateAt(1)).toEqual({ chosen: ["B"] });
      await tab.keyboard.press("End");
      await tab.keyboard.press(" ");
      expect(await stateAt(2)).toEqual({ chosen: ["unsure"] });
      // Ctrl and Z undo under a Russian layout too, which no engine here types in: the key comes as
      // its Cyrillic letter and its place.
      await frame
        .locator("body")
        .dispatchEvent("keydown", { key: "я", code: "KeyZ", ctrlKey: true });
      expect(await stateAt(3)).toEqual({ chosen: ["B"] });
    },
  );

  test("turns its camera to a card, takes a tap through it, and back", slow, async () => {
    await open(named("riddle.json").scene);
    const before = (await parts()).get("E") as Box;
    expect(await call("camera", { parts: ["E"] }, 0, 1)).toMatchObject({
      result: { outcome: "done" },
    });
    await settled(tab);
    const framed = (await parts()).get("E") as Box;
    expect(framed.width).toBeGreaterThan(before.width);
    await click(tab, framed);
    expect(await stateAt(1)).toEqual({ chosen: ["E"] });
    expect(await call("clear", {}, 1, 2)).toMatchObject({ result: { outcome: "done" } });
    await settled(tab);
    expect(((await parts()).get("E") as Box).width).toBeCloseTo(before.width);
  });

  test(
    "marks the parts the tutor highlights, with one tag «Hint»: a group, a card, an option and a cell",
    slow,
    async () => {
      await open(withOption);
      expect(await call("highlight", { parts: ["bips", "C", "unsure"] }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      const frame = await widgetFrame(tab);
      await frame.locator("rect.mark.highlight").first().waitFor();
      expect(await frame.locator("rect.mark.highlight").count()).toBe(3);
      await oneHintTag(tab);
      await open(named("key.json").scene);
      expect(await call("highlight", { parts: ["cell:A:horns", "row:B"] }, 0, 1)).toMatchObject({
        result: { outcome: "done" },
      });
      const again = await widgetFrame(tab);
      await again.locator("rect.mark.highlight").first().waitFor();
      expect(await again.locator("rect.mark.highlight").count()).toBe(2);
      await oneHintTag(tab);
      expect(await call("clear", {}, 0, 2)).toMatchObject({ result: { outcome: "done" } });
      await noHintTag(tab);
    },
  );

  test(
    "shows the answer with the table's ticks and crosses, and takes it away at clear",
    slow,
    async () => {
      await open(named("key.json").scene);
      expect(await call("show_answer", {}, 0, 1)).toMatchObject({
        result: { outcome: "done", version: 0 },
      });
      const frame = await widgetFrame(tab);
      await frame.locator("rect.mark.answer").first().waitFor();
      expect(await frame.locator("rect.mark.answer").count()).toBe(1);
      expect(await frame.locator("g.table path.tick").count()).toBe(5);
      expect(await frame.locator("g.table path.cross").count()).toBe(5);
      expect(await call("clear", {}, 0, 2)).toMatchObject({ result: { outcome: "done" } });
      await frame.locator("rect.mark.answer").waitFor({ state: "detached" });
      expect(await frame.locator("g.table path").count()).toBe(0);
      expect(await states()).toHaveLength(0);
    },
  );

  test("chooses by the tutor's handle as by a tap, in grown-up mode", slow, async () => {
    await open(named("riddle.json").scene);
    expect(await call("choose", { part: "C" }, 0, 1)).toMatchObject({
      result: { outcome: "done", version: 1 },
    });
    expect(await stateAt(1)).toEqual({ chosen: ["C"] });
    const frame = await widgetFrame(tab);
    expect(await frame.locator("g.tag text").textContent()).toBe("my choice");
  });

  test(
    "lays tasks in Russian one under another on a phone, each line in its frame",
    slow,
    async () => {
      const texts = [
        ["th0", "Сложи 27 и 45 столбиком. Какая цифра в десятках ответа?"],
        ["th1", "В длинной фигуре три линии поперёк. Сколько прямоугольников ты видишь?"],
      ];
      await open({
        signs: [{ id: "class", label: "класс", values: [{ id: "digits", label: "Десятки" }] }],
        groups: [
          {
            id: "tasks",
            cards: texts.map(([id, text]) => ({ id, text, signs: { class: "digits" } })),
          },
        ],
        choose: {},
      });
      const wide = await width("298px");
      try {
        await quiet(tab);
        const at = await parts();
        const [above, under] = ["th0", "th1"].map((id) => at.get(id) as Box) as [Box, Box];
        expect(under.x).toBeCloseTo(above.x);
        expect(under.y).toBeGreaterThan(above.y + above.height);
        const frame = await widgetFrame(tab);
        for (const [i, [, text]] of texts.entries()) {
          const card = frame.locator(".card.task").nth(i);
          const face = (await card.locator(".face").boundingBox()) as Box;
          const lines = await card.locator(".text").all();
          expect((await card.locator(".text").allTextContents()).join(" ")).toBe(text);
          for (const line of lines) {
            const box = (await line.boundingBox()) as Box;
            expect(box.x + box.width).toBeLessThan(face.x + face.width);
          }
        }
        await click(tab, under);
        expect(await stateAt(1)).toEqual({ chosen: ["th1"] });
      } finally {
        await width(wide);
        await settled(tab);
      }
    },
  );

  test("lays the table at a phone's width as the mockup's, 30 + 76 + 76 by 28", slow, async () => {
    await open(named("key.json").scene);
    const wide = await width("390px");
    try {
      // The parts the widget last sent may still be those of the wider panel: wait until it has
      // taken the new width and sent nothing more.
      await quiet(tab);
      const at = await parts();
      const room = ROOM.phone.table;
      const cell = at.get("cell:A:horns") as Box;
      expect(cell.width).toBeCloseTo(room.column);
      expect(cell.height).toBeCloseTo(room.row);
      const row = at.get("row:A") as Box;
      expect(row.width).toBeCloseTo(room.first + 2 * room.column);
      expect((at.get("A") as Box).width).toBeGreaterThanOrEqual(TARGET);
    } finally {
      await width(wide);
      await settled(tab);
    }
  });

  test(
    "lays no column a step hides, nor the table once all are, and moves no part shown",
    slow,
    async () => {
      const key = named("key.json").scene as { table: { columns: unknown[] } };
      // The key's table with a third column, so a column hidden can lie between two shown.
      const three = {
        ...key,
        table: {
          columns: [...key.table.columns, { id: "hat", label: "hat", sign: "hat", is: "yes" }],
        },
      };
      const columns = ["horns", "no-hat", "hat"];
      await openSegment(tab, {
        scenes: { key: three },
        steps: [
          { scene: "key", moves: [] },
          ...columns.map((c) => ({ scene: "key", moves: [], hidden: [`col:${c}`] })),
          { scene: "key", moves: [], hidden: columns.map((c) => `col:${c}`) },
        ],
      });
      const frame = await widgetFrame(tab);
      const heads = () => frame.locator("text.column-head").allTextContents();
      const drawn = (selector: string) =>
        frame.locator(selector).evaluateAll((els) =>
          els.map((el) => {
            const at = (name: string) => Number(el.getAttribute(name));
            return { x: at("x"), width: at("width") };
          }),
        );
      const all = await parts();
      // Each heading's middle, in the panel's own units, where nothing may be drawn once it hides.
      const middles = await frame
        .locator("text.column-head")
        .evaluateAll((els) => els.map((el) => Number(el.getAttribute("x"))));
      expect(await heads()).toEqual(["horns", "no hat", "hat"]);
      for (const [j, column] of columns.entries()) {
        await viewStep(tab, j + 1);
        const shown = await parts();
        const room = all.get(`col:${column}`) as Box;
        expect(await heads()).toEqual(["horns", "no hat", "hat"].filter((_, k) => k !== j));
        expect(await frame.locator("rect.frame").count(), column).toBe(j === 2 ? 1 : 2);
        const middle = middles[j] as number;
        for (const r of [...(await drawn("rect.sheet")), ...(await drawn("rect.head"))]) {
          expect(r.x < middle && middle < r.x + r.width, column).toBe(false);
        }
        for (const [id, box] of shown) {
          if (!id.startsWith("row:")) expect(box, id).toEqual(all.get(id));
          const covers =
            box.outline === undefined
              ? overlaps(box, room)
              : box.outline.some((polygon) => overlaps(around(polygon), room));
          expect(covers, `${id} over ${column}`).toBe(false);
        }
        expect(shown.get("row:A")?.outline?.length).toBe(j === 2 ? undefined : 2);
      }
      await viewStep(tab, 4);
      expect(await frame.locator("g.table").count()).toBe(0);
      expect([...(await parts()).keys()].filter((id) => id.includes(":"))).toEqual([]);
      expect(await states()).toEqual([]);
    },
  );

  test(
    "plays step 4 of the key by taps at a phone's width: each fruit numbered, a carrot ringed and let go",
    slow,
    async () => {
      await open(named("lesson-count-key.json").scene);
      const wide = await width("306px");
      try {
        await quiet(tab);
        const frame = await widgetFrame(tab);
        expect(await frame.locator("g.holder.basket").count()).toBe(2);
        const fruits = ["B-pear-1", "A-apple-1", "A-apple-2", "A-apple-3", "A-banana-1"];
        for (const [i, id] of [...fruits, "B-pear-2", "B-pear-3"].entries()) {
          const box = (await parts()).get(id) as Box;
          expect(box.width, id).toBeCloseTo(28);
          await click(tab, box);
          await stateAt(i + 1);
        }
        const numbers = await frame.locator("g.card text.number").allTextContents();
        expect(numbers.map(Number).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7]);
        await click(tab, (await parts()).get("A-carrot-1"));
        expect(await stateAt(8)).toMatchObject({ chosen: expect.arrayContaining(["A-carrot-1"]) });
        expect(await frame.locator("g.card.thing-card.chosen rect.ring").count()).toBe(8);
        expect(await frame.locator("g.tag").count()).toBe(0);
        await click(tab, (await parts()).get("A-carrot-1"));
        expect(await stateAt(9)).toEqual({ chosen: expect.not.arrayContaining(["A-carrot-1"]) });
        // An option is left to the pen: a tap on it plays nothing.
        await click(tab, (await parts()).get("n7"));
        await settled(tab);
        expect(await states()).toHaveLength(9);
      } finally {
        await width(wide);
        await settled(tab);
      }
    },
  );

  test(
    "lays the fork's counts by taps and keys, the other fruits of a kind faded",
    slow,
    async () => {
      await open(named("lesson-count-fork.json").scene);
      const frame = await widgetFrame(tab);
      await click(tab, (await parts()).get("kinds"));
      expect(await stateAt(1)).toMatchObject({ counted: { by: "kinds" } });
      expect(await frame.locator("g.card text.number").allTextContents()).toEqual(["1", "2", "3"]);
      expect(await frame.locator("g.card.faded").count()).toBe(4);
      expect(await frame.locator("g.option.chosen").count()).toBe(1);
      await frame.locator("main.cards > svg").focus();
      await tab.keyboard.press("Home");
      expect(await status()).toBe("every fruit");
      await tab.keyboard.press("Enter");
      expect(await stateAt(2)).toMatchObject({ counted: { by: "things" } });
      expect(await frame.locator("g.card text.number").count()).toBe(7);
      expect(await frame.locator("g.card.faded").count()).toBe(0);
    },
  );

  test(
    "plays step 4 of the dominoes' key by taps at a phone's width: the gap chosen, C laid and turned",
    slow,
    async () => {
      await open(named("lesson-dominoes-key.json").scene);
      const wide = await width("306px");
      try {
        await quiet(tab);
        const frame = await widgetFrame(tab);
        const at = await parts();
        for (const id of ["gap", "A", "B", "C", "D", "E"]) {
          expect(at.get(id)?.width, id).toBeGreaterThanOrEqual(2 * TARGET);
          expect(at.get(id)?.height, id).toBeGreaterThanOrEqual(TARGET);
        }
        expect((at.get("join:t1:gap")?.width ?? 0) + 0.5).toBeGreaterThanOrEqual(12);
        const gap = at.get("gap");
        await click(tab, gap);
        await frame.locator("g.tile.picked").waitFor();
        expect(await status()).toBe("The gap is chosen: tap a tile to lay it there.");
        await click(tab, (await parts()).get("C"));
        expect(await stateAt(1)).toEqual({
          chosen: [],
          laid: { gap: { card: "C", turned: false } },
        });
        expect(await frame.locator('g.tile.faded[data-part="C"]').count()).toBe(1);
        expect(await frame.locator('g.tile[data-part="gap"] .ask-half').count()).toBe(0);
        // The gap stays chosen: a tap on it turns the tile, which keeps its box.
        await click(tab, (await parts()).get("gap"));
        expect(await stateAt(2)).toEqual({
          chosen: [],
          laid: { gap: { card: "C", turned: true } },
        });
        expect((await parts()).get("gap")).toEqual(gap);
        // Escape lets the gap go; the key chooses no tile, so a tap on one then plays nothing, and
        // the line under the panel says to tap the gap first, its room kept, until the next tap.
        await frame.locator("main.cards > svg").press("Escape");
        await frame.locator("g.tile.picked").waitFor({ state: "detached" });
        const bar = frame.locator("p.bar-said");
        const kept = (await bar.boundingBox())?.height ?? 0;
        expect(kept).toBeGreaterThan(20);
        expect(await bar.textContent()).toBe("");
        await click(tab, (await parts()).get("A"));
        await expect.poll(() => bar.textContent()).toBe("Tap the gap first.");
        expect(await status()).toBe("Tap the gap first.");
        expect((await bar.boundingBox())?.height).toBeCloseTo(kept, 0);
        expect(await states()).toHaveLength(2);
        expect(await frame.locator("g.tile.chosen").count()).toBe(0);
        await click(tab, (await parts()).get("gap"));
        await frame.locator("g.tile.picked").waitFor();
        expect(await bar.textContent()).toBe("");
      } finally {
        await width(wide);
        await settled(tab);
      }
    },
  );

  test(
    "takes the words under the panel away at a lesson's step that lays the state that stood",
    slow,
    async () => {
      const step = { scene: "key", moves: [] };
      await openSegment(tab, {
        scenes: { key: named("lesson-dominoes-key.json").scene },
        steps: [step, step],
      });
      const frame = await widgetFrame(tab);
      const bar = frame.locator("p.bar-said");
      await click(tab, (await parts()).get("C"));
      await expect.poll(() => bar.textContent()).toBe("Tap the gap first.");
      await viewStep(tab, 1);
      await expect.poll(() => bar.textContent()).toBe("");
      expect(await states()).toHaveLength(0);
    },
  );

  test(
    "chooses a tile of the box with no gap chosen where a tap chooses it, ringed in blue",
    slow,
    async () => {
      await open(named("tiles-place-and-choose.json").scene);
      const frame = await widgetFrame(tab);
      await click(tab, (await parts()).get("A"));
      expect(await stateAt(1)).toEqual({ chosen: ["A"] });
      expect(await frame.locator("g.tile.chosen rect.ring").count()).toBe(1);
      expect(await frame.locator("p.bar-said").textContent()).toBe("");
    },
  );

  test("says to tap the gap first, and lays a tile by the keys", slow, async () => {
    await open(named("lesson-dominoes-solo.json").scene);
    const frame = await widgetFrame(tab);
    await click(tab, (await parts()).get("D"));
    await expect.poll(status).toBe("Tap the gap first.");
    expect(await states()).toHaveLength(0);
    await frame.locator("main.cards > svg").focus();
    await tab.keyboard.press("Home");
    await tab.keyboard.press("Enter");
    await frame.locator("g.tile.picked").waitFor();
    await tab.keyboard.press("End");
    await tab.keyboard.press("ArrowLeft");
    await tab.keyboard.press("Enter");
    expect(await stateAt(1)).toEqual({
      chosen: [],
      laid: { gap: { card: "D", turned: false } },
    });
    // A tap off every target lets the gap go.
    const panel = (await tab.locator("#widget iframe").boundingBox()) as Box;
    await tab.mouse.click(panel.x + 2, panel.y + 2);
    await frame.locator("g.tile.picked").waitFor({ state: "detached" });
  });

  test(
    "says to tap the gap first in the text language, on a line 22 high at a phone's 298 and 30 at an iPad's 630, until a tap off every target",
    slow,
    async () => {
      await open(named("lesson-dominoes-key.json").scene);
      const wide = await width("298px");
      try {
        await tab.evaluate(() =>
          (globalThis as unknown as Page).host.notify("settings", { language: "ru" }),
        );
        await quiet(tab);
        const frame = await widgetFrame(tab);
        const bar = frame.locator("p.bar-said");
        expect((await bar.boundingBox())?.height).toBeCloseTo(22, 0);
        await click(tab, (await parts()).get("C"));
        await expect.poll(() => bar.textContent()).toBe("Сначала нажми на пропуск.");
        expect(await status()).toBe("Сначала нажми на пропуск.");
        expect(await states()).toHaveLength(0);
        await width("630px");
        await quiet(tab);
        expect((await bar.boundingBox())?.height).toBeCloseTo(30, 0);
        const panel = (await tab.locator("#widget iframe").boundingBox()) as Box;
        await tab.mouse.click(panel.x + 2, panel.y + 2);
        await expect.poll(() => bar.textContent()).toBe("");
      } finally {
        await width(wide);
        await settled(tab);
      }
    },
  );

  test("tries the fork's tiles by their options, ringing the joint each breaks", slow, async () => {
    await open(named("lesson-dominoes-fork.json").scene);
    const frame = await widgetFrame(tab);
    await click(tab, (await parts()).get("try-a"));
    expect(await stateAt(1)).toEqual({ chosen: [], tried: "A" });
    expect(await frame.locator("rect.break").count()).toBe(1);
    expect(await frame.locator("g.tile .tried").count()).toBe(1);
    expect(await frame.locator("g.option.chosen").count()).toBe(1);
    await click(tab, (await parts()).get("try-c"));
    expect(await stateAt(2)).toEqual({ chosen: [], tried: "C" });
    expect(await frame.locator("rect.break").count()).toBe(0);
  });

  test("lays the theme and the language that settings bring", slow, async () => {
    await open(named("riddle.json").scene);
    await click(tab, (await parts()).get("C"));
    await stateAt(1);
    const { light, dark } = await laysSettings(tab, (frame) =>
      frame.locator("g.tag text", { hasText: "мой выбор" }),
    );
    expect(dark).not.toBe(light);
  });
});

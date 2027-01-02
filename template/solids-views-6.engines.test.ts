// Grade 6's lesson of a way over a closed box on solids, in the engines, as the platform's host
// plays it: the riddle's box that only stands; the key's two faces laid flat and the line drawn by
// taps, what a later step asks hidden, then the other two pairs, nothing moving from step to step;
// the fork's three options, a way drawn on the box and two laid flat, each set at once; the riddle's
// box on the key's picture; and a task of Сам, where nothing is laid flat. The states themselves are
// the kind's in Node, its scene vectors; every message the widget sends is held to the protocol.
import { describe, expect, test } from "vitest";
import type { Move } from "../kinds/solids/kind.ts";
import { engines, parts } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("solids", `views-6-${name}`);
const laid: Move[] = [{ flat: "front-top" }, { way: true }];
const pairs = ["front-top", "front-right", "left-top"];

describe.each(engines())("grade 6's lesson of a way over a box on solids in %s", (engine) => {
  const { tab, open, states, view, learnerMoves, undo, hint, drawn, tapOn, words } = scenarios(
    "solids",
    engine,
    "keys",
  );
  // Before the first change the widget has sent no state: it stands at version 0.
  const last = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: unknown };
  const state = async () => (await last()).state;
  const boxes = async () => new Map(await parts(tab()));
  const ids = async () => [...(await boxes()).keys()];
  // What the nth line of a look says, its spaces plain.
  const said = async (look: string, n = 0) =>
    (await words(`text.${look} >> nth=${n}`))?.replaceAll("\u00a0", " ");

  test("lays the faces flat, draws the line and sets the fork's ways", longest, async () => {
    await open({
      mode: "child",
      segment: {
        scenes: {
          riddle: scene("riddle"),
          laid: scene("key-laid"),
          square: scene("key-square"),
          others: scene("key-others"),
          key: scene("key"),
          fork: scene("fork"),
          box: scene("box"),
          room: scene("own-room"),
        },
        steps: [
          { scene: "riddle", moves: [] },
          { scene: "laid", moves: [], hidden: ["sides-front-top", "squares-front-top"] },
          { scene: "square", moves: laid, hidden: ["squares-front-top"] },
          { scene: "others", moves: laid },
          {
            scene: "fork",
            moves: [],
            fork: ["front-top", "front", "edges"].map((along, option) => ({
              option,
              move: { suppose: { along } },
            })),
          },
          { scene: "box", moves: [] },
          { scene: "room", moves: [] },
        ],
      },
    });
    let batch = 0;
    const hinted = async (...names: readonly string[]) => {
      const { version } = await last();
      batch += 1;
      expect(await hint(names, version, batch)).toMatchObject({ outcome: "done" });
    };

    // Загадка: a closed box and the cards, nothing to lay flat.
    expect(await drawn(".cuboid-face")).toBe(3);
    expect(await drawn(".pair")).toBe(0);
    expect(await drawn(".button")).toBe(0);

    // Ключ: two faces flat and the line over them, its numbers kept for the steps that ask them.
    await view({ step: 1 });
    expect(await drawn(".cuboid-flat")).toBe(0);
    await hinted("flat-front-top");
    await tapOn("flat-front-top");
    expect(await drawn(".cuboid-flat")).toBe(2);
    await hinted("way");
    await tapOn("way");
    expect(await state()).toMatchObject({ opened: ["front-top"], shown: "front-top", way: true });
    expect(await ids()).not.toContain("sides-front-top");
    expect(await drawn(".pair-squares")).toBe(0);
    const first = await boxes();

    // The two short sides, asked before, are written now, and nothing has moved.
    await view({ step: 2 });
    expect(await said("pair-sides")).toBe("6 and 8");
    const then = await boxes();
    for (const id of ["cuboid", "flat", "way", ...pairs.map((pair) => `flat-${pair}`)]) {
      expect(then.get(id)?.x, id).toBeCloseTo(first.get(id)?.x as number, 0);
      expect(then.get(id)?.y, id).toBeCloseTo(first.get(id)?.y as number, 0);
    }

    // The other two pairs, one taken back and laid again, each with its own square.
    await view({ step: 3 });
    await tapOn("flat-front-right");
    await undo();
    expect(await state()).toMatchObject({ opened: ["front-top"], shown: "front-top" });
    await tapOn("flat-front-right", "flat-left-top");
    expect(await state()).toEqual({
      painted: {},
      chosen: null,
      eye: null,
      opened: pairs,
      shown: "left-top",
      way: true,
    });
    const then3 = await boxes();
    expect(then3.get("cuboid")?.x).toBeCloseTo(first.get("cuboid")?.x as number, 0);

    // Развилка: straight over two faces, over the front and up an edge, and along the edges.
    await learnerMoves(false);
    await view({ step: 4, option: 0 });
    expect(await said("pair-sides")).toBe("15 and 20");
    expect(await drawn(".cuboid-flat")).toBe(2);
    await view({ step: 4, option: 1 });
    expect(await drawn(".cuboid-flat")).toBe(0);
    expect(await said("way-words")).toBe("17");
    await view({ step: 4, option: 2 });
    expect(await drawn(".way-words")).toBe(0);
    expect(await drawn(".way")).toBeGreaterThan(2);

    // Коробка: the riddle's box, its faces laid flat as the key's were.
    await learnerMoves(true);
    await view({ step: 5 });
    await tapOn("flat-front-top", "way");
    expect(await said("pair-sides")).toBe("3 and 4");

    // Сам: a box that only stands.
    await view({ step: 6 });
    expect(await drawn(".pair")).toBe(0);
    expect(await drawn(".button")).toBe(0);
  });
});

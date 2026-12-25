// Grade 4's lessons of crossings and of things turned over on the panel of moves, in the engines, as
// the platform's host plays them. On the river: the key's bear and two rabbits, seated by taps and
// taken over by the button, those tapped the ones who go, a refusal that lets nobody out, an undo and
// a step of the author's that goes on from the child's; the fork's two ways, the boat of the first
// back by itself. In the row: five cups by two, never one too many; and the fork's four by three.
// The states themselves are the kind's in Node, `kinds/moves/sides.test.ts`; every message the
// widget sends is held to the protocol.
import { describe, expect, test } from "vitest";
import type { Move } from "../kinds/moves/kind.ts";
import { engines, parts, widgetFrame } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("moves", `moves-${name}`);
const cross = (aboard: Record<string, number>): Move => ({ cross: aboard });
const turn = (up: number, down: number): Move => ({ turn: { up, down } });
const lines = "text.log-n";

describe.each(engines())("grade 4's lessons on moves in %s", (engine) => {
  const { tab, open, states, view, learnerMoves, undo, hint, drawn, tapOn, words } = scenarios(
    "moves",
    engine,
  );
  const last = async () => (await states()).at(-1)?.params as { version: number; state: unknown };
  const said = () => words("p.bar-said");
  const place = async (id: string) => (await parts(tab())).get(id)?.x ?? Number.NaN;

  test("takes a bear and two rabbits over in five, and lays the two ways", longest, async () => {
    const two = [cross({ rabbit: 2 }), cross({ rabbit: 1 })];
    await open({
      mode: "child",
      segment: {
        scenes: { key: scene("boat-key"), fork: scene("boat-fork") },
        steps: [
          { scene: "key", moves: [] },
          { scene: "key", moves: two },
          {
            scene: "fork",
            moves: [],
            fork: [
              { option: 0, move: { lay: "alone" } },
              { option: 1, move: { lay: "back" } },
            ],
          },
        ],
      },
    });
    expect(await hint(["rider-bear-1", "cross"], 0, 1)).toMatchObject({ outcome: "done" });

    // The bear takes both seats, so a rabbit beside him has none; let out, he leaves them free.
    await tapOn("rider-bear-1", "rider-rabbit-1");
    expect(await said()).toBe("There is no more room in the boat.");
    await tapOn("rider-bear-1", "cross");
    expect(await said()).toBe("Nobody is in the boat. Tap who goes.");
    await tapOn("rider-rabbit-1", "rider-rabbit-2", "cross");
    expect((await last()).state).toEqual({ far: { bear: 0, rabbit: 2 }, boat: "far" });
    await tapOn("rider-bear-1");
    expect(await said()).toBe("The boat is at the other bank.");

    // The second rabbit was tapped, so the first is the one who stays over there.
    const [first, second] = [await place("rider-rabbit-1"), await place("rider-rabbit-2")];
    await tapOn("rider-rabbit-2", "cross");
    expect(await place("rider-rabbit-1")).toBe(first);
    expect(await place("rider-rabbit-2")).toBeLessThan(second);
    await tapOn("rider-rabbit-2", "cross");
    expect(await said()).toBe("The log has this line already: #1.");
    await undo();

    // The author's step lays the same two crossings: nobody moves.
    await view({ step: 1 });
    expect(await place("rider-rabbit-1")).toBe(first);
    await tapOn("rider-bear-1", "cross", "rider-rabbit-1", "cross");
    await tapOn("rider-rabbit-1", "rider-rabbit-2", "cross");
    expect((await last()).state).toEqual({ far: { bear: 1, rabbit: 2 }, boat: "far" });
    expect(await drawn(lines)).toBe(6);

    await learnerMoves(false);
    await view({ step: 2, option: 0 });
    // The boat back by itself has a line of its own and no number.
    expect(await words("text.alone")).toBe("nobody");
    expect(await drawn(lines)).toBe(3 + 1);
    await view({ step: 2, option: 1 });
    expect(await drawn(lines)).toBe(4 + 1);
    expect(await drawn("text.alone")).toBe(0);
    expect((await last()).state).toMatchObject({ far: { friend: 5 }, boat: "far" });
  });

  test("turns five cups by two, and lays the two ways of four by three", longest, async () => {
    await open({
      mode: "child",
      segment: {
        scenes: { key: scene("turned-key"), fork: scene("turned-fork") },
        steps: [
          { scene: "key", moves: [], hidden: ["log.1.up"] },
          { scene: "key", moves: [turn(0, 2), turn(0, 2)] },
          { scene: "fork", moves: [{ lay: "tries" }, { lay: "four" }] },
        ],
      },
    });
    await tapOn("thing-2", "turn");
    expect(await said()).toBe("Turn over exactly 2 at a move.");
    expect(await drawn("rect.option-chosen")).toBe(1);
    await tapOn("thing-5");
    expect(await said()).toBe("Now tap “Turn over”.");
    await tapOn("thing-1");
    expect(await drawn("rect.option-chosen")).toBe(2);
    await tapOn("turn");
    expect((await last()).state).toEqual({ up: 2 });
    const numbers = async () => (await widgetFrame(tab())).locator("text.num").allTextContents();
    expect(await numbers()).toEqual(["0", "?"]);
    await tapOn("thing-1", "thing-3", "turn");
    expect((await last()).state).toEqual({ up: 4 });
    // The one that stood up and the one that did not are turned over at one move.
    await tapOn("thing-1", "thing-4", "turn");
    expect((await last()).state).toEqual({ up: 4 });
    expect(await said()).toBe("");

    await learnerMoves(false);
    await view({ step: 1 });
    expect(await numbers()).toEqual(["0", "2", "4"]);
    await view({ step: 2 });
    expect(await numbers()).toEqual(["0", "3", "2", "0", "3", "2", "1", "4"]);
  });
});

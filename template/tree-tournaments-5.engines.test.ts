// The fifth year's lesson of tournaments on the panel of tree, in the engines, as the platform's host
// plays it at a phone's width, in Russian: its stages laid by view — the riddle's three teams, the
// key's table empty and then won, a match drawn by a tap and two more, the fork's three tables and
// the one filled in by taps, Шкатулка's table —, each hint of its data a call of highlight; the table
// standing still from the key's first step to its last; and every part a tap means a finger's. Then
// the four tasks of Сам, a row for each team with its name, with nothing to tap.
// Every state is held to what the kind's rules give in Node, and every message the widget sends to
// the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { tree } from "../kinds/tree/index.ts";
import type { Move } from "../kinds/tree/kind.ts";
import { type Box, engines, parts, quiet } from "./harness.ts";
import {
  longest,
  reports,
  scenarios,
  sceneOf,
  slow,
  statesOf,
  vectorScene,
} from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("tree", "tournaments-5-riddle"),
  count: vectorScene("tree", "tournaments-5-count"),
  suppose: vectorScene("tree", "tournaments-5-suppose"),
  key: vectorScene("tree", "tournaments-5-key"),
  fork: vectorScene("tree", "tournaments-5-fork"),
  fill: vectorScene("tree", "tournaments-5-fill"),
  box: vectorScene("tree", "tournaments-5-box"),
  why: vectorScene("tree", "tournaments-5-why"),
};
type Name = keyof typeof given;
const read = (name: Name) => sceneOf(tree, given[name]);
const numbers = (name: Name) => (read(name).options ?? []).map((option) => `option-${option.id}`);

const turns = (...ids: readonly string[]) => ids.map((turn) => ({ turn }) as Move);
const drawn = turns("foxes.bees");
const foxes = { "foxes.bees": "foxes", "foxes.cats": "draw", "foxes.dogs": "foxes" };
const lay = (more: object) => ({ lay: { ...foxes, ...more } }) as Move;
const tables = [
  lay({ "bees.cats": "draw", "bees.dogs": "dogs", "cats.dogs": "draw" }),
  lay({}),
  lay({ "bees.cats": "draw", "bees.dogs": "bees", "cats.dogs": "cats" }),
];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "count", moves: [] },
    { scene: "suppose", moves: [] },
    { scene: "key", moves: [], hidden: numbers("key") },
    { scene: "key", moves: drawn },
    { scene: "key", moves: drawn },
    {
      scene: "fork",
      moves: [],
      hidden: numbers("fork"),
      fork: tables.map((move, option) => ({ option, move })),
    },
    { scene: "fill", moves: [] },
    { scene: "box", moves: [] },
    { scene: "why", moves: [] },
  ],
};

/** The tasks of Сам, each with how many teams its table has. */
const tasks = [
  ["beach-football-points-of-the-otters", 5],
  ["chess-afternoon-count-the-draws", 4],
  ["snowball-cup-champion-without-a-draw", 4],
  ["washed-out-number-of-the-marbles-cup", 4],
] as const;

describe.each(engines())("the fifth year's lesson of tournaments on tree in %s", (engine) => {
  const {
    tab,
    open,
    states,
    view,
    hint,
    drawn: marks,
    tapOn,
    learnerMoves,
  } = scenarios("tree", engine, "keys");
  const laid = async () => parts(tab());
  // The panel of a phone, 298 CSS px wide.
  const narrowed = async () => {
    await frameWidth(tab(), "298px");
    await quiet(tab());
  };
  let batch = 0;
  /** A hint at a version: each part it names is there, and the hint lays its ring. */
  const hinted = async (version: number, ...ids: readonly string[]) => {
    batch += 1;
    expect(await hint(ids, version, batch), ids.join()).toEqual({ outcome: "done", version });
    expect(await marks("rect.mark.highlight"), ids.join()).toBeGreaterThan(0);
  };
  const isCell = (id: string) => /^(team-|[a-z]+\.)/.test(id);
  /** The table stands where it stood. */
  const kept = (before: ReadonlyMap<string, Box>, now: ReadonlyMap<string, Box>) => {
    for (const [id, box] of before) if (isCell(id)) expect(now.get(id), id).toEqual(box);
  };
  /** That each part named is there, a finger wide and high. */
  const fingers = (now: ReadonlyMap<string, Box>, ids: readonly string[]) => {
    for (const id of ids) {
      expect(now.get(id)?.width, id).toBeGreaterThanOrEqual(24);
      expect(now.get(id)?.height, id).toBeGreaterThanOrEqual(24);
    }
  };

  test(
    "lays the stages by view, its hints as highlights, the draws made and the table filled by taps, the fork's tables by its options",
    longest,
    async () => {
      batch = 0;
      await open({ language: "ru", mode: "child", segment });
      await narrowed();

      // Загадка: a guess by a tap.
      fingers(await laid(), numbers("riddle"));
      await hinted(0, "bees.cats", "cats.bees");
      await tapOn("option-18");

      // Ключ, steps 1 and 2: the host takes the taps.
      await learnerMoves(false);
      await view({ step: 1 });
      const empty = await laid();
      fingers(empty, numbers("count"));
      await hinted(2, "foxes.bees", "bees.foxes");
      await view({ step: 2 });
      const won = await laid();
      kept(empty, won);
      fingers(won, numbers("suppose"));
      await hinted(3, "foxes.bees", "bees.foxes");

      // Step 3: a match drawn by a tap on either of its cells, no options under the table.
      await learnerMoves(true);
      await view({ step: 3 });
      const bare = await laid();
      kept(won, bare);
      expect([...bare.keys()].filter((id) => id.startsWith("option-"))).toEqual([]);
      fingers(
        bare,
        [...bare.keys()].filter((id) => id.includes(".")),
      );
      await hinted(4, "team-foxes");
      await tapOn("foxes.bees");

      // The same table is no new state. Step 4: the draws counted; step 5: the Dogs' two draws, by the row of the Dogs.
      await learnerMoves(false);
      await view({ step: 4 });
      const counted = await laid();
      kept(bare, counted);
      fingers(counted, numbers("key"));
      await hinted(5, "total", "told");
      await learnerMoves(true);
      await view({ step: 5 });
      kept(counted, await laid());
      await hinted(5, "team-dogs");
      await tapOn("dogs.cats", "dogs.ducks");

      // Развилка: each option's table, worked out from the step's own position.
      await learnerMoves(false);
      await view({ step: 6 });
      const four = await laid();
      await hinted(8, "draws");
      for (const option of [0, 1, 2]) {
        await view({ step: 6, option });
        kept(four, await laid());
        expect(await marks("rect.unmet")).toBe([1, 0, 2][option]);
      }

      // Its table filled in: a match the statement tells takes no tap.
      await learnerMoves(true);
      await view({ step: 7 });
      const open3 = await laid();
      kept(four, open3);
      await hinted(12, "told-cats");
      await tapOn("foxes.bees", "bees.cats", "cats.bees", "bees.dogs", "cats.dogs", "dogs.cats");
      expect(await marks("rect.unmet")).toBe(0);

      // Шкатулка: the riddle's table again, then won, with no number under it.
      await learnerMoves(false);
      await view({ step: 8 });
      const box = await laid();
      fingers(box, numbers("box"));
      await hinted(18, "bees.cats", "cats.bees");
      await view({ step: 9 });
      const why = await laid();
      kept(box, why);
      expect([...why.keys()].filter((id) => id.startsWith("option-"))).toEqual([]);

      const walk = (step: number) => ({ by: "walkthrough", step });
      const stateBy = (name: Name, moves: readonly Move[]) =>
        statesOf(tree, read(name), moves).at(-1) ?? tree.start(read(name));
      const viewed = (version: number, name: Name, moves: readonly Move[], event: object) => ({
        version,
        state: stateBy(name, moves),
        event,
      });
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(tree, read("riddle"), tree.start(read("riddle")), 0, [{ choose: "18" }]),
        viewed(2, "count", [], walk(1)),
        viewed(3, "suppose", [], walk(2)),
        viewed(4, "key", [], walk(3)),
        ...reports(tree, read("key"), tree.start(read("key")), 4, drawn),
        ...reports(tree, read("key"), stateBy("key", drawn), 5, turns("cats.dogs", "dogs.ducks")),
        viewed(8, "fork", [], walk(6)),
        ...tables.map((move, option) => viewed(9 + option, "fork", [move], { ...walk(6), option })),
        viewed(12, "fill", [], walk(7)),
        ...reports(
          tree,
          read("fill"),
          tree.start(read("fill")),
          12,
          turns("bees.cats", "bees.cats", "bees.dogs", "cats.dogs", "cats.dogs"),
        ),
        viewed(18, "box", [], walk(8)),
        viewed(19, "why", [], walk(9)),
      ]);
    },
  );

  test(
    "lays a row for each team of each task of Сам on a phone's panel, with nothing to tap",
    slow,
    async () => {
      for (const [name, teams] of tasks) {
        await open({
          scene: vectorScene("tree", `tournaments-5-${name}`),
          mode: "child",
          learner_moves: false,
        });
        await narrowed();
        const now = [...(await laid()).keys()];
        expect(
          now.filter((id) => id.startsWith("team-")),
          name,
        ).toHaveLength(teams);
        expect(
          now.filter((id) => id.includes(".")),
          name,
        ).toHaveLength(teams * (teams - 1));
        // No number of all is told, not even where the points of every team are.
        expect(
          now.filter((id) => /^(option-|told$|draws$)/.test(id)),
          name,
        ).toEqual([]);
        await tapOn(...now.filter((id) => id.includes(".")).slice(0, 2));
        expect(await states(), name).toEqual([]);
      }
    },
  );
});

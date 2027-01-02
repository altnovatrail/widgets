// The handles and the lesson of comparing groups on the panel of bars in its mode of rows, in the
// engines, as the platform's host plays them: the lesson's stages laid by view — the riddle's cups
// spread over the saucers, the key's guests and cupcakes with the button's room kept for its first
// three steps and the button come for the fourth, the fork's trees, Шкатулка's cups and saucers to
// pair —, each hint of its data a call of highlight on its step's part; the solver's showings —
// the pairs of two rows with the things left over ringed, the option and the row that answer —,
// each gone at the next view or the next state; step 1 paired by the learner's taps, a cupcake to
// each guest over it, the lines steps 2 and 3 lay; step 4 laid by three taps to the very state the
// lesson writes, a cupcake taken back by a tap on it and baked again; the fork's options, two birds added, two flown the wrong way and two flown the
// right way, played by view; the task of Сам as a task's scene, a row numbered in child mode, the
// learner's move by two taps, the kind's other handles refused there and played in grown-up mode,
// child mode brought back taking the showing away; and Узнай, the lesson's one stage of another
// kind, on the panel of cards. Every state is held to what the kind's rules give in Node, and
// every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { things as bars } from "../kinds/bars/index.ts";
import type { Move, Scene, State } from "../kinds/bars/kind.ts";
import { things as cards } from "../kinds/cards/index.ts";
import { engines, parts, played } from "./harness.ts";
import { at, reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them, and the task of Сам it names.
const given = {
  riddle: vectorScene("bars", "bars-compare-riddle"),
  key: vectorScene("bars", "bars-compare-key"),
  notebook: vectorScene("bars", "bars-compare-notebook"),
  fork: vectorScene("bars", "bars-compare-fork"),
  box: vectorScene("bars", "bars-compare-box"),
  own: vectorScene("bars", "compare-groups-ducks-swim-across"),
};
const read = (name: keyof typeof given): Scene => sceneOf(bars, given[name]);

// Узнай: three cards of tasks, the first of today's class — two groups and "how many more".
const recog = {
  signs: [
    {
      id: "class",
      label: "class",
      values: [
        { id: "compare-groups", label: "Comparing groups" },
        { id: "legs-and-ears", label: "Legs, ears and wheels" },
        { id: "logic", label: "Who is who" },
      ],
    },
  ],
  groups: [
    {
      id: "tasks",
      cards: [
        {
          id: "cg0",
          text: "Mia has 9 stickers and Leo has 6. How many more stickers does Mia have?",
          signs: { class: "compare-groups" },
        },
        {
          id: "cg1",
          text: "A hen has 2 legs. How many legs do 4 hens have?",
          signs: { class: "legs-and-ears" },
        },
        {
          id: "cg2",
          text: "Which creature has horns but no hat?",
          signs: { class: "logic" },
        },
      ],
    },
  ],
  choose: {},
  goal: { signs: { sign: "class", is: "compare-groups" } },
};

const choose = (option: string): Move => ({ choose: option });
const cupcake: Move = { add: { to: "cupcakes", thing: "cupcake", count: 1 } };
const backCupcake: Move = { take: { from: "cupcakes", thing: "cupcake", count: 1 } };
const paired = (x: string, y: string): Move => ({ pair: { things: [x, y] } });
// Step 1 as the learner pairs it, a tap on a cupcake and one on the guest over it, four times.
const columns = [1, 2, 3, 4].map((n) => paired(`cupcakes-${n}`, `guests-${n}`));
const flown = (from: string, to: string, count = 2): Move => ({
  move: { from, to, count, thing: "bird" },
});
// The fork's options: B gets two birds, two fly from B to A, two fly from A to B.
const options: readonly Move[] = [
  { add: { to: "b", thing: "bird", count: 2 } },
  flown("b", "a"),
  flown("a", "b"),
];

const pair = "path.shown-pair";
const line = "path.pair";
const over = "rect.mark.over";
const answer = "rect.mark.answer";
const faded = "g.thing.faded";

describe.each(engines())("the lesson of comparing groups on bars in %s", (engine) => {
  const { tab, open, reply, states, view, mode, hint, drawn, tapOn, shows, moved } = scenarios(
    "bars",
    engine,
    "keys",
  );
  const done = (version: number) => ({ outcome: "done", version });
  const walk = (step: number) => ({ by: "walkthrough", step });
  const last = async () =>
    ((await states()).at(-1)?.params as { state?: State } | undefined)?.state;
  const boxesOf = async (ids: readonly string[]) => {
    const laid = await parts(tab());
    return ids.map((id) => laid.get(id));
  };

  test(
    "lays the stages by view, its hints as highlights, the solver's pairs and answer, step 4 by taps to the lesson's state and the fork's options",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: columns },
            { scene: "key", moves: columns },
            { scene: "notebook", moves: [] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "bars", version: 0 });

      // Загадка: the learner guesses more cups by a tap.
      await tapOn("option-cups");
      expect(await drawn("rect.option-chosen")).toBe(1);

      // Ключ, step 1: the hint the first guest; the tutor's showing of the pairs, three guests left
      // over, gone at the learner's first pair; the learner pairs each cupcake with the guest over
      // it, a line each. Steps 2 and 3 lay the same four lines, at no new version; the hint of
      // each — the fifth guest, the guests' row —, then the option 3 ringed.
      await view({ step: 1 });
      expect(await hint(["guests-1"], 2, 1)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      expect(await drawn("rect.button")).toBe(0);
      expect(await shows(2, 2, [{ handle: "show_pairs" }], [pair, over])).toEqual([4, 3]);
      await tapOn(...columns.flatMap((move) => ("pair" in move ? move.pair.things : [])));
      expect(await drawn(`${pair}, ${over}`)).toBe(0);
      expect(await drawn(line)).toBe(4);
      expect(await last()).toEqual({
        pairs: {
          "cupcakes-1": "guests-1",
          "cupcakes-2": "guests-2",
          "cupcakes-3": "guests-3",
          "cupcakes-4": "guests-4",
        },
        chosen: null,
      });
      await view({ step: 2 });
      expect(await hint(["guests-5"], 6, 3)).toEqual(done(6));
      expect(await drawn(line)).toBe(4);
      await view({ step: 3 });
      expect(await hint(["guests"], 6, 4)).toEqual(done(6));
      expect(await shows(6, 5, [{ handle: "show_answer" }], [answer, faded])).toEqual([1, 0]);
      const kept = ["guests-1", "cupcakes-4", "option-3", "option-11"];
      const laid = await boxesOf(kept);

      // Ключ, step 4, the notebook: the cupcakes' button comes, nothing moves and no line stays;
      // the hint the button; three taps to the lesson's state, each cupcake under a guest that
      // waited; the answer then the option alone, every guest paired; the last cupcake taken back
      // by a tap on it, and baked again.
      await view({ step: 4 });
      expect(await drawn(`${answer}, ${faded}, ${line}`)).toBe(0);
      expect(await drawn("rect.button")).toBe(1);
      expect(await boxesOf(kept)).toEqual(laid);
      expect(await hint(["add-cupcakes-cupcake"], 7, 6)).toEqual(done(7));
      expect(await shows(7, 7, [{ handle: "show_answer" }], [faded, answer])).toEqual([3, 1]);
      await tapOn(...Array.from({ length: 3 }, () => "add-cupcakes-cupcake"));
      expect(await last()).toEqual({
        counts: { guests: { rabbit: 7 }, cupcakes: { cupcake: 7 } },
        chosen: null,
      });
      expect(await drawn("rect.came.added")).toBe(3);
      expect(
        await shows(
          10,
          8,
          [{ handle: "show_answer" }, { handle: "show_pairs" }],
          [faded, answer, pair, over],
        ),
      ).toEqual([0, 1, 7, 0]);
      await tapOn("cupcakes-7");
      expect(await drawn("rect.came.added")).toBe(2);
      await tapOn("add-cupcakes-cupcake");

      // Развилка: the hint tree A; the rows paired, A's two left over; the options by view, the
      // right one last — two places left in A, B's two birds left over once they are paired.
      await view({ step: 5 });
      expect(await hint(["a"], 13, 9)).toEqual(done(13));
      expect(await shows(13, 10, [{ handle: "show_pairs" }], [pair, over])).toEqual([4, 2]);
      for (const option of [0, 1, 2]) await view({ step: 5, option });
      expect(await drawn(`${pair}, ${over}`)).toBe(0);
      expect(await drawn("circle.place-left")).toBe(2);
      expect(await shows(16, 11, [{ handle: "show_pairs" }], [pair, over])).toEqual([4, 2]);
      expect(await boxesOf(["b-5", "b-6"])).not.toContain(undefined);

      // Шкатулка: the riddle's rows to pair, with no option; the hint the first cup; each cup
      // paired with a saucer, the seventh saucer left over, the saucers' row ringed, nothing
      // moved, all gone at the learner's first pair, which lays its line.
      await view({ step: 6 });
      expect(await hint(["cups-1"], 17, 12)).toEqual(done(17));
      const rows = ["cups-6", "saucers-7"];
      const before = await boxesOf(rows);
      expect(
        await shows(
          17,
          13,
          [{ handle: "show_pairs" }, { handle: "show_answer" }],
          [pair, over, answer],
        ),
      ).toEqual([6, 1, 1]);
      expect(await boxesOf(rows)).toEqual(before);
      await tapOn("cups-1", "saucers-1");
      expect(await drawn(`${pair}, ${over}, ${answer}`)).toBe(0);
      expect(await drawn(line)).toBe(1);

      const [riddle, key, notebook, fork, box] = [
        read("riddle"),
        read("key"),
        read("notebook"),
        read("fork"),
        read("box"),
      ];
      const forked = options.map((move) => played(bars, fork, bars.start(fork), move, at(13)));
      expect(forked.at(-1)).toEqual({ counts: { a: { bird: 4 }, b: { bird: 6 } } });
      const baked = [cupcake, cupcake, cupcake].reduce(
        (state, move, i) => played(bars, notebook, state, move, at(7 + i)),
        bars.start(notebook),
      );
      const taken = played(bars, notebook, baked, backCupcake, at(10));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(bars, riddle, bars.start(riddle), choose("cups"), at(0)),
          event: { by: "learner", move: choose("cups") },
        },
        { version: 2, state: bars.start(key), event: walk(1) },
        ...reports(bars, key, bars.start(key), 2, columns),
        { version: 7, state: bars.start(notebook), event: walk(4) },
        ...reports(bars, notebook, bars.start(notebook), 7, [cupcake, cupcake, cupcake]),
        ...reports(bars, notebook, baked, 10, [backCupcake, cupcake]),
        { version: 13, state: bars.start(fork), event: walk(5) },
        ...forked.map((state, option) => ({
          version: 14 + option,
          state,
          event: { ...walk(5), option },
        })),
        { version: 17, state: bars.start(box), event: walk(6) },
        ...reports(bars, box, bars.start(box), 17, [paired("cups-1", "saucers-1")]),
      ]);
      expect(taken).toEqual({
        counts: { guests: { rabbit: 7 }, cupcakes: { cupcake: 6 } },
        chosen: null,
      });
    },
  );

  test(
    "numbers a row in child mode on the task of Сам and refuses the kind's other handles, takes the learner's move by two taps, lays them once grown-up mode opens, and takes the showing away when child mode comes back",
    slow,
    async () => {
      await open({ scene: given.own, mode: "child" });
      expect(await hint(["b-1"], 0, 1)).toEqual(done(0));
      for (const [i, call] of [
        { handle: "show_answer" },
        { handle: "show_pairs" },
        { handle: "move", arguments: { from: "b", to: "a", count: 2 } },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      expect(
        await shows(
          0,
          5,
          [{ handle: "show_count", arguments: { row: "a" } }],
          ["text.shown-count"],
        ),
      ).toEqual([3]);
      // The learner moves a duck from pond B to pond A, which no answer checks.
      await tapOn("b-9", "a");
      expect(await drawn("text.shown-count")).toBe(0);

      await mode("grown_up");
      // Four pairs, B's last four ducks left over, and the option 2 ringed.
      expect(
        await shows(
          1,
          6,
          [{ handle: "show_pairs" }, { handle: "show_answer" }],
          [pair, over, answer],
        ),
      ).toEqual([4, 4, 1]);
      await mode("child");
      expect(await drawn(`${pair}, ${over}, ${answer}`)).toBe(0);
      await mode("grown_up");
      await moved(1, 7, "move", { from: "b", to: "a", count: 1 });
      const own = read("own");
      const learner: Move = { move: { from: "b", to: "a", count: 1, thing: "duck" } };
      const first = played(bars, own, bars.start(own), learner, at(0));
      expect(first).toEqual({ counts: { a: { duck: 4 }, b: { duck: 8 } }, chosen: null });
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: first, event: { by: "learner", move: learner } },
        ...reports(bars, own, first, 1, [{ move: { from: "b", to: "a", count: 1 } }], "tutor"),
      ]);
    },
  );
});

describe.each(engines())("Узнай of the lesson of comparing groups on cards in %s", (engine) => {
  const { tab, open, states, tapOn } = scenarios("cards", engine, "keys");

  test(
    "lays the three tasks, and takes the learner's tap on one, then on the task of the class",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: { scenes: { recog }, steps: [{ scene: "recog", moves: [] }] },
      });
      expect(ready.result).toMatchObject({ kind: "cards", version: 0 });
      const laid = await parts(tab());
      for (const id of ["cg0", "cg1", "cg2"]) expect(laid.get(id), id).toBeDefined();
      await tapOn("cg2", "cg0");
      const tasks = sceneOf(cards, recog);
      const taps = [{ choose: "cg2" }, { choose: "cg0" }];
      const reported = reports(cards, tasks, cards.start(tasks), 0, taps);
      expect((await states()).map((m) => m.params)).toEqual(reported);
      expect(reported.map(({ state }) => cards.meets(tasks, state))).toEqual([false, true]);
    },
  );
});

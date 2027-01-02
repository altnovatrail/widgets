// The handles and the lesson of ways on the panel of tree, in the engines, as the platform's host
// plays them: the lesson's stages laid by view — the riddle's root alone and its numbers, the key's
// rides with none grown for its first two steps and grown whole for the third, step 4's tree with
// the drum apart from the car, the fork's four friends and its number on the tree in the order
// after, Шкатулка's root alone and its number on the tree grown —, each hint of its data a call of
// highlight on its step's parts, by spec's brief: the toys of the riddle, the rides of step 1, the
// bus's leaves, Ada's and the frog's each one outline; the solver's showings — the ways numbered,
// the leaf a rule takes away struck out, the option of the count ringed, the tree laid whole and
// faded where not grown —, each gone at the next view or the next state; step 2 and Шкатулка's tree
// by taps to the very states the lesson expects; the fork's two options that are moves, played by
// view; the tasks of Сам as tasks' scenes, the kind's handles refused in child mode and laid once
// grown-up mode opens, child mode brought back taking the showing away; and Узнай, the lesson's one
// stage of another kind, on the panel of cards. Every state is held to what the
// kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { things as cards } from "../kinds/cards/index.ts";
import { tree } from "../kinds/tree/index.ts";
import type { Move, Scene } from "../kinds/tree/kind.ts";
import { engines, parts, played } from "./harness.ts";
import { at, reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them, and two tasks the twins of Сам stand on: two of five
// stickers and the order of three under a rule.
const given = {
  riddle: vectorScene("tree", "tree-lesson-riddle"),
  key: vectorScene("tree", "tree-lesson-key"),
  rule: vectorScene("tree", "tree-lesson-key-rule"),
  fork: vectorScene("tree", "tree-lesson-fork"),
  box: vectorScene("tree", "tree-lesson-box"),
};
const tasks = {
  stickers: vectorScene("tree", "enumeration-two-of-five-stickers"),
  flowers: vectorScene("tree", "enumeration-flower-row-left-of"),
};
const read = (name: keyof typeof given): Scene => sceneOf(tree, given[name]);

// Узнай: three cards of tasks, the first of today's class — one thing of each kind, "how many ways";
// the classes by the titles of the module's lessons.
const recog = {
  signs: [
    {
      id: "class",
      label: "class",
      values: [
        { id: "enumeration", label: "How many ways" },
        { id: "patterns", label: "What comes next" },
        { id: "balances", label: "Follow the balances" },
      ],
    },
  ],
  groups: [
    {
      id: "tasks",
      cards: [
        {
          id: "en0",
          text: "Tom picks a cup, red or blue, and a spoon, big or small. How many different ways can he pick?",
          signs: { class: "enumeration" },
        },
        {
          id: "en1",
          text: "Which bead comes next: red, blue, red, blue, ?",
          signs: { class: "patterns" },
        },
        {
          id: "en2",
          text: "The apple is heavier than the pear, and the pear is heavier than the plum. Which is the heaviest?",
          signs: { class: "balances" },
        },
      ],
    },
  ],
  choose: {},
  goal: { signs: { sign: "class", is: "enumeration" } },
};

const grow = (node: string): Move => ({ grow: node });
const rides: readonly Move[] = ["bus", "ship", "car"].map(grow);
const animals: readonly Move[] = ["root", "frog", "duck"].map(grow);
const choose = (option: string): Move => ({ choose: option });
// The fork's options that are moves: each friend with every other, each with those after them;
// the third, each friend with one friend, is a text.
const options: readonly Move[] = [
  { "grow-all": { order: "any" } },
  { "grow-all": { order: "after" } },
];

const way = "text.shown-way";
const strike = "path.shown-strike";
const answer = "rect.mark.answer";
const faded = "g.thing.faded";

describe.each(engines())("the lesson of ways on tree in %s", (engine) => {
  const { tab, open, reply, states, view, mode, hint, drawn, tapOn, shows } = scenarios(
    "tree",
    engine,
    "keys",
  );
  const done = (version: number) => ({ outcome: "done", version });
  const walk = (step: number) => ({ by: "walkthrough", step });
  const boxesOf = async (ids: readonly string[]) => {
    const laid = await parts(tab());
    return ids.map((id) => laid.get(id));
  };

  test(
    "lays the stages by view, its hints as highlights, the solver's ways and answer, step 2 and Шкатулка's tree by taps to the lesson's states and the fork's options",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: rides },
            { scene: "rule", moves: [] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "fork", moves: [options[1] as Move] },
            { scene: "box", moves: [] },
            { scene: "box", moves: animals },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "tree", version: 0 });

      // Загадка: the hint the toys; the learner guesses a number by a tap.
      expect(await hint(["level-2"], 0, 1)).toEqual(done(0));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await tapOn("option-6");
      expect(await drawn("rect.option-chosen")).toBe(1);

      // Ключ, step 1: the hint the rides on the tree, each ringed, rows apart; step 2: the hint the
      // bus, then the three rides grown by taps to the tree the step expects.
      await view({ step: 1 });
      expect(await hint(["bus", "ship", "car"], 2, 2)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(3);
      await view({ step: 2 });
      expect(await hint(["bus"], 2, 3)).toEqual(done(2));
      await tapOn("bus", "ship", "car");
      const grown = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(grown?.state).toEqual({ grown: ["bus", "car", "root", "ship"] });
      const step2 = sceneOf(tree, vectorScene("tree", "tree-lesson-key-grown"));
      expect(tree.meets(step2, grown?.state as never)).toBe(true);

      // Step 3: the hint the bus's two leaves, one outline round both; the tutor's ways and answer,
      // six ways numbered, nothing faded, the option 6 ringed.
      await view({ step: 3 });
      expect(await hint(["bus.kite", "bus.drum"], 5, 4)).toEqual(done(5));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      expect(
        await shows(
          5,
          5,
          [{ handle: "show_ways" }, { handle: "show_answer" }],
          [way, answer, faded],
        ),
      ).toEqual([6, 1, 0]);
      const leaves = ["bus.kite", "car.drum", "option-5"];
      const laid = await boxesOf(leaves);

      // Step 4, the rule's scene: every part where it stood, the showings gone; the hint the car;
      // five ways numbered and the car with the drum struck out.
      await view({ step: 4 });
      expect(await drawn(`${way}, ${answer}`)).toBe(0);
      expect(await boxesOf(leaves)).toEqual(laid);
      expect(await hint(["car"], 6, 6)).toEqual(done(6));
      expect(await shows(6, 7, [{ handle: "show_answer" }], [way, strike, answer])).toEqual([
        5, 1, 1,
      ]);

      // Развилка: the hint Ada; each option by view, the options where they stood; then the six
      // handshakes numbered and the option 6 ringed.
      await view({ step: 5 });
      expect(await hint(["ada"], 7, 8)).toEqual(done(7));
      const pills = await boxesOf(["option-3", "option-12"]);
      for (const option of [0, 1]) await view({ step: 5, option });
      expect(await boxesOf(["option-3", "option-12"])).toEqual(pills);
      expect(await shows(9, 9, [{ handle: "show_answer" }], [way, answer, faded])).toEqual([
        6, 1, 0,
      ]);

      // Its number, a step of its own on the tree the right option laid, no new version: the
      // showings gone with the step's view, the hint Ada's three leaves, one outline.
      await view({ step: 6 });
      expect(await drawn(`${way}, ${answer}`)).toBe(0);
      expect(await boxesOf(["option-3", "option-12"])).toEqual(pills);
      expect(await hint(["ada.bo", "ada.cy", "ada.di"], 9, 10)).toEqual(done(9));
      expect(await drawn("rect.mark.highlight")).toBe(1);

      // Шкатулка: the riddle's root alone, the hint the root; the tree laid whole and faded, eight
      // ways numbered, the option 8 ringed, nothing moved; all gone at the learner's tap on the root,
      // then the frog and the duck grown to the tree its step expects.
      await view({ step: 7 });
      expect(await hint(["root"], 10, 11)).toEqual(done(10));
      const kept = ["root", "option-8", "level-1.frog"];
      const before = await boxesOf(kept);
      expect(
        await shows(
          10,
          12,
          [{ handle: "show_ways" }, { handle: "show_answer" }],
          [way, answer, faded],
        ),
      ).toEqual([8, 1, 10]);
      expect(await boxesOf(kept)).toEqual(before);
      await tapOn("root");
      expect(await drawn(`${way}, ${answer}, ${faded}`)).toBe(0);
      await tapOn("frog", "duck");
      const boxGrown = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(boxGrown?.state).toEqual({ grown: ["duck", "frog", "root"] });
      const step1 = sceneOf(tree, vectorScene("tree", "tree-lesson-box-grown"));
      expect(tree.meets(step1, boxGrown?.state as never)).toBe(true);

      // Its number on the tree grown by the step's view, no new version: the hint the frog's four
      // leaves, one outline.
      await view({ step: 8 });
      expect(await boxesOf(kept)).toEqual(before);
      const frog = ["frog.kite", "frog.drum", "frog.balloon", "frog.bell"];
      expect(await hint(frog, 13, 13)).toEqual(done(13));
      expect(await drawn("rect.mark.highlight")).toBe(1);

      const [riddle, key, rule, fork, box] = [
        read("riddle"),
        read("key"),
        read("rule"),
        read("fork"),
        read("box"),
      ];
      const forked = options.map((move) => played(tree, fork, tree.start(fork), move, at(7)));
      expect(forked.at(-1)).toEqual({ grown: ["ada", "bo", "cy", "root"], order: "after" });
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(tree, riddle, tree.start(riddle), choose("6"), at(0)),
          event: { by: "learner", move: choose("6") },
        },
        { version: 2, state: tree.start(key), event: walk(1) },
        ...reports(tree, key, tree.start(key), 2, rides),
        { version: 6, state: tree.start(rule), event: walk(4) },
        { version: 7, state: tree.start(fork), event: walk(5) },
        ...forked.map((state, option) => ({
          version: 8 + option,
          state,
          event: { ...walk(5), option },
        })),
        { version: 10, state: tree.start(box), event: walk(7) },
        ...reports(tree, box, tree.start(box), 10, animals),
      ]);
    },
  );

  test(
    "refuses the kind's handles in child mode on a task of Сам, takes the learner's taps, lays the ways and the answer once grown-up mode opens, and takes them away when child mode comes back",
    slow,
    async () => {
      await open({ scene: tasks.stickers, mode: "child" });
      expect(await hint(["star"], 0, 1)).toEqual(done(0));
      for (const [i, call] of [
        { handle: "show_ways" },
        { handle: "show_answer" },
        { handle: "grow", arguments: { node: "star" } },
        { handle: "grow_all", arguments: {} },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      // The learner grows the star and chooses 10, which no answer checks here.
      await tapOn("star", "option-10");
      await mode("grown_up");
      // Ten ways numbered, the tree laid whole, the four leaves of the star laid, and 10 ringed.
      expect(
        await shows(2, 6, [{ handle: "show_ways" }, { handle: "show_answer" }], [way, answer]),
      ).toEqual([10, 1]);
      await mode("child");
      expect(await drawn(`${way}, ${answer}, ${faded}`)).toBe(0);
      const stickers = sceneOf(tree, tasks.stickers);
      const taps = [grow("star"), choose("10")];
      const reported = reports(tree, stickers, tree.start(stickers), 0, taps);
      expect((await states()).map((m) => m.params)).toEqual(reported);
      expect(tree.meets(stickers, reported.at(-1)?.state as never)).toBe(true);
    },
  );

  test(
    "cuts off the branches the rule takes away on the order of three, in grown-up mode",
    slow,
    async () => {
      // Every order the daisy begins, and the one that sets it second with the rose after it.
      await open({ scene: tasks.flowers, mode: "grown_up" });
      expect(await shows(0, 1, [{ handle: "show_ways" }], [way, strike, faded])).toEqual([3, 2, 7]);
    },
  );
});

describe.each(engines())("Узнай of the lesson of ways on cards in %s", (engine) => {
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
      for (const id of ["en0", "en1", "en2"]) expect(laid.get(id), id).toBeDefined();
      await tapOn("en2", "en0");
      const read = sceneOf(cards, recog);
      const taps = [{ choose: "en2" }, { choose: "en0" }];
      const reported = reports(cards, read, cards.start(read), 0, taps);
      expect((await states()).map((m) => m.params)).toEqual(reported);
      expect(reported.map(({ state }) => cards.meets(read, state))).toEqual([false, true]);
    },
  );
});

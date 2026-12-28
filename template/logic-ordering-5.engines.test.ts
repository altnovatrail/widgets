// Grade 5's lesson of ordering by a supposition on the panel of logic, in the engines, as the
// platform's host plays it, in Russian and at a phone's width: the riddle's row and its one condition,
// the key's row on which the learner supposes a name by the button and a place, puts two after it,
// takes them all back with one tap and lays the row in its order, no part moved by any of it, the
// fork's two suppositions that both hold and the option that it cannot be told; the tutor's own
// handles of the supposition; and a child's task whose touches the host takes, with no button. Every
// state is held to what the kind's rules give in Node, and every message the widget sends to the
// protocol. The lesson as it was built hides the button and gives its options the supposition's two moves:
// its Key is played whole, and the four tasks of Сам with their options.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { logic } from "../kinds/logic/index.ts";
import type { Move, Scene, State } from "../kinds/logic/kind.ts";
import { engines, parts, played, quiet } from "./harness.ts";
import {
  at,
  longest,
  reports,
  scenarios,
  sceneOf,
  slow,
  vectorScene,
} from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("logic", "ordering-5-riddle"),
  key: vectorScene("logic", "ordering-5-key"),
  fork: vectorScene("logic", "ordering-5-fork"),
  untold: vectorScene("logic", "ordering-5-fork-untold"),
  guess: vectorScene("logic", "ordering-5-guess"),
  rest: vectorScene("logic", "ordering-5-rest"),
};
const read = (name: keyof typeof given): Scene => sceneOf(logic, given[name]);
const start = (name: keyof typeof given): State => logic.start(read(name));

const choose = (item: string): Move => ({ choose: item });
const fill = (place: string, thing: string): Move => ({ fill: { at: place, thing } });
const assume = (place: string): Move => ({ assume: { at: place } });
const drop: Move = { drop: {} };
// The fork's options: Mia has the kite, Eva has it.
const options: readonly Move[] = ["mia", "eva"].map((name) => ({
  suppose: { pairs: { [name]: "kite" } },
}));

describe.each(engines())("grade 5's lesson of a supposition on logic in %s", (engine) => {
  const { tab, open, states, view, moved, drawn, words, tapOn, learnerMoves } = scenarios(
    "logic",
    engine,
    "keys",
  );
  const panel = async () => [...(await parts(tab()))];
  const items = async () => [...(await parts(tab())).keys()].filter((id) => /^box-/.test(id));
  // The panel of a phone, 298 CSS px wide.
  const narrowed = async () => {
    await frameWidth(tab(), "298px");
    await quiet(tab());
  };

  test(
    "supposes a name by the button and a place, takes it back with what came of it, and lays the row, no part moved",
    longest,
    async () => {
      await open({
        language: "ru",
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            {
              scene: "fork",
              moves: [],
              hidden: ["box"],
              fork: options.map((move, option) => ({ option, move })),
            },
            { scene: "untold", moves: [] },
          ],
        },
      });
      await narrowed();
      await tapOn("box-ida");

      await view({ step: 1 });
      const stood = await panel();
      const button = stood.find(([id]) => id === "assume")?.[1];
      expect(button?.width).toBeGreaterThanOrEqual(120);
      expect(button?.height).toBeGreaterThanOrEqual(24);
      expect(await words("text.button-face")).toBe("Предположим: Ana");
      await tapOn("assume");
      expect(await drawn("rect.mark.picked")).toBe(1);
      expect(await words("p.bar-said")).toBe("Ana: нажми на место.");
      await tapOn("slot:1", "slot:2", "box-ben", "slot:3", "box-cy");
      expect(await words("text.button-face")).toBe("Убрать предположение");
      expect(await drawn("rect.slot.assumed")).toBe(3);
      expect(await drawn("rect.slot.assumed.after")).toBe(2);
      // The place of the name supposed is no other's until it is taken back.
      await tapOn("slot:1", "box-dot");
      expect(await words("p.bar-said")).toBe("Сначала убери предположение.");
      await tapOn("assume");
      expect(await drawn("rect.slot.assumed")).toBe(0);
      expect(await drawn("text.held")).toBe(0);
      expect(await words("text.crossed-name")).toBe("Ana");
      expect(await panel()).toEqual(stood);
      for (const [i, name] of ["dot", "ana", "ben", "cy"].entries()) {
        await tapOn(`slot:${i + 1}`, `box-${name}`);
      }
      expect(await panel()).toEqual(stood);

      await view({ step: 2 });
      for (const option of [0, 1]) {
        await view({ step: 2, option });
        expect(await drawn("path.tick.supposed"), String(option)).toBe(3);
        expect(await drawn("rect.mark.break"), String(option)).toBe(0);
      }
      await view({ step: 3 });
      expect(await items()).toEqual(["box-kite", "box-ball", "box-untold"]);
      await tapOn("box-kite", "box-untold");

      const row = [
        assume("1"),
        fill("2", "ben"),
        fill("3", "cy"),
        drop,
        ...["dot", "ana", "ben", "cy"].map((name, i) => fill(String(i + 1), name)),
      ];
      const walk = (step: number) => ({ by: "walkthrough", step });
      const forked = options.map((move) =>
        played(logic, read("fork"), start("fork"), move, at(11)),
      );
      const reported = reports(logic, read("key"), start("key"), 2, row);
      expect(logic.meets(read("key"), reported.at(-1)?.state as State)).toBe(true);
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(logic, read("riddle"), start("riddle"), 0, [choose("ida")]),
        { version: 2, state: start("key"), event: walk(1) },
        ...reported,
        { version: 11, state: start("fork"), event: walk(2) },
        ...forked.map((state, option) => ({
          version: 12 + option,
          state,
          event: { ...walk(2), option },
        })),
        { version: 14, state: start("untold"), event: walk(3) },
        ...reports(logic, read("untold"), start("untold"), 14, [choose("kite"), choose("untold")]),
      ]);
    },
  );

  test(
    "plays the Key with the button hidden: the option supposes, the learner fills round it, the option takes it back, and the row is filled again",
    longest,
    async () => {
      const row = (...names: string[]) => names.map((name, i) => fill(String(i + 2), name));
      const lost = [assume("1"), ...row("ben", "cy", "dot")];
      const button = ["assume"];
      await open({
        language: "ru",
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "guess", moves: [], hidden: ["assume", "box"] },
            { scene: "guess", moves: [assume("1")], hidden: button },
            {
              scene: "guess",
              moves: lost,
              hidden: ["assume", "box"],
              fork: [{ option: 0, move: drop }],
            },
            { scene: "rest", moves: [] },
          ],
        },
      });
      await narrowed();
      const slots = async () => (await panel()).filter(([id]) => /^slot/.test(id));
      const stood = await slots();
      expect(stood).toHaveLength(4);
      expect(await items()).toEqual([]);

      await view({ step: 1 });
      expect(await slots()).toEqual(stood);
      expect((await parts(tab())).has("assume")).toBe(false);
      for (const [id, box] of await panel()) {
        if (!/^(slot:|box-)/.test(id)) continue;
        expect(Math.min(box.width, box.height), id).toBeGreaterThanOrEqual(24);
      }
      // Ana stays where the option put her, and the words name no button.
      await tapOn("slot:1", "box-dot");
      expect(await words("p.bar-said")).toBe("Ana: место предположили. Заполни другие.");
      await tapOn("slot:2", "box-ben", "slot:3", "box-dot", "slot:4", "box-cy");
      await tapOn("slot:3", "box-cy", "slot:4", "box-dot");
      expect(await drawn("rect.slot.assumed.after")).toBe(3);
      const last = (await states()).at(-1)?.params?.state as State;
      expect(last).toEqual(
        lost.reduce(
          (state, move) => played(logic, read("guess"), state, move, at(1)),
          start("guess"),
        ),
      );
      expect(logic.meets(read("guess"), last)).toBe(true);

      await view({ step: 2 });
      expect(await slots()).toEqual(stood);
      expect(await drawn("rect.slot.assumed.after")).toBe(3);
      await view({ step: 2, option: 0 });
      expect(await words("text.crossed-name")).toBe("Ana");
      expect(await drawn("text.held")).toBe(0);

      await view({ step: 3 });
      expect(await drawn("text.crossed-name")).toBe(0);
      expect(await words("text.held")).toBe("Ana");
      expect(await slots()).toEqual(stood);
      await tapOn("slot:1", "box-dot", "slot:3", "box-ben", "slot:4", "box-cy");
      expect(logic.meets(read("rest"), (await states()).at(-1)?.params?.state as State)).toBe(true);
    },
  );

  test(
    "lays the tasks of Сам with their options, and takes the learner's answer",
    slow,
    async () => {
      for (const [name, wrong, right] of [
        ["paper-crown-line-last", "tia", "cal"],
        ["five-kites-joel-colour", "untold", "white"],
        ["masks-ribbons-fox", "rui", "esme"],
        ["water-bucket-goat-place", "3", "4"],
      ] as const) {
        const task = vectorScene("logic", `ordering-${name}`);
        await open({ scene: task, mode: "child" });
        await narrowed();
        const scene = sceneOf(logic, task);
        expect(await items(), name).toEqual(scene.box.map((item) => `box-${item}`));
        await tapOn(`box-${wrong}`, `box-${right}`);
        const reported = reports(logic, scene, logic.start(scene), 0, [
          choose(wrong),
          choose(right),
        ]);
        expect(
          (await states()).map((m) => m.params),
          name,
        ).toEqual(reported);
        expect(reported.map(({ state }) => logic.meets(scene, state))).toEqual([false, true]);
      }
    },
  );

  test(
    "takes the tutor's supposition, and lays no button on a child's task whose touches the host takes",
    slow,
    async () => {
      await open({ scene: given.key, mode: "grown_up" });
      await narrowed();
      await moved(0, 1, "assume", { at: "2" });
      await moved(1, 2, "fill", { at: "3", thing: "ben" });
      expect(await drawn("rect.slot.assumed")).toBe(2);
      await moved(2, 3, "drop", {});
      expect(await words("text.crossed-name")).toBe("Ana");
      expect((await states()).map((m) => m.params)).toEqual(
        reports(
          logic,
          read("key"),
          start("key"),
          0,
          [assume("2"), fill("3", "ben"), drop],
          "tutor",
        ),
      );

      await open({ scene: given.key, mode: "child" });
      await narrowed();
      expect((await parts(tab())).has("assume")).toBe(true);
      await learnerMoves(false);
      expect((await parts(tab())).has("assume")).toBe(false);
    },
  );
});

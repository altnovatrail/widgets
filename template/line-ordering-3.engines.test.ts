// Grade 3's lesson of ordering on line, in the engines, as the platform's host plays it, on an
// iPad's panel and on a phone's: its stages laid by view, every part a step taps, expects or hints
// reported where the step shows it and none it hides, each a target; the states its steps expect
// and name wrong the very JSON the lesson writes, laid by the learner's taps; the fork's options as
// queues supposed, and the pass played by the last view. A file apart from the other scenarios of
// line, so that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { longest, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);
const scene = (name: string) => vectorScene("line", `ordering-3-${name}`);
const [riddle, key, fork, answer, box, pass] = (
  ["riddle", "key", "fork", "fork-answer", "box", "box-pass"] as const
).map(scene);

const fill = (at: number, thing: string): Move => ({ fill: { at, thing } });
const chain = [fill(2, "leo"), fill(3, "sam"), fill(4, "eva")];
const passed: Move = { change: { passes: "max" } };
/** The fork's options in the lesson's order, each with the places of the first clue it breaks. */
const tries = [
  { queue: ["ivo", "dan", "una", "raj", "pia"], breaks: 0 },
  { queue: ["ivo", "una", "raj", "pia", "dan"], breaks: 2 },
  { queue: ["dan", "ivo", "una", "raj", "pia"], breaks: 0 },
];
const places = ["1", "2", "3", "4", "5"];
const boxed = (...names: string[]) => names.map((name) => `box-${name}`);
const keyBox = boxed("eva", "leo", "nia", "sam", "untold");
const forkBox = boxed("dan", "ivo", "pia", "raj", "una", "untold");
const skiers = boxed("ida", "lila", "max", "omar", "tom");

/** The lesson's steps: what the view lays, the parts the step names, those it hides and its hint. */
const steps: readonly {
  readonly scene: string;
  readonly moves?: readonly Move[];
  readonly names: readonly string[];
  readonly hides?: readonly string[];
  readonly hint?: string;
}[] = [
  { scene: "riddle", names: skiers },
  { scene: "key", names: places, hides: keyBox },
  { scene: "key", names: [...places, ...keyBox], hint: "1" },
  { scene: "key", moves: chain, names: [...places, "box-untold"], hint: "5" },
  { scene: "key", moves: chain, names: ["1", "box-nia"], hint: "1" },
  { scene: "fork", names: places, hides: forkBox, hint: "1" },
  { scene: "answer", names: forkBox, hint: "3" },
  { scene: "box", names: [...places, ...skiers.filter((id) => id !== "box-omar")], hint: "2" },
  { scene: "pass", names: skiers, hint: "3" },
  { scene: "pass", moves: [passed], names: skiers },
];
const segment = {
  scenes: { riddle, key, fork, answer, box, pass },
  steps: steps.map(({ scene, moves = [], hides }) => ({
    scene,
    moves,
    ...(hides === undefined ? {} : { hidden: ["box"] }),
    ...(scene === "fork"
      ? { fork: tries.map(({ queue }, option) => ({ option, move: { suppose: { queue } } })) }
      : {}),
  })),
};

describe.each(engines())("grade 3's lesson of ordering on line in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("line", engine);
  const last = async () =>
    (await states()).at(-1)?.params as { version: number; state: unknown } | undefined;
  /** The state as the widget wrote it: a lesson's step compares it as JSON. */
  const reported = async () => JSON.stringify((await last())?.state);

  test.each([
    ["an iPad's panel", "640px"],
    ["a phone's panel", "298px"],
  ])("lays every step's parts as targets on %s", slow, async (_, width) => {
    await open({ mode: "child", segment });
    await frameWidth(tab(), width);
    await quiet(tab());
    let stood: number | undefined;
    for (const [step, { scene, names, hides = [], hint: shown }] of steps.entries()) {
      if (step > 0) await view({ step });
      const laid = await parts(tab());
      // Шкатулка's line stands where it stood as it goes from filled to passed in.
      if (scene === "pass") expect(laid.get("1")?.y, String(step)).toBe(stood);
      stood = laid.get("1")?.y;
      for (const id of names) {
        const part = laid.get(id);
        expect(part?.width, `${step} ${id}`).toBeGreaterThanOrEqual(24);
        expect(part?.height, `${step} ${id}`).toBeGreaterThanOrEqual(24);
      }
      for (const id of [...hides, ...(hides.length > 0 ? ["box"] : [])]) {
        expect(laid.has(id), `${step} ${id}`).toBe(false);
      }
      // The whole line lies on one row.
      expect(new Set(places.map((id) => laid.get(id)?.y)).size, String(step)).toBe(1);
      if (shown === undefined) continue;
      const version = (await last())?.version ?? 0;
      expect(await hint([shown], version, step + 1)).toEqual({ outcome: "done", version });
      expect(await drawn("circle.mark.highlight"), String(step)).toBe(1);
    }
  });

  test(
    "lays by taps the states its steps compare, and tries the fork's lines",
    longest,
    async () => {
      await open({ mode: "child", language: "ru", segment });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      await tapOn("box-max");
      expect(await reported()).toBe('{"posts":[],"chosen":"max"}');

      // Ключ, step 2: the option goes on no place; the chain where "Leo is not first" refuses it,
      // then where every clue lets it stand, each name leaving the place it had by the taps alone.
      await view({ step: 2 });
      expect(await reported()).toBe('{"posts":[],"filled":{}}');
      await tapOn("1", "box-untold");
      expect(await words(".bar .status")).toBe("Этот ответ не ставят на место.");
      await tapOn("1", "box-leo", "2", "box-sam", "3", "box-eva");
      expect(await reported()).toBe('{"posts":[],"filled":{"1":"leo","2":"sam","3":"eva"}}');
      await tapOn("2", "box-leo", "3", "box-sam", "4", "box-eva");
      const laid = '{"posts":[],"filled":{"2":"leo","3":"sam","4":"eva"}}';
      expect(await reported()).toBe(laid);

      // Step 4 begins from the chain: Nia laid over Leo, then on the place left.
      await view({ step: 4 });
      expect(await reported()).toBe(laid);
      await tapOn("2", "box-nia");
      expect(await reported()).toBe('{"posts":[],"filled":{"2":"nia","3":"sam","4":"eva"}}');
      await view({ step: 4 });
      await tapOn("1", "box-nia");
      expect(await reported()).toBe(
        '{"posts":[],"filled":{"1":"nia","2":"leo","3":"sam","4":"eva"}}',
      );

      await view({ step: 5 });
      for (const [option, { queue, breaks }] of tries.entries()) {
        await view({ step: 5, option });
        expect(await drawn("g.thing.tried"), String(option)).toBe(5);
        expect(await drawn("circle.break"), String(option)).toBe(breaks);
        expect((await last())?.state).toEqual({ posts: [], supposed: { queue } });
      }

      // Шкатулка: the line before the pass laid, then the pass played by the view.
      await view({ step: 7 });
      await tapOn("1", "box-tom", "3", "box-ida", "4", "box-max", "5", "box-lila");
      expect(await reported()).toBe(
        '{"posts":[],"filled":{"1":"tom","3":"ida","4":"max","5":"lila"}}',
      );
      await view({ step: 9 });
      expect(await reported()).toBe('{"posts":[],"queue":["tom","omar","max","ida","lila"]}');
    },
  );

  test("lays each task solved alone with every name of its row whole", slow, async () => {
    for (const name of ["farm-ages", "sunflower-flight", "island-swim", "flower-pots"]) {
      const given = scene(name);
      await open({ scene: given, mode: "child" });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      const laid = await parts(tab());
      for (const id of read(given).line.box) {
        const part = laid.get(`box-${id}`);
        expect(Math.min(part?.width ?? 0, part?.height ?? 0), `${name} ${id}`).toBeGreaterThan(23);
      }
    }
  });
});

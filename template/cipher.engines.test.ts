// The handles and the lesson of secret codes on the panel of cipher, in the engines, as the
// platform's host plays them: the lesson's stages laid by view, each hint of its data a call of
// highlight on its step's part, the solver's showings — the lookup's pairs ringed with their
// badges, the answer laid under the codes and letters and its thing framed —, each gone at the next
// scene; steps 2 and 4 of the key by taps to the very states the steps expect, no line, code or
// slot moving, a strip of step 4's box, which takes no tap, playing nothing; the fork's three
// options played out as suppositions, and its second step on POT chosen; Шкатулка's two taps, each
// with its hint; and the task of Сам as a task's scene, its handles refused in child mode and
// played in grown-up mode, a batch taken back by one undo and a reply stopped at its first stale
// call. Узнай is a stage of cards. Every state is held to what the kind's rules give in Node, and
// every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { cipher } from "../kinds/cipher/index.ts";
import type { Move, Scene, State } from "../kinds/cipher/kind.ts";
import { engines, parts, played, widgetFrame } from "./harness.ts";
import {
  at,
  type Reported as Report,
  reports as reportsOf,
  scenarios,
  sceneOf,
  slow,
  vectorScene,
} from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them: the riddle, played again as Шкатулка; the key and
// the note with the slots under it, for steps 1 and 2; the strips to choose and DISH to write, for step 3;
// SHIP with the slots under its letters, for step 4; the fork's smudged note; the task of Сам the
// brief names.
const given = {
  riddle: vectorScene("cipher", "cipher-riddle"),
  key: vectorScene("cipher", "cipher-key-read"),
  encode: vectorScene("cipher", "cipher-key-encode"),
  write: vectorScene("cipher", "cipher-key-write"),
  fork: vectorScene("cipher", "cipher-fork-top"),
  own: vectorScene("cipher", "ciphers-note-hen"),
};

const fill = (slot: string, line: number): Move => ({ fill: { at: slot, line: `key-${line}` } });
const choose = (thing: string): Move => ({ choose: thing });
// Step 2's letters under the note, F, I, S, H, and step 4's shapes under SHIP: the triangle, the
// star, the circle and the pink heart.
const reads = [1, 2, 3, 4].map((line, i) => fill(`read-${i + 1}`, line));
const writes = [3, 4, 2, 6].map((line, i) => fill(`write-${i + 1}`, line));
// The fork's options: TOP, which breaks at the first code; NOT, which breaks there too; POT, which
// fits.
const options: readonly Move[] = ["top", "not", "pot"].map((word) => ({ suppose: word }));
// The options in the order the lesson lays them, each with the rings it lays: TOP last, so that the
// tutor's answer is shown over a supposition that rings a code.
const FORK_ORDER = [
  [1, 1],
  [2, 0],
  [0, 1],
] as const;

type Reported = Report<State>;

/** What the widget must report as moves are played in turn by the kind's rules in Node. */
const reports = (
  scene: Scene,
  from: State,
  version: number,
  moves: readonly Move[],
  by?: "learner" | "tutor",
): Reported[] => reportsOf(cipher, scene, from, version, moves, by);

/** The parts a tap on a slot and then on a line of the key makes a fill by. */
const tapsOf = (moves: readonly Move[]): string[] =>
  moves.flatMap((move) => ("fill" in move ? [move.fill.at, move.fill.line] : []));

describe.each(engines())("the lesson of secret codes on cipher in %s", (engine) => {
  const { tab, open, reply, states, undo, view, mode, hint, drawn, tapOn } = scenarios(
    "cipher",
    engine,
    "keys",
  );
  const done = (version: number) => ({ outcome: "done", version });
  // What a child's task answers a handle of the class solve.
  const barred = { outcome: "refused", version: 0, reason: "not-allowed" };
  const last = async () =>
    JSON.stringify(((await states()).at(-1)?.params as { state?: unknown } | undefined)?.state);
  // A showing's badges, its rings, its frame, the letters it lays under codes and the codes under
  // letters.
  const laid = async () => [
    await drawn("rect.shown-badge"),
    await drawn("rect.mark.step"),
    await drawn("rect.mark.answer"),
    await drawn("text.value.shown"),
    await drawn("g.thing.shown"),
  ];
  // What the line under the panel says.
  const said = async () => (await widgetFrame(tab())).locator("p.bar-said").textContent();
  // Where the key's lines, the note's codes and the slots under them lie.
  const kept = async () =>
    [...(await parts(tab()))]
      .filter(([id]) => /^(key|note|read)-/.test(id))
      .map(([id, part]) => [id, part.x, part.y, part.width, part.height]);

  test(
    "lays the lesson's stages by view, its hints as highlights, the solver's showings, the fork's suppositions, and the states steps 2 and 4 expect",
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
            { scene: "encode", moves: reads },
            { scene: "write", moves: reads },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "fork", moves: [choose("pot")] },
            { scene: "own", moves: [] },
            { scene: "riddle", moves: [] },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cipher", version: 0 });

      // Загадка: the learner chooses BUN, the trap, then SUN, by taps on the row of options.
      await tapOn("box-bun", "box-sun");

      // Ключ, step 1: the hint rings the note's first code.
      await view({ step: 1 });
      expect(await hint(["note-1"], 3, 1)).toEqual(done(3));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      const where = await kept();
      // Step 2 lays the same key and state, so no version grows; the hint rings the third code.
      // The learner fills each slot under the note, a slot and then a line, to the very state the
      // step expects.
      await view({ step: 2 });
      expect(await hint(["note-3"], 3, 2)).toEqual(done(3));
      await tapOn(...tapsOf(reads));
      expect(await last()).toBe('{"read":{"1":"key-1","2":"key-2","3":"key-3","4":"key-4"}}');
      expect(await drawn("text.value.filled")).toBe(4);

      // Step 3: the strips to choose and DISH come, the letters kept; the hint rings D, the word's first
      // letter. The tutor shows the lookup and the answer in one reply: the four codes and DISH's
      // letters ringed with the five lines they stand in, each with its badge; the letters in green
      // over the learner's, DISH's shapes under its letters, and the strip that writes it framed.
      await view({ step: 3 });
      expect(await hint(["word-1"], 8, 3)).toEqual(done(8));
      const shown = await reply({ version: 8, batch: 4 }, [
        { handle: "show_lookup" },
        { handle: "show_answer" },
      ]);
      expect(shown.map((a) => a.result)).toEqual([done(8), done(8)]);
      expect(await laid()).toEqual([13, 13, 1, 4, 4]);
      expect(await drawn("text.value.filled")).toBe(0);
      expect(await kept()).toEqual(where);

      // Step 4: SHIP comes with a slot under each letter, the showings gone; the hint rings P. the
      // strips stand where step 3 laid them and take no tap: one tapped plays nothing, and the line
      // under the panel says a slot comes first. The learner draws each letter's shape by taps, to
      // the state the step expects, no line, code or slot moving.
      await view({ step: 4 });
      expect(await laid()).toEqual([0, 0, 0, 0, 0]);
      expect(await hint(["word-4"], 9, 5)).toEqual(done(9));
      await tapOn("box-a");
      expect(await said()).toBe("Tap a slot first.");
      await tapOn(...tapsOf(writes));
      expect(await said()).toBe("");
      expect(await last()).toBe(
        '{"read":{"1":"key-1","2":"key-2","3":"key-3","4":"key-4"},"written":{"1":"key-3","2":"key-4","3":"key-2","4":"key-6"},"chosen":null}',
      );
      expect(await kept()).toEqual(where);

      // Развилка: the hint rings the smudged code; NOT and TOP each lay three codes faded and ring
      // the first, POT rings none. The tutor shows the lookup and the answer over TOP, laid last:
      // the smudge fixed as the circle, P, O and T in green in place of what TOP laid, its red ring
      // gone with it, POT framed.
      await view({ step: 5 });
      expect(await hint(["note-2"], 14, 6)).toEqual(done(14));
      for (const [option, ring] of FORK_ORDER) {
        await view({ step: 5, option });
        expect(await drawn("g.thing.faded"), String(option)).toBe(3);
        expect(await drawn("rect.supposed-ring"), String(option)).toBe(ring);
      }
      const fork = await reply({ version: 17, batch: 7 }, [
        { handle: "show_lookup" },
        { handle: "show_answer" },
      ]);
      expect(fork.map((a) => a.result)).toEqual([done(17), done(17)]);
      expect(await laid()).toEqual([6, 6, 1, 3, 0]);
      expect(await drawn("g.thing.faded")).toBe(0);
      expect(await drawn("rect.supposed-ring")).toBe(0);
      // Развилка's second step lays POT chosen, the supposition gone; its hint rings the smudge.
      await view({ step: 6 });
      expect(await drawn("rect.option-chosen")).toBe(1);
      expect(await hint(["note-2"], 18, 8)).toEqual(done(18));

      // Сам: the learner chooses NEH, the trap, then HEN. Шкатулка: the riddle again, the hint of
      // its line the note's first code, the hint of its word the second, a step that lays the
      // same state; the learner taps SUN.
      await view({ step: 7 });
      await tapOn("box-neh", "box-hen");
      await view({ step: 8 });
      expect(await hint(["note-1"], 22, 9)).toEqual(done(22));
      await view({ step: 9 });
      expect(await hint(["note-2"], 22, 10)).toEqual(done(22));
      await tapOn("box-sun");

      const read = (name: keyof typeof given) => sceneOf(cipher, given[name]);
      const step = (name: keyof typeof given, version: number, n: number, state?: State) => ({
        version,
        state: state ?? cipher.start(read(name)),
        event: { by: "walkthrough", step: n },
      });
      const from = (name: keyof typeof given, version: number, moves: readonly Move[]) =>
        reports(read(name), cipher.start(read(name)), version, moves);
      const lettered = (name: keyof typeof given) =>
        (from(name, 0, reads).at(-1) as Reported).state;
      expect((await states()).map((m) => m.params)).toEqual([
        ...from("riddle", 0, [choose("bun"), choose("sun")]),
        step("key", 3, 1),
        // A view that lays the state shown, as step 2 does, changes no version.
        ...from("key", 3, reads),
        step("encode", 8, 3, lettered("encode")),
        step("write", 9, 4, lettered("write")),
        ...reports(read("write"), lettered("write"), 9, writes),
        step("fork", 14, 5),
        ...FORK_ORDER.map(([option], i) => ({
          version: 15 + i,
          state: played(
            cipher,
            read("fork"),
            cipher.start(read("fork")),
            options[option] as Move,
            at(14),
          ),
          event: { by: "walkthrough", step: 5, option },
        })),
        step(
          "fork",
          18,
          6,
          played(cipher, read("fork"), cipher.start(read("fork")), choose("pot"), at(17)),
        ),
        step("own", 19, 7),
        ...from("own", 19, [choose("neh"), choose("hen")]),
        step("riddle", 22, 8),
        ...from("riddle", 22, [choose("sun")]),
      ]);
    },
  );

  test(
    "refuses the kind's handles in child mode on the task of Сам, plays and shows them in grown-up mode, takes a batch back by one undo and stops a reply at its first stale call",
    slow,
    async () => {
      const scene = sceneOf(cipher, given.own);
      await open({ scene: given.own, mode: "child" });
      expect(await hint(["note-1", "key-1"], 0, 1)).toEqual(done(0));
      for (const [i, call] of [
        { handle: "fill", arguments: { at: "read-1", line: "key-1" } },
        { handle: "choose", arguments: { thing: "hen" } },
        { handle: "suppose", arguments: { thing: "hen" } },
        { handle: "show_lookup" },
        { handle: "show_answer" },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual(barred);
      }
      // The learner chooses TEN, the trap.
      await tapOn("box-ten");

      // Grown-up mode: the tutor chooses HEN, shows where the heart stands in the key, and the
      // answer: H, E and N under the codes, HEN framed.
      await mode("grown_up");
      const answers = await reply({ version: 1, batch: 8 }, [
        { handle: "choose", arguments: { thing: "hen" } },
        { handle: "show_lookup", arguments: { at: "note-1" } },
        { handle: "show_answer" },
      ]);
      expect(answers.map((a) => a.result)).toEqual([done(2), done(2), done(2)]);
      expect(await laid()).toEqual([2, 2, 1, 3, 0]);
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await laid()).toEqual([0, 0, 0, 0, 0]);
      await undo();
      // The learner chooses HEN: a reply to the version before it is stale at its move.
      await mode("grown_up");
      await tapOn("box-hen");
      const stale = await reply({ version: 3, batch: 9 }, [
        { handle: "highlight", arguments: { parts: ["note-1"] } },
        { handle: "choose", arguments: { thing: "pen" } },
      ]);
      expect(stale.map((a) => a.result)).toEqual([done(4), { outcome: "stale", version: 4 }]);

      const [first] = reports(scene, cipher.start(scene), 0, [choose("ten")]);
      const guessed = (first as Reported).state;
      expect((await states()).map((m) => m.params)).toEqual([
        first,
        ...reports(scene, guessed, 1, [choose("hen")], "tutor"),
        { version: 3, state: guessed, event: { by: "learner", rewind: "undo" } },
        ...reports(scene, guessed, 3, [choose("hen")]),
      ]);
    },
  );
});

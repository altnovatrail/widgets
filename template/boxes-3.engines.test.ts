// Grade 3's lesson of two unlucky handfuls on the panel of boxes, in the engines, as the platform's
// host plays it: the stages laid by view, each hint of its data a call of highlight on its step's
// part; the handful short of blue by taps, a ball too many taken back by the widget's undo; the
// handful short of red on a scene of its own, whose box stands where the key's stood and whose
// worst luck is the red one's, the lucky handful laid again by the widget's reset with the green
// balls still out; the fork's three draws, the button out of sight; the riddle's jar taken out of;
// and the four tasks of Сам on a phone's panel, whose touches the host takes, with no undo over it.
// Every state is held to what the kind's rules give in Node, and every message the widget sends to
// the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { boxes } from "../kinds/boxes/index.ts";
import type { Move, State } from "../kinds/boxes/kind.ts";
import { parts as partsOf } from "../kinds/boxes/parts.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { longest, reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("boxes", "sure-to-get-3-riddle"),
  key: vectorScene("boxes", "sure-to-get-3-key"),
  key_red: vectorScene("boxes", "sure-to-get-3-key-red"),
  fork: vectorScene("boxes", "sure-to-get-3-fork"),
  box: vectorScene("boxes", "sure-to-get-3-box"),
};
type Name = keyof typeof given;
type Table = Readonly<Record<string, number>>;

/** So many balls of each colour out, one after another. */
const out = (table: Table): readonly Move[] =>
  Object.entries(table).flatMap(([color, n]) => Array<Move>(n).fill({ out: color } as Move));
const rows = (table: Table) =>
  Object.entries(table).flatMap(([color, n]) => Array<string>(n).fill(`in-${color}`));
const draws: readonly Move[] = [{ draw: 3 }, { draw: 4 }, { draw: 7 }];

const noBlue = { red: 6, blue: 1, green: 3 };
const greens = { green: 3 };
const noRed = { red: 1, blue: 4, green: 3 };
const noPink = { green: 7, pink: 2 };
const tasks = [
  "play-tent-poles",
  "toy-traffic-light",
  "rolling-game-white-and-red",
  "caterpillar-five-balls",
].map((name) => `sure-to-get-${name}`);

describe.each(engines())("grade 3's lesson of two unlucky handfuls in %s", (engine) => {
  const { tab, open, states, view, hint, shows, tapOn, undo, reset, learnerMoves } = scenarios(
    "boxes",
    engine,
  );
  const done = (version: number) => ({ outcome: "done", version });
  const visible = async (selector: string) =>
    (await widgetFrame(tab())).locator(selector).first().isVisible();

  /** Every part with its box, in the parts' order. */
  const places = async () => [...(await parts(tab()))];

  test(
    "lays the lesson's stages by view, its hints as highlights, both handfuls by taps and the fork's draws",
    longest,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: out(noBlue) },
            { scene: "key_red", moves: out(greens) },
            { scene: "key", moves: out(noRed) },
            { scene: "fork", moves: [], fork: draws.map((move, option) => ({ option, move })) },
            { scene: "fork", moves: [{ draw: 7 }] },
            { scene: "box", moves: [] },
            { scene: "box", moves: out(noPink) },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "boxes", version: 0 });

      // The riddle: a number guessed, and another.
      expect(await hint(["bag"], 0, 1)).toEqual(done(0));
      await tapOn("option-9", "option-10");

      // The handful short of blue, a second blue ball taken back; its number picked beside it.
      await view({ step: 1 });
      const stood = await places();
      expect(await hint(["in-red"], 3, 2)).toEqual(done(3));
      await tapOn(...rows({ red: 6, blue: 2 }));
      await undo();
      await tapOn(...rows(greens));
      await learnerMoves(false);
      await view({ step: 2 });
      expect(await visible(".bar button.undo")).toBe(false);
      expect(await places()).toEqual(stood);
      expect(await hint(["box-red"], 15, 3)).toEqual(done(15));

      // The handful short of red, from the green balls out: the worst luck is every blue ball and
      // two red; the lucky handful laid again by reset; no part moved from the scene before.
      await learnerMoves(true);
      await view({ step: 3 });
      expect(await places()).toEqual(stood);
      expect(await shows(16, 4, [{ handle: "show_unlucky" }], ["g.thing.faded"])).toEqual([6]);
      expect(await hint(["in-blue"], 16, 5)).toEqual(done(16));
      await tapOn(...rows({ red: 2, blue: 2 }));
      await reset();
      await tapOn(...rows({ blue: 4, red: 1 }));
      await learnerMoves(false);
      await view({ step: 4 });
      expect(await places()).toEqual(stood);
      expect(await hint(["bag"], 27, 6)).toEqual(done(27));

      // The fork: the button out of sight, three draws, then the tray of the ball that came last.
      await view({ step: 5 });
      expect(await visible(".button-face")).toBe(false);
      expect(await hint(["in-pink"], 28, 7)).toEqual(done(28));
      for (const option of [0, 1, 2]) await view({ step: 5, option });
      await view({ step: 6 });
      expect(await hint(["in-pink"], 31, 8)).toEqual(done(31));

      // The riddle's jar taken out of, a third pink ball taken back, then why.
      await learnerMoves(true);
      await view({ step: 7 });
      expect(await hint(["bag"], 32, 9)).toEqual(done(32));
      await tapOn(...rows({ green: 7, pink: 3 }));
      await undo();
      await learnerMoves(false);
      await view({ step: 8 });
      expect(await hint(["box-green"], 43, 10)).toEqual(done(43));

      const start = (name: Name) => boxes.start(sceneOf(boxes, given[name]));
      const from = (name: Name, version: number, table: Table, taps: Table) =>
        reports(boxes, sceneOf(boxes, given[name]), { out: table } as State, version, out(taps));
      const laid = (version: number, table: Table, step: number, option?: number) => ({
        version,
        state: { out: table },
        event: { by: "walkthrough", step, ...(option === undefined ? {} : { option }) },
      });
      const back = (version: number, table: Table, rewind: "undo" | "reset") => ({
        version,
        state: { out: table },
        event: { by: "learner", rewind },
      });
      const guesses: readonly Move[] = [{ choose: "9" }, { choose: "10" }];
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(boxes, sceneOf(boxes, given.riddle), start("riddle"), 0, guesses),
        laid(3, {}, 1),
        ...from("key", 3, {}, { red: 6, blue: 2 }),
        back(12, { red: 6, blue: 1 }, "undo"),
        // Step 2 opens on the table that stands, as steps 6 and 8 do: no state is sent.
        ...from("key", 12, { red: 6, blue: 1 }, greens),
        laid(16, greens, 3),
        ...from("key_red", 16, greens, { red: 2, blue: 2 }),
        back(21, greens, "reset"),
        ...from("key_red", 21, greens, { blue: 4, red: 1 }),
        laid(27, noRed, 4),
        laid(28, {}, 5),
        laid(29, { yellow: 3 }, 5, 0),
        laid(30, { yellow: 4 }, 5, 1),
        laid(31, { yellow: 6, pink: 1 }, 5, 2),
        laid(32, {}, 7),
        ...from("box", 32, {}, { green: 7, pink: 3 }),
        back(43, noPink, "undo"),
      ]);
    },
  );

  test(
    "lays each task of Сам on a phone's panel whose touches the host takes, with no undo over it",
    slow,
    async () => {
      for (const name of tasks) {
        const scene = vectorScene("boxes", name);
        await open({ scene, mode: "child", learner_moves: false });
        await frameWidth(tab(), "298px");
        await quiet(tab());
        const read = sceneOf(boxes, scene);
        expect([...(await parts(tab())).keys()], name).toEqual(partsOf(read).map(({ id }) => id));
        expect(await visible(".bar button.undo"), name).toBe(false);
        expect(await states(), name).toEqual([]);
      }
    },
  );
});

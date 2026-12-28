// The lesson of working together, grade 5, on the panel of bars over a job, in the engines, as the
// platform's host plays it at a phone's width: the riddle's guess by a tap; the lesson's stages laid
// by view, each hint of its data a call of highlight on its step's parts; the tank cut by the cards,
// the hours not there yet, and nothing moved through the key's five steps as cards and buttons go;
// the hours played by a tap to the full tank, one more refused; the fork's four times supposed, the
// three wrong ones run past the end of the strip; the box cut and played by the learner alone, an
// hour refused at a cut that serves no pump; and the tasks of Сам laid, those named by a colour
// drawn in it. Every state is held to what the kind's rules give in Node, and every message to the
// protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import type { JobMove, JobState } from "../kinds/bars/job.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("bars", `work-rate-5-${name}`);

const given = {
  riddle: lesson("riddle"),
  key: lesson("key"),
  fork: lesson("fork"),
  box: lesson("box"),
};

/** The tasks of Сам, with who does each and the colours it names. */
const own = [
  ["work-rate-knitted-fair-blanket", 2, ["green", "yellow"]],
  ["work-rate-hay-for-the-horses", 3, ["job-1", "job-2", "job-3"]],
  ["work-rate-elephants-stone-bath", 2, ["job-1"]],
  ["work-rate-books-of-a-new-library", 2, ["blue", "yellow"]],
] as const;

const slices = [6, 9, 12, 18].map((n) => `slice-${n}`);
const steppers = ["hour-back", "hour"];
const boxed = [2, 4, 6, 10].map((n) => `slice-${n}`);
const tries = [11, 3, 33, 6];
const cut: readonly JobMove[] = [{ slice: 12 }];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    // The key: the cut, the first pump's parts, both pumps', the hours, how to work them out.
    { scene: "key", moves: [], hidden: ["asked", ...steppers] },
    { scene: "key", moves: cut, hidden: ["asked", ...slices, ...steppers] },
    { scene: "key", moves: [...cut, { hour: 1 }], hidden: ["asked", ...slices, ...steppers] },
    { scene: "key", moves: [...cut, { hour: 1 }], hidden: ["asked", ...slices] },
    { scene: "key", moves: [...cut, { hour: 4 }], hidden: ["asked", ...slices, ...steppers] },
    {
      scene: "fork",
      moves: [],
      fork: tries.map((asked, option) => ({ option, move: { suppose: { asked } } })),
    },
    { scene: "box", moves: [], hidden: ["asked"] },
    {
      scene: "box",
      moves: [{ slice: 4 }, { hour: 2 }],
      hidden: ["asked", ...boxed, ...steppers],
    },
  ],
};

describe.each(engines())("the lesson of working together on a job in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("bars", engine, "keys");
  const newest = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: JobState };
  const last = async () => (await newest()).state;
  let batch = 0;
  const hinted = async (...ids: readonly string[]) => {
    const { version } = await newest();
    batch += 1;
    expect(await hint(ids, version, batch), ids.join()).toEqual({ outcome: "done", version });
    expect(await drawn("rect.mark.highlight"), ids.join()).toBe(ids.length);
  };
  // The panel of a phone, 298 CSS px wide.
  const narrowed = async () => {
    await frameWidth(tab(), "298px");
    await quiet(tab());
  };
  const opened = async () => {
    batch = 0;
    await open({ mode: "child", segment });
    await narrowed();
  };
  /** Where the parts named lie, those a step hides as none. */
  const places = async (ids: readonly string[]) => {
    const all = await parts(tab());
    return ids.map((id) => {
      const p = all.get(id);
      return p === undefined ? undefined : [p.x, p.y, p.width, p.height];
    });
  };
  const none = (ids: readonly string[]) => ids.map(() => undefined);
  /** That each part named is there, a finger wide and high. */
  const fingers = async (ids: readonly string[]) => {
    for (const [i, box] of (await places(ids)).entries()) {
      expect(box?.[2], ids[i]).toBeGreaterThanOrEqual(24);
      expect(box?.[3], ids[i]).toBeGreaterThanOrEqual(24);
    }
  };
  /** Taps the parts in turn, each to its state; one refused says why and sends no state. */
  const taps = async (...each: readonly (readonly [string, JobState | null])[]) => {
    for (const [part, state] of each) {
      const { length } = await states();
      await tapOn(part);
      if (state === null) expect((await states()).length, part).toBe(length);
      else expect(await last(), part).toEqual(state);
    }
  };

  test("chooses the riddle's guess by a tap, and lets it go", slow, async () => {
    await opened();
    await hinted("worker-1", "worker-2");
    for (const id of ["8", "4", "2"]) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ chosen: id });
    }
    await tapOn("option-2");
    expect(await last()).toEqual({ chosen: null });
  });

  test("cuts the tank, plays its hours, and nothing moves from step to step", slow, async () => {
    await opened();
    await view({ step: 1 });
    const stay = ["worker-1", "worker-2", "job", "hours"];
    const stood = await places(stay);
    expect(stood).not.toContain(undefined);
    await fingers(slices);
    expect(await places(["asked", ...steppers])).toEqual(none(["asked", ...steppers]));
    await hinted("worker-1", "worker-2");
    await taps(
      ["slice-6", { cut: 6, hours: 0 }],
      ["slice-9", { cut: 9, hours: 0 }],
      ["slice-18", { cut: 18, hours: 0 }],
      ["slice-12", { cut: 12, hours: 0 }],
    );
    const hints = [["worker-1"], ["job"], ["hour"], ["job"]];
    // The parts done, and the samples of the two pumps: 1 and 1, then by the hour 2 and 1.
    for (const [i, blue] of [1, 1 + 2, 1 + 2, 1 + 8].entries()) {
      await view({ step: i + 2 });
      expect(await places(stay), String(i + 2)).toEqual(stood);
      expect(await places(slices)).toEqual(none(slices));
      expect(await drawn("rect.job-1")).toBe(blue);
      await hinted(...(hints[i] ?? []));
    }
    await view({ step: 4 });
    await fingers(steppers);
    await taps(
      ["hour", { cut: 12, hours: 2 }],
      ["hour-back", { cut: 12, hours: 1 }],
      ["hour", { cut: 12, hours: 2 }],
      ["hour", { cut: 12, hours: 3 }],
      ["hour", { cut: 12, hours: 4 }],
      ["hour", null],
    );
    expect(await places(stay)).toEqual(stood);
  });

  test("supposes each time of the fork, the wrong ones past the end", slow, async () => {
    await opened();
    await view({ step: 6 });
    const workers = ["worker-1", "worker-2", "worker-3", "asked"];
    const laid = await places(workers);
    expect(laid).not.toContain(undefined);
    await hinted("worker-1", "worker-2", "worker-3");
    for (const [option, broken] of [1, 0, 1, 1].entries()) {
      await view({ step: 6, option });
      expect(await last()).toEqual({ supposed: { asked: tries[option] } });
      expect(await drawn("rect.strip-broken")).toBe(broken);
      expect(await places(workers)).toEqual(laid);
    }
  });

  test("cuts the riddle's pool in Шкатулка and plays it, then asks why", slow, async () => {
    await opened();
    await view({ step: 7 });
    const stay = ["worker-1", "worker-2", "job", "hours"];
    const stood = await places(stay);
    await fingers([...boxed, ...steppers]);
    await hinted("worker-1", "worker-2");
    await taps(
      ["slice-2", { cut: 2, hours: 0 }],
      ["hour", null],
      ["slice-4", { cut: 4, hours: 0 }],
      ["hour", { cut: 4, hours: 1 }],
      ["hour", { cut: 4, hours: 2 }],
      ["hour", null],
    );
    await view({ step: 8 });
    expect(await places(stay)).toEqual(stood);
    expect(await places([...boxed, ...steppers])).toEqual(none([...boxed, ...steppers]));
    await hinted("worker-1", "worker-2");
  });

  test.each(own)("lays the task of Сам %s, which takes no tap", slow, async (name, n, looks) => {
    await open({ scene: vectorScene("bars", name), mode: "child" });
    await narrowed();
    const workers = Array.from({ length: n }, (_, i) => `worker-${i + 1}`);
    const ids = [...workers, "job", "asked"];
    expect(await places(ids)).not.toContain(undefined);
    for (const look of looks) expect(await drawn(`rect.strip-unit.${look}`), look).toBe(1);
    await tapOn(...ids);
    expect(await states()).toEqual([]);
  });
});

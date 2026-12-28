// What the scenarios of lessons share beyond the test host's own acts: a lesson walked by
// its steps with every state the widget owes for them worked out by the kind's rules in Node, a
// task of Сам played by taps on a phone's panel, and a lesson of bars read at a phone's width.
import { expect } from "vitest";
import type { Json, Kind } from "../cores/kind.ts";
import { frameWidth } from "../drawing/play.engines.ts";
import { parts, quiet } from "./harness.ts";
import { type Reported, reports, type scenarios, sceneOf, statesOf } from "./scenarios.engines.ts";

type Host = ReturnType<typeof scenarios>;

/** The panel of a phone, 298 CSS px wide. */
const narrowed = async ({ tab }: Pick<Host, "tab">) => {
  await frameWidth(tab(), "298px");
  await quiet(tab());
};

/** A step of a lesson: its scene, the moves laid on it, and at a fork the move of each option. */
export interface Step<Name extends string, Move> {
  readonly scene: Name;
  readonly moves?: readonly Move[];
  readonly hidden?: readonly string[];
  readonly options?: readonly Move[];
}

/**
 * Opens a lesson for a child at its first step and walks it. `told` is what the widget must report,
 * by the kind's rules in Node, and `held` the state it stands in: a view that changes nothing
 * reports nothing.
 */
export async function walked<Name extends string, Scene, State extends Json, Move extends Json>(
  rules: Kind<Scene, State, Move>,
  kind: string,
  { open, view, hint, tapOn }: Host,
  given: Readonly<Record<Name, unknown>>,
  steps: readonly Step<Name, Move>[],
) {
  const ready = await open({
    mode: "child",
    segment: {
      scenes: given,
      steps: steps.map(({ options, moves = [], ...step }) => ({
        ...step,
        moves,
        ...(options === undefined
          ? {}
          : { fork: options.map((move, option) => ({ option, move })) }),
      })),
    },
  });
  expect(ready.result).toMatchObject({ kind, version: 0 });

  const told: Reported<State>[] = [];
  let { scene: name } = steps[0] as Step<Name, Move>;
  let state = rules.start(sceneOf(rules, given[name]));
  let hints = 0;
  const version = () => told.at(-1)?.version ?? 0;

  return {
    told,
    held: () => state,
    met: () => rules.meets(sceneOf(rules, given[name]), state),
    /** Lays a step's view, or an option's of its fork. */
    go: async (step: number, option?: number) => {
      const { scene, moves = [], options } = steps[step] as Step<Name, Move>;
      const read = sceneOf(rules, given[scene]);
      const all = [...moves, ...(option === undefined ? [] : [options?.[option] as Move])];
      const next = statesOf(rules, read, all).at(-1) ?? rules.start(read);
      const event = { by: "walkthrough", step, ...(option === undefined ? {} : { option }) };
      if (scene !== name || JSON.stringify(next) !== JSON.stringify(state)) {
        told.push({ version: version() + 1, state: next, event });
      }
      [name, state] = [scene, next];
      await view(option === undefined ? { step } : { step, option });
    },
    /** The learner's taps on parts, and the moves they make. */
    taps: async (ids: readonly string[], moves: readonly Move[]) => {
      await tapOn(...ids);
      const now = reports(rules, sceneOf(rules, given[name]), state, version(), moves);
      told.push(...now);
      state = now.at(-1)?.state ?? state;
    },
    hinted: async (...at: string[]) => {
      hints += 1;
      expect(await hint(at, version(), hints)).toEqual({ outcome: "done", version: version() });
    },
  };
}

/** Plays a task of Сам by taps on a phone's panel, in Russian: to the goal met, or to none where `meets` is false. */
export async function solved<Scene, State extends Json, Move extends Json>(
  rules: Kind<Scene, State, Move>,
  { tab, open, tapOn, states }: Host,
  scene: unknown,
  ids: readonly string[],
  moves: readonly Move[],
  meets: boolean,
  task: string,
): Promise<void> {
  await open({ scene, mode: "child", language: "ru" });
  await narrowed({ tab });
  await tapOn(...ids);
  const read = sceneOf(rules, scene);
  const expected = reports(rules, read, rules.start(read), 0, moves);
  expect(
    (await states()).map((m) => m.params),
    task,
  ).toEqual(expected);
  expect(rules.meets(read, (expected.at(-1) as Reported<State>).state), task).toBe(meets);
}

/** A lesson of bars on a phone's panel, opened anew by each test, and what its tests read there. */
export function phone<State>({ tab, open, states, hint, drawn }: Host, segment: object) {
  let batch = 0;
  const newest = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: State };
  const places = async (ids: readonly string[]) => {
    const all = await parts(tab());
    return ids.map((id) => {
      const p = all.get(id);
      return p === undefined ? undefined : [p.x, p.y, p.width, p.height];
    });
  };
  return {
    newest,
    last: async () => (await newest()).state,
    narrowed: () => narrowed({ tab }),
    opened: async () => {
      batch = 0;
      await open({ mode: "child", segment });
      await narrowed({ tab });
    },
    /** A hint on parts, each ringed. */
    hinted: async (...ids: readonly string[]) => {
      const { version } = await newest();
      batch += 1;
      expect(await hint(ids, version, batch), ids.join()).toEqual({ outcome: "done", version });
      expect(await drawn("rect.mark.highlight"), ids.join()).toBe(ids.length);
    },
    /** Where the parts named lie, those a step hides or no move has laid as none. */
    places,
    none: (ids: readonly string[]) => ids.map(() => undefined),
    /** Which of the parts named are there. */
    stand: async (...ids: readonly string[]) =>
      (await places(ids)).map((place) => place !== undefined),
    /** That each part named is there, a finger wide and high. */
    fingers: async (ids: readonly string[]) => {
      for (const [i, box] of (await places(ids)).entries()) {
        expect(box?.[2], ids[i]).toBeGreaterThanOrEqual(24);
        expect(box?.[3], ids[i]).toBeGreaterThanOrEqual(24);
      }
    },
  };
}

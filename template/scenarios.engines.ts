// What the test host's scenarios of the handles and a lesson share, on each kind of the release
// with handles of its own: a browser of an engine with the kind's bundle for a block of tests,
// every opening held to the protocol after each test, and the acts of the platform's host — a
// widget opened, a reply's calls, a step's view, the mode, a hint, the learner's taps — with the
// reads of what it sent and drew. A
// kind's scenes come from its scene vectors, and the states a scenario holds the widget's to from
// the kind's rules in Node.
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, expect } from "vitest";
import type { At, Json, Kind } from "../cores/kind.ts";
import { type Bundle, bundle } from "../scripts/bundle.ts";
import {
  type Call,
  conformance,
  type Engine,
  launch,
  parts,
  played,
  quiet,
  reply,
  statesSent,
  type TestHost,
  tap,
  widgetFrame,
} from "./harness.ts";
import type { Page } from "./host.ts";

// A lesson played whole takes about half a minute on a free host; `just ci` runs its four
// checks at once beside other work, which doubles that, so its limit holds four times it.
export const slow = { timeout: 120_000 };

// A lesson whose whole walk lays the most steps and views takes up to a minute on a free host, and
// its limit holds four times it, by the same reckoning.
export const longest = { timeout: 240_000 };

/** The scene of a kind's scene vector, by the vector's file name without `.json`. */
export function vectorScene(kind: string, name: string): unknown {
  return (
    JSON.parse(
      readFileSync(new URL(`../kinds/${kind}/vectors/${name}.json`, import.meta.url), "utf8"),
    ) as { scene: unknown }
  ).scene;
}

/** A scene as a kind's rules read it; throws where they refuse it. */
export function sceneOf<Scene, State extends Json, Move extends Json>(
  rules: Kind<Scene, State, Move>,
  given: unknown,
): Scene {
  const result = rules.read(given);
  if (!result.ok) {
    throw new Error(`no scene: ${JSON.stringify(result.errors)} in ${JSON.stringify(given)}`);
  }
  return result.scene;
}

/** The version and seed a move is played at: the seed `open` gives the widget unless a test names another. */
export const at = (version: number): At => ({ version, seed: "0" });

/** The states a kind's rules give from the scene's start by the moves in turn, each at its version. */
export function statesOf<Scene, State extends Json, Move extends Json>(
  rules: Kind<Scene, State, Move>,
  scene: Scene,
  moves: readonly Move[],
): State[] {
  let state = rules.start(scene);
  return moves.map((move, i) => {
    state = played(rules, scene, state, move, at(i));
    return state;
  });
}

/** What the widget reports of a change, as a scenario holds it. */
export type Reported<State> = { version: number; state: State; event: unknown };

/**
 * What the widget must report as moves are played in turn by a kind's rules in Node, each event the
 * mover's: the versions run on from the one the first move is played at.
 */
export function reports<Scene, State extends Json, Move extends Json>(
  rules: Kind<Scene, State, Move>,
  scene: Scene,
  from: State,
  version: number,
  moves: readonly Move[],
  by: "learner" | "tutor" = "learner",
): Reported<State>[] {
  let state = from;
  return moves.map((move, i) => {
    state = played(rules, scene, state, move, at(version + i));
    return { version: version + i + 1, state, event: { by, move } };
  });
}

/**
 * A browser of an engine opened on a kind's bundle through the test host, for the tests of the
 * block it is called in: launched before them, closed after them, and every message the widget
 * sent held to the protocol after each. Gives the browser's tab, once it is launched.
 */
export function hostOf(
  kind: string,
  engine: Engine,
  built: () => Bundle | Promise<Bundle>,
): () => import("playwright").Page {
  let host: TestHost;

  beforeAll(async () => {
    host = await launch(engine, await built());
  }, 60_000);

  afterAll(async () => {
    await host?.browser.close();
  });

  afterEach(async () => {
    expect(await conformance(host.tab, kind)).toEqual([]);
  });

  return () => host.tab;
}

/**
 * The acts of the platform's host on a kind's widget in an engine, for the tests of the block it is
 * called in, on the browser of `hostOf`. The learner undoes by the button of the widget's bar, or
 * by Ctrl and Z where the kind lays no bar, as a panel of cards.
 */
export function scenarios(kind: string, engine: Engine, undoBy: "bar" | "keys" = "bar") {
  const tab = hostOf(kind, engine, () => bundle(kind));

  const notify = async (method: string, params: Record<string, unknown>) => {
    await tab().evaluate(
      ({ method, params }) => (globalThis as unknown as Page).host.notify(method, params),
      { method, params },
    );
    await quiet(tab());
  };

  const sendReply = (
    answers: { readonly version: number; readonly batch: number },
    calls: readonly Call[],
  ) => reply(tab(), answers, calls);

  const drawn = async (selector: string) => {
    await quiet(tab());
    return (await widgetFrame(tab())).locator(selector).count();
  };

  return {
    tab,
    /** Opens the widget with the scenarios' seed, language, theme and no motion, and waits until it stands. */
    open: async (params: Record<string, unknown>) => {
      const answer = await tab().evaluate((p) => (globalThis as unknown as Page).host.open(p), {
        seed: "0",
        language: "en",
        theme: "light",
        reduced_motion: true,
        ...params,
      });
      await quiet(tab());
      return answer;
    },
    /** Sends a reply's calls as the platform's host does, in order, stopping at the first not done. */
    reply: sendReply,
    /** A hint of a lesson's data: one call of highlight, a batch of its own, at a version. */
    hint: async (ids: readonly string[], version: number, batch: number) =>
      (await sendReply({ version, batch }, [{ handle: "highlight", arguments: { parts: ids } }]))[0]
        ?.result,
    /** How many of the widget's elements a selector matches, once the widget stands. */
    drawn,
    /**
     * The calls of one reply, each held done at the version, as a showing is; how many of the
     * widget's elements each selector then matches.
     */
    shows: async (
      version: number,
      batch: number,
      calls: readonly Call[],
      selectors: readonly string[],
    ) => {
      const answers = await sendReply({ version, batch }, calls);
      expect(answers.map((a) => a.result)).toEqual(calls.map(() => ({ outcome: "done", version })));
      await quiet(tab());
      const frame = await widgetFrame(tab());
      const laid: number[] = [];
      for (const selector of selectors) laid.push(await frame.locator(selector).count());
      return laid;
    },
    /** A move of the tutor's, one reply of its own, held done at the next version. */
    moved: async (version: number, batch: number, handle: string, args: object) => {
      const [answer] = await sendReply({ version, batch }, [{ handle, arguments: { ...args } }]);
      expect(answer?.result, handle).toEqual({ outcome: "done", version: version + 1 });
    },
    /** The text of the widget's element a selector finds, once the widget stands. */
    words: async (selector: string) => {
      await quiet(tab());
      return (await widgetFrame(tab())).locator(selector).textContent();
    },
    /** The learner's taps on parts, by their IDs, in turn, each once the widget stands. */
    tapOn: async (...ids: readonly string[]) => {
      for (const id of ids) {
        await tap(tab(), (await parts(tab())).get(id));
        await quiet(tab());
      }
    },
    /** The states the widget sent since it was opened. */
    states: () => statesSent(tab()),
    /** The learner's undo, by the button of the widget's bar or by Ctrl and Z. */
    undo: async () => {
      const frame = await widgetFrame(tab());
      if (undoBy === "bar") await frame.locator("button.undo").click();
      // The widget's document listens for the chord wherever its focus is, which a press would
      // first have to move into the iframe.
      else {
        await frame
          .locator("body")
          .dispatchEvent("keydown", { key: "z", code: "KeyZ", ctrlKey: true });
      }
      await quiet(tab());
    },
    /** The learner's reset, by the button of the widget's bar. */
    reset: async () => {
      await (await widgetFrame(tab())).locator("button.reset").click();
      await quiet(tab());
    },
    /** Lays a step's view of the lesson's segment, as `app` opens a step. */
    view: (params: { readonly step: number; readonly option?: number }) => notify("view", params),
    /** Brings the mode, as `app` does when grown-up mode opens or closes. */
    mode: (mode: "child" | "grown_up") => notify("mode", { mode }),
    /** Says whether the learner makes moves on the widget, as `app` does as a step opens. */
    learnerMoves: (learner: boolean) => notify("settings", { learner_moves: learner }),
  };
}

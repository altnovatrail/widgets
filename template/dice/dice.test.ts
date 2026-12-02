// The test host's own kind but for the browsers: its rules draw each roll from the place of the
// seed its version names, its one show handle is in show.ts, and the shell refuses that handle for
// the change of state it makes, sending nothing of it.
import { describe, expect, test } from "vitest";
import { place } from "../../cores/random.ts";
import type { ToHost } from "../../protocol/messages.ts";
import type { Port } from "../../shell/channel.ts";
import { protocolVersion } from "../../shell/protocol.ts";
import { Shell } from "../../shell/shell.ts";
import type { Drawing, Surface } from "../../shell/widget.ts";
import { dice, MOST_FACES, type Move, type Scene, type State } from "./kind.ts";
import * as show from "./show.ts";
import { diceWidget, look } from "./widget.ts";

const seed = "18446744073709551615";
const roll: Move = { roll: {} };

describe("the rules of the test kind", () => {
  test("read a die of 2 to the most faces, and refuse every other scene", () => {
    expect(dice.read({ faces: 6 })).toEqual({ ok: true, scene: { faces: 6 } });
    expect(dice.read({ faces: MOST_FACES })).toMatchObject({ ok: true });
    for (const faces of [1, MOST_FACES + 1, 2.5, "6"]) {
      expect(dice.read({ faces })).toMatchObject({ ok: false, errors: [{ path: "/faces" }] });
    }
    for (const input of [null, [], 6, { faces: 6, sides: 6 }]) {
      expect(dice.read(input)).toMatchObject({ ok: false, errors: [{ path: "" }] });
    }
  });

  test("roll from the place of the seed that each move's version names", () => {
    const scene: Scene = { faces: 6 };
    let state = dice.start(scene);
    for (let version = 0; version < 4; version += 1) {
      const played = dice.play(scene, state, roll, { version, seed });
      if (!played.ok) throw new Error(played.reason);
      state = played.state;
    }
    expect(state.rolls).toEqual(
      [0, 1, 2, 3].map((v) => Number(place(seed, ["dice", "roll", String(v)]).below(6n)) + 1),
    );
    expect(dice.moves(scene, state)).toEqual([roll]);
    expect(dice.hasGoal(scene)).toBe(false);
    expect(dice.meets(scene, state)).toBe(false);
    for (const other of [
      { throw: {} },
      { roll: null },
      { roll: 5 },
      { roll: [] },
      { roll: { n: 1 } },
      null,
    ]) {
      expect(dice.play(scene, state, other as unknown as Move, { version: 4, seed })).toEqual({
        ok: false,
        reason: "no-such-move",
      });
    }
  });

  test("show every face rolled in the die's part", () => {
    expect(look({ rolls: [3, 1, 6] })).toBe("3 1 6");
  });
});

describe("the handles of the test kind", () => {
  // A drawing that lays nothing: the shell asks it for one part, the die.
  const drawing = (
    surface: Surface<Move>,
  ): Drawing<Scene, State, Move> & { surface: Surface<Move> } => {
    let state: State = { rolls: [] };
    return {
      surface,
      start(view) {
        state = view.state;
      },
      show(view) {
        state = view.state;
      },
      settings() {},
      parts: () => [
        { id: "die", label: "die", box: { x: 0, y: 0, width: 1, height: 1 }, look: look(state) },
      ],
      size: () => ({ ratio: 4 }),
      highlight() {},
      clear() {},
    };
  };

  test("are each of class show an export of show.ts", () => {
    const kind = diceWidget(drawing);
    const exported = Object.values(show);
    for (const handle of kind.handles ?? []) {
      if (handle.class === "show") expect(exported).toContain(handle);
    }
    expect(kind.handles?.map((h) => h.name)).toEqual(["peek"]);
  });

  test("give a show handle that rolls the die a refusal, the state put back and nothing sent", async () => {
    const sent: ToHost[] = [];
    const port: Port = {
      postMessage: (message) => sent.push(structuredClone(message) as ToHost),
      addEventListener() {},
      start() {},
      close() {},
    };
    const shell = new Shell(port, diceWidget(drawing));
    await shell.receive({
      jsonrpc: "2.0",
      id: 1,
      method: "init",
      params: {
        protocol: protocolVersion,
        scene: { faces: 6 },
        mode: "child",
        seed,
        language: "en",
        theme: "light",
        reduced_motion: true,
      },
    });
    const before = sent.length;
    await shell.receive({
      jsonrpc: "2.0",
      id: 2,
      method: "call",
      params: { handle: "peek", arguments: {}, version: 0, batch: 0 },
    });
    expect(sent.slice(before)).toEqual([
      {
        jsonrpc: "2.0",
        id: 2,
        result: { outcome: "refused", version: 0, reason: "changed-state" },
      },
    ]);
  });
});

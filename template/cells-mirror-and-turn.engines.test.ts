// The lesson of mirrors and turns on the flat panel of cells, in the engines, as the platform's host
// plays it: its stages laid by view — the riddle's card with its mirror below and three pictures;
// the key's card for the three steps drawn by pen and the fourth turned by a tap on ⟳; the fork's
// card, each option a move of the card, a half turn and the mirror at its right; the riddle again as
// Шкатулка —, each hint of its data a call of highlight on a square, the dot, a picture, ⟳ or the
// mirror; the tutor's picture of the answer ringed and the card laid faded as the goal asks it; the
// fourth step turned by a tap to the very JSON the lesson writes, and back by the tutor's turn; the
// tutor's own mirror on the fork; and a task of the stage solved alone, refused its showings and the
// card's moves in child mode. Every state is held to what the kind's rules give in Node, and every
// message the widget sends to the protocol. A file apart from the other scenarios of cells, so
// that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { cells } from "../kinds/cells/index.ts";
import type { Move, Scene } from "../kinds/cells/kind.ts";
import { engines, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(cells, given);

// The lesson's scenes, as its brief lays them: Pip's card of 2 by 2 with a dot, its mirror below
// and three pictures; the card turned a quarter, with four pictures; the card at a mirror at its
// right, with three; and the task of the stage solved alone that the brief names, seen flat with
// the mirror its statement places.
const riddle = vectorScene("cells", "mirror-and-turn-riddle");
const key = vectorScene("cells", "mirror-and-turn-key");
const fork = vectorScene("cells", "mirror-and-turn-fork");
const task = {
  ...(vectorScene("cells", "mirror-and-turn-four-part-card-mirror") as Record<string, unknown>),
  view: "flat",
  operations: { card: { mirror: "right" } },
};

const TURN: Move = { card: { turn: "clockwise" } };
const turned = (quarters: number): Move => ({ card: { turn: "clockwise", quarters } });
const MIRROR: Move = { card: { mirror: "right" } };
const pick = (id: string): Move => ({ option: id });

describe.each(engines())("the lesson of mirrors and turns on cells in %s", (engine) => {
  const { open, reply, states, view, mode, hint, drawn, tapOn, shows, moved } = scenarios(
    "cells",
    engine,
  );
  const done = (version: number) => ({ outcome: "done", version });
  const refused = (version: number, reason: string) => ({ outcome: "refused", version, reason });
  const showings = ["rect.mark.answer", "rect.flat-result-edge"];
  const both = [{ handle: "show_answer" }, { handle: "show_result" }];

  test(
    "lays the stages of the lesson by view, its hints as highlights, the answer's picture ringed and the card as the goal asks, step 4 turned by a tap to the state the lesson writes, and the fork's options as moves of the card",
    slow,
    async () => {
      const options = [turned(2), MIRROR];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      expect(await drawn("main.flat > svg")).toBe(1);

      // Загадка: the learner guesses by a tap on a picture, A.
      await tapOn("option-a");
      expect(await drawn("rect.flat-chosen")).toBe(1);

      // Ключ, steps 1 to 3: the hints the yellow square, the blue one, then the dot.
      for (const [i, part] of ["A1", "B1", "sign-1"].entries()) {
        await view({ step: 1 + i });
        expect(await hint([part], 2, 1 + i)).toEqual(done(2));
        expect(await drawn("rect.mark.highlight")).toBe(1);
      }
      // The tutor rings A, the answer, and lays the card turned a quarter beside the card.
      expect(await shows(2, 4, both, showings)).toEqual([1, 1]);
      expect(await drawn("g.flat-card rect.flat-tile")).toBe(2);

      // Ключ, step 4: the hint is ⟳; one tap turns the card a quarter, the state as the lesson
      // writes it, and the showings go with the move. The tutor turns it the rest of the way round.
      await view({ step: 4 });
      expect(await hint(["turn"], 2, 5)).toEqual(done(2));
      await tapOn("turn");
      const last = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(last?.state).toEqual({
        marks: { A1: { color: "yellow" }, B1: { color: "blue" } },
        card: { turn: 1, mirrored: false },
        option: null,
      });
      expect(await drawn(showings.join(", "))).toBe(0);
      await moved(3, 6, "turn", { quarters: 3 });

      // Развилка: the hint the mirror; the half turn, then the flip about the mirror's edge; the
      // tutor holds the card to the mirror again, and shows the answer and the card in the mirror.
      await view({ step: 5 });
      expect(await hint(["mirror"], 5, 7)).toEqual(done(5));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await view({ step: 5, option: 0 });
      await view({ step: 5, option: 1 });
      await moved(7, 8, "mirror", { edge: "right" });
      expect(await shows(8, 9, both, showings)).toEqual([1, 1]);
      expect(await drawn("rect.flat-tile.flat-result")).toBe(2);

      // Шкатулка: the riddle again, nothing chosen, the hint the mirror; the tutor rings A and lays
      // the card as the mirror below shows it.
      await view({ step: 6 });
      expect(await drawn("rect.flat-chosen")).toBe(0);
      expect(await hint(["mirror"], 9, 10)).toEqual(done(9));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      expect(await shows(9, 11, both, showings)).toEqual([1, 1]);
      expect(await drawn("circle.flat-dot.flat-result")).toBe(1);

      const walk = (step: number) => ({ by: "walkthrough", step });
      const [card, quarter, mirror] = [read(riddle), read(key), read(fork)];
      const keyed = statesOf(cells, quarter, [TURN, turned(3)]);
      const forked = options.map((move) => played(cells, mirror, cells.start(mirror), move, at(5)));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(cells, card, cells.start(card), pick("a"), at(0)),
          event: { by: "learner", move: pick("a") },
        },
        { version: 2, state: cells.start(quarter), event: walk(1) },
        { version: 3, state: keyed[0], event: { by: "learner", move: TURN } },
        { version: 4, state: keyed[1], event: { by: "tutor", move: turned(3) } },
        { version: 5, state: cells.start(mirror), event: walk(5) },
        { version: 6, state: forked[0], event: { ...walk(5), option: 0 } },
        { version: 7, state: forked[1], event: { ...walk(5), option: 1 } },
        {
          version: 8,
          state: played(cells, mirror, forked[1] ?? cells.start(mirror), MIRROR, at(7)),
          event: { by: "tutor", move: MIRROR },
        },
        { version: 9, state: cells.start(card), event: walk(6) },
      ]);
    },
  );

  test(
    "refuses the showings and the card's moves in child mode on a task of the stage solved alone, and lays them once grown-up mode opens",
    slow,
    async () => {
      await open({ scene: task, mode: "child" });
      expect(await hint(["mirror"], 0, 1)).toEqual(done(0));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      for (const [i, call] of [
        ...both,
        { handle: "turn", arguments: { quarters: 2 } },
        { handle: "mirror", arguments: { edge: "right" } },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual(refused(0, "not-allowed"));
      }
      expect(await drawn(showings.join(", "))).toBe(0);
      // The learner holds the card to the mirror and turns it, as the brief lets a child do.
      await tapOn("mirror", "turn");

      await mode("grown_up");
      expect(await shows(2, 6, both, showings)).toEqual([1, 1]);
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await drawn(showings.join(", "))).toBe(0);
      await mode("grown_up");
      await moved(2, 7, "turn", { quarters: 2 });
      const scene = read(task);
      const moves = [MIRROR, TURN, turned(2)];
      expect((await states()).map((m) => m.params)).toEqual(
        statesOf(cells, scene, moves).map((state, i) => ({
          version: 1 + i,
          state,
          event: { by: i < 2 ? "learner" : "tutor", move: moves[i] },
        })),
      );
    },
  );
});

// The operation next: a list's next number laid behind its last, while the list has room and numbers. The panel
// lays the number, and never says that it stands in both: the learner finds it. A number supposed goes with it, so that
// the lists show what the learner has laid.
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { type Line, type State, unsupposed } from "./line.js";
import { type List, lengthsOf, mostLaid, mostLists, mostRoom } from "./lists.js";
import { allows, type Operation } from "./operation.js";
import { noOptions, readNone } from "./posts.js";

const lists = (line: Line): readonly List[] => line.lists ?? [];

export const next: Operation<true> = {
  name: "next",
  schema: {
    options: noOptions(
      "Lay a list's next number behind its last, by its step or the next smaller divisor, while the list has room and numbers left; only on a line of lists of numbers; no parameters.",
    ),
    move: {
      description: "The list that goes on, by its place among the lists, from 1.",
      type: "integer",
      minimum: 1,
      maximum: mostLists,
    },
    state: {
      member: "lengths",
      schema: {
        description: "How many numbers each list has laid, in the lists' order.",
        type: "array",
        items: {
          description: "The numbers a list has laid.",
          type: "integer",
          minimum: 1,
          maximum: mostRoom,
        },
        maxItems: mostLists,
      },
    },
  },
  scene: [
    {
      description: "A next number only of lists of numbers.",
      not: {
        properties: {
          operations: allows("next"),
          line: {
            description: "A line with no lists.",
            not: {
              properties: { lists: { description: "Lists of numbers." } },
              required: ["lists"],
            },
          },
        },
        required: ["operations", "line"],
      },
    },
  ],

  read(value: unknown, line: Line, path: string, errors: SceneError[]) {
    if (readNone(value, path, errors) === undefined) return undefined;
    if (line.lists !== null) return true;
    errors.push({ path, message: "a line of lists of numbers, by its member lists" });
    return undefined;
  },
  start: (line: Line) => lists(line).map(({ given }) => given),

  play(line: Line, _options: true, state: State, move: Json): Played<State> {
    const lengths = lengthsOf(line, lists(line), state);
    const length = Number.isInteger(move) ? lengths[(move as number) - 1] : undefined;
    if (length === undefined) return { ok: false, reason: "no-list" };
    const list = lists(line)[(move as number) - 1] as List;
    if (length >= mostLaid(line, lists(line), list)) return { ok: false, reason: "list-full" };
    return {
      ok: true,
      state: {
        ...state,
        ...unsupposed(state),
        lengths: lengths.map((kept, i) => (i + 1 === move ? kept + 1 : kept)),
      },
    };
  },

  moves(line: Line, _options: true, state: State) {
    const all = lists(line);
    return lengthsOf(line, all, state).flatMap((length, i) =>
      length < mostLaid(line, all, all[i] as List) ? [i + 1] : [],
    );
  },
};

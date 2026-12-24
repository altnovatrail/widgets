// A row whose statement goes on past the places drawn. A goal that asks past the row tells it by
// itself; a scene with no goal, as a fork's, which only supposes, says it by the line's member
// "goes_on". It changes no rule.
import type { SceneError } from "../../cores/kind.js";
import type { Schema } from "./operation.js";

/** The members of a line that lay something by its last place, or a queue that ends there. */
const ending = ["posts", "gears", "clues", "story", "room"] as const;
/** The members that, where true, leave no end to go on from, or take the room of the sign. */
const endless = ["closed", "vertical", "end_words", "squares"] as const;

/** Adds the error of a row said to go on that is no open row of things lying flat, or ends there. */
export function onwardTaken(
  o: { readonly [member: string]: unknown },
  path: string,
  errors: SceneError[],
): void {
  const beside = ending.some((m) => o[m] !== undefined) || endless.some((m) => o[m] === true);
  if (o.holds !== undefined && !beside) return;
  errors.push({
    path,
    message: `a row that goes on only of an open row of things lying flat, with none of ${ending.join(", ")}, end_words or squares`,
  });
}

/** The member of the line's schema this module reads. */
export const onwardSchema: Schema = {
  description:
    "Whether the statement's row goes on past the last place drawn, which the panel says by a sign after it, three dots, where no goal tells it: a fork's scene, whose words ask a place far past the row. A goal beside it asks past the row too, which draws the sign by itself. An open row of things lying flat, with no posts, gears, clues, story, room, words under its ends or squares as parts. False where left out; it changes no rule.",
  type: "boolean",
};

/** The scenes the reading refuses that the schema can say too. */
export const onwardRules = (): Schema[] =>
  [
    ...ending.map((member) => [member, { description: "Given." }] as const),
    ...endless.map((member) => [member, { description: "True.", const: true }] as const),
  ].map(([member, given]) => ({
    description: "A row that goes on past its last place, open and lying flat.",
    not: {
      properties: { [member]: given, goes_on: { description: "Going on.", const: true } },
      required: [member, "goes_on"],
    },
  }));

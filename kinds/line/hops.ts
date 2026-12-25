// A line of posts whose gaps a learner hops over, a mark of the lesson's step on each gap: the hops
// go from place to place, so a gap is framed that far, and the stage keeps the room of a hop over
// the posts, under the spacing's words. The line says it itself, as a hop is the host's to draw and
// a line of posts otherwise frames its gaps between the posts. It changes no rule.
import type { SceneError } from "../../cores/kind.js";
import { holding, type Schema } from "./operation.js";

/** The members of a line that lay something where the hops go, or are no line of posts. */
export const besideHops = [
  ...["holds", "room", "clues", "story", "gears", "lines", "lists", "braces", "body"],
] as const;
/** The operations a row hopped over plays: a jumper's arcs would lie where the hops do, and a fill or a cut has no room. */
export const underHops: ReadonlySet<string> = new Set(["post", "choose", "suppose"]);
/** Whether the gap from one place to another is one a hop goes over: between two neighbours. */
export const hopped = (line: { readonly hops: boolean }, gap: readonly [number, number]): boolean =>
  line.hops && gap[1] - gap[0] === 1;

/** The members that, where true, leave no row for the hops to go along. */
const noRow = ["closed", "vertical"] as const;

/** Adds the error of hops over the gaps of what is no open row of posts lying flat. */
export function hopsTaken(
  o: { readonly [member: string]: unknown },
  path: string,
  errors: SceneError[],
): void {
  const beside = besideHops.some((m) => o[m] !== undefined) || noRow.some((m) => o[m] === true);
  if (Array.isArray(o.posts) && o.posts.length > 0 && !beside) return;
  errors.push({
    path,
    message: `hops only over an open row of posts lying flat, one given at least, with none of ${besideHops.join(", ")}`,
  });
}

/** The member of the line's schema this module reads. */
export const hopsSchema: Schema = {
  description: `Whether a learner hops over the gaps of a row of posts, a mark of a lesson's step on each: every gap between two neighbouring places is a part framed from the one place to the other, whatever stands on them, and the panel keeps the room of a hop over the posts, the spacing's words over it. Every scene of a stage has it, so that the row stands still from step to step. An open row of posts lying flat, one given at least, with none of ${besideHops.join(", ")}. Only post, choose and suppose play on it. False where left out; it changes no rule.`,
  type: "boolean",
};

/** The scenes the reading refuses that the schema can say too. */
export const hopsRules = (): Schema[] => [
  ...[
    ...besideHops.map((member) => [member, { description: "Given." }] as const),
    ...noRow.map((member) => [member, { description: "True.", const: true }] as const),
    ["posts", { description: "None.", maxItems: 0 }] as const,
  ].map(([member, given]) => ({
    description: "Hops over an open row of posts lying flat.",
    not: {
      properties: { [member]: given, hops: { description: "Hopped.", const: true } },
      required: [member, "hops"],
    },
  })),
  {
    description: "Hops over a row that gives a post.",
    not: {
      properties: {
        posts: { description: "None given.", not: {} },
        hops: { description: "Hopped.", const: true },
      },
      required: ["hops"],
    },
  },
];

/** What the schema refuses of a scene whose row is hopped over, for its allOf. */
export const hopsSceneRules = (): Schema[] => [
  {
    description: "Post, choose and suppose alone on a row hopped over.",
    not: {
      properties: {
        line: holding("Hopped over.", "hops", { description: "True.", const: true }),
        operations: {
          description: "Allowing another operation.",
          not: { propertyNames: { description: "An operation it plays.", enum: [...underHops] } },
        },
      },
      required: ["line", "operations"],
    },
  },
];

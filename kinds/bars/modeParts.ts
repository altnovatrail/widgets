// What the parts of the modes of bars for the lessons of grade 6 share: the parts of a scene's
// options, and what a lesson's step hides — the numbers, the buttons and the options, and nothing of
// the picture itself.
import { hiddenSection } from "../hidden.js";
import type { Option } from "./scene.js";

/** The parts of a scene's options. */
export const optionParts = ({ options }: { readonly options: readonly Option[] | null }) =>
  (options ?? []).map(({ id }) => ({ id: `option-${id}`, of: "option", option: id }) as const);

/** The parts less those a step hides: its numbers, its buttons, and its options. */
export function lessHidden<P extends { readonly id: string; readonly of: string }>(
  parts: readonly P[],
  hidden: readonly string[],
): P[] {
  const ids = (of: string) => parts.filter((part) => part.of === of).map(({ id }) => id);
  const may = [...ids("number"), ...ids("button")];
  const gone = new Set([
    ...hidden.filter((id) => may.includes(id)),
    ...hiddenSection(null, ids("option"), hidden).members,
  ]);
  return parts.filter(({ id }) => !gone.has(id));
}

// What the modes of bars that ask a number read alike: the option whose ID is the answer in figures,
// the option a state holds chosen, and a tap on one.
import { isObject } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Option } from "./scene.js";

/** The options a scene lays, or null. */
interface Laid {
  readonly options: readonly Option[] | null;
}

/**
 * The option that says the answer: none with no goal or no options, and an error where options are
 * laid and none is the answer.
 */
export function answeringOf(
  options: readonly Option[] | null,
  answer: number | null,
  path: string,
  errors: SceneError[],
): string | null {
  if (answer === null || options === null) return null;
  const answering = options.find(({ id }) => id === String(answer))?.id;
  if (answering === undefined) {
    errors.push({ path, message: "an option whose ID is the answer in figures" });
  }
  return answering ?? null;
}

/** The option a state holds chosen; one the scene does not lay counts as none. */
export function chosenIn({ options }: Laid, state: unknown): string | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return options?.find(({ id }) => id === value)?.id ?? null;
}

/** What a tap on an option leaves chosen, the one chosen let go; or why it is refused. */
export function choosing(
  { options }: Laid,
  now: string | null,
  id: unknown,
): { readonly chosen: string | null } | string {
  if (options === null) return "op-not-in-scene";
  if (typeof id !== "string") return "not-a-move";
  if (!options.some((option) => option.id === id)) return "no-option";
  return { chosen: now === id ? null : id };
}

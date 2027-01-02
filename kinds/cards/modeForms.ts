// The limits and the forms that the modes of cards with a root member of their own share: how long a
// name is, the list of what was found, which fills from its first place to its last, and what a step
// hides of them.
import { isObject } from "../../cores/json.js";
import type { Played } from "../../cores/kind.js";
import { hiddenSection } from "../hidden.js";

/** The longest name of a heap: a phone writes it over a heap a third of the panel wide. */
export const maxName = 10;

/** The parts of the button that writes what stands into the list, and of the list. */
export const KEEP_PART = "keep";
export const LIST_PART = "list";
/** The part of what the list holds, by how the list writes it. */
export const keptPart = (text: string): string => `kept-${text}`;

/** A part of a mode: what it is, by the names a mode gives its own. */
export interface ModePart {
  readonly id: string;
  readonly of: string;
}

/** What a tap keeps, one, or what an option of a fork lays, every one. */
export const keeps = ["one", "all"] as const;
export type Keep = (typeof keeps)[number];

/** What a state's list holds of what there is to find, in its order. */
export function keptOf(all: readonly string[], state: unknown): readonly string[] {
  const held: unknown = isObject(state) ? state.kept : undefined;
  return all.filter((text) => Array.isArray(held) && held.includes(text));
}

/**
 * What `keep` leaves of a list: the one that stands beside those before, or every one; or why it is
 * refused. A list with everything in it lets nothing stand, so that one state alone holds it.
 */
export function keeping(
  all: readonly string[],
  kept: readonly string[],
  standing: string | null,
  value: unknown,
): readonly string[] | string {
  if (value === "all") return all;
  if (value !== "one") return "not-a-move";
  if (kept.length === all.length) return "all-kept";
  if (standing === null) return "not-full";
  if (kept.includes(standing)) return "kept-already";
  return all.filter((text) => text === standing || kept.includes(text));
}

export const refusal = (reason: string): Played<never> => ({ ok: false, reason });

/** The parts less those a step hides: the whole of some, each by its ID, and what goes with each. */
export function without<P extends ModePart>(
  parts: readonly P[],
  hidden: readonly string[],
  may: readonly string[],
  within: (part: P) => string | null,
): P[] {
  const gone = hiddenSection(null, may, hidden).members;
  return parts.filter((part) => !gone.has(part.id) && !gone.has(within(part) ?? ""));
}

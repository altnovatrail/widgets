// The supposition of the gears' ways, the form `{ways}` of the move suppose: a way for each gear,
// from the line's first place, as a fork's option says a rule for the chain — "they all turn the
// same way", "every other one, to the end". It is held against how the gears turn, going out from
// the driver along the chain, up to the first gear whose way breaks the rule: a gear that touches a
// turning one and turns its way or stands still, or one that nothing turns and that turns.
import { isObject } from "../../cores/json.js";
import { ways as allWays, opposite, turnsOf, type Way } from "./gears.js";
import type { Line, State } from "./line.js";

/** What a supposition of ways gives: each gear's way, and the first gear that breaks the rule. */
export interface WaysSupposition {
  /** Each gear, the places in order, with the way supposed for it. */
  readonly laid: readonly { readonly place: number; readonly way: Way }[];
  /**
   * The first gear, going out from the driver along the chain — the nearer first, and of two as
   * near the one on the lower place —, whose way breaks the rule; null where every gear keeps it.
   */
  readonly breaks: number | null;
  /**
   * The way the rule gives the gear that breaks it, given the ways before it; null where none
   * breaks, or where the driver whose way is not told is supposed still, which either way would
   * mend.
   */
  readonly wants: Way | null;
}

/**
 * The ways a move or a state names: one of the three ways for each gear, from the line's first
 * place; or why it names none.
 */
export function waysOf(line: Line, value: unknown): readonly Way[] | "no-ways" {
  if (!isObject(value) || Object.keys(value).some((name) => name !== "ways")) return "no-ways";
  const ways = value.ways;
  return Array.isArray(ways) &&
    ways.length === line.places &&
    ways.every((way) => allWays.includes(way as Way))
    ? (ways as Way[])
    : "no-ways";
}

/**
 * The ways supposed in a state, or null. A state reported from outside the kind may hold anything
 * under "supposed": what names no way for each gear, or ways on a line with no gears, counts as
 * none.
 */
export function supposedWaysOf(line: Line, state: State): readonly Way[] | null {
  if (line.gears === null) return null;
  const ways = waysOf(line, state.supposed);
  return typeof ways === "string" ? null : ways;
}

/**
 * The ways laid on every gear, and the first gear, going out from the driver, whose way breaks the
 * rule: the driver turning its way given, or either way where none is; each gear that touches a
 * turning one the other way; every gear nothing turns still. A supposition that keeps the rule is
 * the chain acted out, as a state of marks that meets the goal of the gears.
 */
export function waysSupposition(line: Line, ways: readonly Way[]): WaysSupposition {
  const gears = line.gears;
  if (gears === null || ways.length !== line.places) {
    throw new Error("a supposition of a way for each gear, on a line with gears");
  }
  const laid = ways.map((way, i) => ({ place: line.first + i, way }));
  const at = (place: number) => ways[place - line.first] as Way;
  const driver = at(gears.driver);
  if (driver === "still" || (gears.way !== null && driver !== gears.way)) {
    return { laid, breaks: gears.driver, wants: gears.way };
  }
  const turns = turnsOf(line, gears);
  const out = [...turns.keys()]
    .filter((place) => place !== gears.driver)
    .sort((a, b) => Math.abs(a - gears.driver) - Math.abs(b - gears.driver) || a - b);
  for (const place of out) {
    const t = turns.get(place);
    const wants = t === 0 ? "still" : t === 1 ? driver : opposite(driver);
    if (at(place) !== wants) return { laid, breaks: place, wants };
  }
  return { laid, breaks: null, wants: null };
}

// The level rows of a scene, equations of the core of constraints, solved for as many shapes as they
// tell: each by itself, or by as few others as the rows leave open. They say no more by it, but the
// core reads a number off one equation, where it would try thousands for two that share a shape.
import type { Constraint } from "../../cores/constraints.js";

/** An equation as whole numbers: how many times each variable counts, then whatever goes with it. */
export type Row = readonly bigint[];

/** The greatest factor or total an equation given keeps: a sum of its terms stays an exact number. */
const mostKept = 1_000_000_000n;

const abs = (n: bigint): bigint => (n < 0n ? -n : n);

const common = (a: bigint, b: bigint): bigint => (b === 0n ? abs(a) : common(b, a % b));

/** An equation divided by what all its numbers share. */
function lowest(row: Row): Row {
  const shared = row.reduce((a, b) => common(a, b), 0n);
  return shared > 1n ? row.map((n) => n / shared) : row;
}

/** An equation less so many of another that the variable at a place drops out of it. */
const without = (row: Row, by: Row, at: number): Row => {
  const [times, own] = [by[at] as bigint, row[at] as bigint];
  return own === 0n ? row : lowest(row.map((n, i) => n * times - (by[i] as bigint) * own));
};

/**
 * Equations with each of their first so many variables in turn taken out of every one but one,
 * where some still has it: a variable by itself where they tell it, by as few others as they leave
 * open where not. Whatever a row carries past its variables goes with it, times as many.
 */
export function eliminated(
  given: readonly Row[],
  variables: number,
): { readonly rows: readonly Row[]; readonly led: ReadonlySet<number> } {
  let rows = given;
  const led = new Set<number>();
  for (let at = 0; at < variables; at += 1) {
    const lead = rows.findIndex((row, i) => !led.has(i) && row[at] !== 0n);
    if (lead === -1) continue;
    const by = rows[lead] as Row;
    rows = rows.map((row, i) => (i === lead ? row : without(row, by, at)));
    led.add(lead);
  }
  return { rows, led };
}

/**
 * What the equations among the constraints come to, each variable in turn taken out of every one but
 * one: constraints that hold wherever those do, but the ones whose numbers grow past an exact sum.
 */
export function reducedOf(constraints: readonly Constraint[], variables: number): Constraint[] {
  const given = constraints.flatMap((constraint) => {
    if (constraint.kind !== "linear" || constraint.relation !== "equal") return [];
    const factors = new Map(constraint.terms.map((term) => [term.variable, term.factor]));
    const row = Array.from({ length: variables }, (_, i) => BigInt(factors.get(i) ?? 0));
    return [[...row, BigInt(constraint.total)]];
  });
  const { rows, led } = eliminated(given, variables);
  return rows
    .filter((row, i) => led.has(i) && row.every((n) => abs(n) <= mostKept))
    .map((row) => ({
      kind: "linear",
      terms: row
        .slice(0, variables)
        .flatMap((factor, variable) =>
          factor === 0n ? [] : [{ variable, factor: Number(factor) }],
        ),
      relation: "equal",
      total: Number(row[variables]),
    }));
}

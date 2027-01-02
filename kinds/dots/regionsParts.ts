// The parts of a picture of areas, a scene of dots: its points, the lines drawn from the start, by
// the stretches between neighbouring points and then by the lines that pass one, the figures the scene
// names or its lines cut, and its triangle with the places of the tip, and its heights.
import { pointPart } from "./pieces.js";
import { areaPart, type Regions, sidePartOf } from "./regions.js";
import type { RegionsGoal } from "./regionsPlay.js";
import { heightPart } from "./slide.js";
import { topPart, trianglePart } from "./triangle.js";

/** The figures of the picture a part is of: each piece, each told, and each a goal asks. */
export function figuresOf(regions: Regions, goal: RegionsGoal | null): string[] {
  const asked =
    goal === null
      ? []
      : "area" in goal
        ? (goal.area ?? [])
        : "difference" in goal
          ? goal.difference
          : "times" in goal
            ? goal.times
            : [];
  return [
    ...new Set([
      ...(regions.shares?.pieces ?? []),
      ...regions.told.map(({ figure }) => figure),
      ...asked,
    ]),
  ];
}

export type RegionPart = {
  readonly id: string;
  readonly of: "point" | "stretch" | "area" | "triangle" | "top" | "height";
};

export function regionParts(
  regions: Regions,
  goal: RegionsGoal | null,
  slides: boolean,
): RegionPart[] {
  const slider = regions.slide?.triangle ?? null;
  return [
    ...regions.points.map(({ name }): RegionPart => ({ id: pointPart(name), of: "point" })),
    ...[...regions.stretches, ...regions.sides].map(
      (side): RegionPart => ({ id: sidePartOf(side), of: "stretch" }),
    ),
    ...figuresOf(regions, goal).map((figure): RegionPart => ({ id: areaPart(figure), of: "area" })),
    ...(slider?.tips ?? []).map(
      (_, i): RegionPart => ({ id: trianglePart(i + 1), of: "triangle" }),
    ),
    ...(slides ? (slider?.places ?? []) : []).map(
      (_, at): RegionPart => ({ id: topPart(at), of: "top" }),
    ),
    ...(regions.slide?.heights ?? []).map(
      (_, i): RegionPart => ({ id: heightPart(i + 1), of: "height" }),
    ),
  ];
}

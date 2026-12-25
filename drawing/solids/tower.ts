// A tower of dice, one on another, in CSS pixels: each die in the depth a die alone is drawn in,
// its front and its right in sight, and the top of the highest. Nothing in it moves. Nothing here
// names the DOM.
import {
  type Tower,
  towerDie,
  towerFace,
  towerFaces,
  towerWhole,
} from "../../kinds/solids/tower.js";
import type { Box, Point } from "../frame.js";
import type { Drawn } from "../line/shapes.js";
import { boxOf, corners, DEPTH, polygon, projector } from "./building.js";
import { dotsOn, faceMap } from "./die.js";
import type { Sizes } from "./sizes.js";

export interface LaidTowerDie {
  readonly id: string;
  /** Its place from the table. */
  readonly place: number;
  readonly box: Box;
  readonly faces: readonly {
    readonly id: string;
    readonly face: "top" | "front" | "right";
    readonly dots: number;
    readonly box: Box;
    readonly outline: readonly Point[];
  }[];
}

export interface LaidDiceTower {
  readonly id: string;
  readonly box: Box;
  readonly dice: readonly LaidTowerDie[];
  readonly figures: readonly Drawn[];
}

/**
 * The tower from its top left corner, its dice smaller where it would pass the height for a block.
 */
export function layDiceTower(tower: Tower, s: Sizes, at: Point): LaidDiceTower {
  const high = tower.dice.length;
  const edge = Math.min(s.towerEdge, s.blockHeight / (high + DEPTH));
  const project = projector(edge, at.x + DEPTH * edge, at.y + high * edge);
  const dice = tower.dice.map((die, i): LaidTowerDie => {
    const place = i + 1;
    const faces = towerFaces(tower, place).map((face) => {
      const outline = corners({ x: 0, y: 0, z: i }, face, project);
      const dots = face === "top" ? tower.top : die[face];
      return { id: towerFace(place, face), face, dots, outline, box: boxOf(outline) };
    });
    const box = boxOf(faces.flatMap((f) => f.outline));
    return { id: towerDie(place), place, box, faces };
  });
  const figures = dice.flatMap((die) =>
    die.faces.flatMap((f) => [
      polygon(`die-face die-${f.face}`, f.outline),
      ...dotsOn("die-dot", faceMap(f.outline), f.dots),
    ]),
  );
  return { id: towerWhole, box: boxOf(dice.flatMap((die) => corner(die.box))), dice, figures };
}

const corner = ({ x, y, width, height }: Box): Point[] => [
  { x, y },
  { x: x + width, y: y + height },
];

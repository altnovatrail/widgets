// The operations and goals of the kind cells. A new operation or goal is a module of its own,
// listed here, with the next minor version: nothing else of the kind changes for it.
import { partsAlike, partsAlikeCells, partsAlikeWays } from "./alike.js";
import { bishop, bishopOn, bishopReach } from "./bishop.js";
import { bounce, bounceValue } from "./bounce.js";
import { card, cardAs } from "./card.js";
import { choose } from "./choose.js";
import { thingCount } from "./count.js";
import { countFrom } from "./counted.js";
import { counter, counterIn, counterMissed } from "./counter.js";
import { cellsApart, cut, cutAs, cutWays, nodes, parts, sides } from "./cut.js";
import { factors, factorsDone, factorsGather } from "./factors.js";
import { area, cellsBeside, perimeter } from "./figure.js";
import { candidates, fill } from "./fill.js";
import { shapeFills } from "./fills.js";
import { fold } from "./fold.js";
import { paperHoles } from "./holes.js";
import { knight, knightOn } from "./knight.js";
import { latin } from "./latin.js";
import { layOn } from "./lay.js";
import { lines, linesCount } from "./lines.js";
import { numberAt } from "./number.js";
import { oddShape } from "./odd.js";
import type { Registry } from "./operation.js";
import { overlay, overlaySeen } from "./overlay.js";
import { paint } from "./paint.js";
import { allPainted, cellsPainted } from "./painted.js";
import { paper } from "./paper.js";
import { largestPart, partsBeside } from "./part.js";
import { path, pathAll, pathClosed, pathCount, pathTo } from "./path.js";
import { pile } from "./pile.js";
import { pileAt } from "./pileAt.js";
import { pinwheel, pinwheelValue } from "./pinwheel.js";
import {
  polyomino,
  polyominoCover,
  polyominoEmpty,
  polyominoMost,
  polyominoPlacings,
  polyominoShapes,
  polyominoTilings,
} from "./polyomino.js";
import { thingAt } from "./position.js";
import { pull, pullValue } from "./pull.js";
import { paperAs } from "./punch.js";
import { rectangle, rectangleAreaPerimeter } from "./rectangle.js";
import { polyominoFill } from "./set.js";
import { colorMore } from "./share.js";
import { shots, shotsValue } from "./shots.js";
import { sieve, sieveLeast } from "./sieve.js";
import { shapeLeft } from "./spare.js";
import { squaresFewest } from "./squares.js";
import { step, stepOn, stepReach, stepReachThing } from "./step.js";
import { strip, stripDone, stripEnd, stripFaces, stripTo } from "./strip.js";
import { strips, stripsValue } from "./strips.js";
import { mirrorSymmetric, quarterTurnSymmetric } from "./symmetric.js";
import { tangram, tangramFill } from "./tangram.js";
import { triangles, trianglesValue } from "./triangles.js";
import { walkOption } from "./walk.js";

export const registry: Registry = {
  version: "3.46",
  operations: [
    fold,
    paint,
    step,
    knight,
    bishop,
    paper,
    counter,
    sieve,
    path,
    cut,
    polyomino,
    rectangle,
    choose,
    strip,
    tangram,
    card,
    overlay,
    pile,
    fill,
    candidates,
    countFrom,
    layOn,
    walkOption,
    factors,
    lines,
    strips,
    pinwheel,
    pull,
    triangles,
    bounce,
    shots,
  ],
  goals: [
    allPainted,
    cellsPainted,
    stepOn,
    knightOn,
    bishopOn,
    quarterTurnSymmetric,
    mirrorSymmetric,
    stepReach,
    stepReachThing,
    bishopReach,
    paperHoles,
    perimeter,
    area,
    cellsBeside,
    rectangleAreaPerimeter,
    numberAt,
    counterIn,
    counterMissed,
    sieveLeast,
    pathTo,
    pathCount,
    pathClosed,
    parts,
    largestPart,
    partsBeside,
    cutWays,
    partsAlike,
    partsAlikeWays,
    partsAlikeCells,
    cellsApart,
    cutAs,
    nodes,
    sides,
    polyominoCover,
    polyominoTilings,
    polyominoMost,
    polyominoEmpty,
    polyominoPlacings,
    polyominoShapes,
    polyominoFill,
    shapeFills,
    oddShape,
    shapeLeft,
    thingAt,
    thingCount,
    stripEnd,
    stripTo,
    stripFaces,
    stripDone,
    tangramFill,
    colorMore,
    cardAs,
    overlaySeen,
    pileAt,
    paperAs,
    latin,
    factorsDone,
    factorsGather,
    linesCount,
    squaresFewest,
    stripsValue,
    pinwheelValue,
    pullValue,
    pathAll,
    trianglesValue,
    bounceValue,
    shotsValue,
  ],
};

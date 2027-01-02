// The operations and goals of the kind line. A new operation or goal is a module of its own,
// listed here, with the next minor version: nothing else of the kind changes for it.
import { axesOperation, axesValue } from "./axes.js";
import { beside, besideValue } from "./beside.js";
import { choose, fill } from "./box.js";
import { change } from "./change.js";
import { common } from "./common.js";
import { crossOut } from "./cross.js";
import { cut } from "./cut.js";
import { between, counted, ends } from "./ends.js";
import { counters, every } from "./goals.js";
import { jump } from "./jump.js";
import { laid } from "./laid.js";
import { next } from "./next.js";
import type { Registry } from "./operation.js";
import { order } from "./order.js";
import { pair } from "./pair.js";
import { pattern } from "./pattern.js";
import { post } from "./posts.js";
import { round } from "./round.js";
import { sorted } from "./sorted.js";
import { stack, stackValue } from "./stack.js";
import { step } from "./step.js";
import { suppose } from "./suppose.js";
import { gears, turn } from "./turn.js";
import { worth } from "./worth.js";
import { zero, zeroValue } from "./zero.js";

export const registry: Registry = {
  version: "1.34",
  operations: [
    post,
    cut,
    jump,
    fill,
    choose,
    suppose,
    change,
    turn,
    crossOut,
    pair,
    next,
    step,
    zero,
    axesOperation,
    stack,
    beside,
  ],
  goals: [
    counters,
    every,
    pattern,
    order,
    laid,
    ends,
    counted,
    between,
    sorted,
    gears,
    worth,
    common,
    ...round,
    zeroValue,
    axesValue,
    stackValue,
    besideValue,
  ],
};

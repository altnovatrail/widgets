// The operations and goals of the kind line. A new operation or goal is a module of its own,
// listed here, with the next minor version: nothing else of the kind changes for it.
import { choose, fill } from "./box.js";
import { change } from "./change.js";
import { cut } from "./cut.js";
import { ends } from "./ends.js";
import { counters, every } from "./goals.js";
import { jump } from "./jump.js";
import type { Registry } from "./operation.js";
import { order } from "./order.js";
import { pattern } from "./pattern.js";
import { post } from "./posts.js";

export const registry: Registry = {
  version: "1.8",
  operations: [post, cut, jump, fill, choose, change],
  goals: [counters, every, pattern, order, ends],
};

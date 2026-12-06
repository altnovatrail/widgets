// Type-checked and never run: the generated types take a message the schemas take, and refuse,
// where a type can say it, one they refuse.
import type { InitParams, PartsParams, Size, StateParams, ToHost, ToWidget } from "./messages.js";

export const init: ToWidget = {
  jsonrpc: "2.0",
  id: 1,
  method: "init",
  params: {
    protocol: "1.2",
    scene: { sheet: { rows: 1, cols: 4 } },
    mode: "child",
    seed: "18446744073709551615",
    language: "en",
    theme: "light",
    reduced_motion: false,
  },
};

export const ready: ToHost = {
  jsonrpc: "2.0",
  id: 1,
  result: {
    protocol: "1.2",
    kind: "cells",
    kind_version: "2.0",
    version: 0,
    parts: [],
    size: { ratio: 1 },
  },
};

export const events: StateParams[] = [
  { version: 1, state: { marks: {} }, event: { by: "learner", move: { fold: { line: "v2" } } } },
  { version: 2, state: { marks: {} }, event: { by: "tutor", rewind: "undo" } },
  { version: 3, state: { marks: {} }, event: { by: "walkthrough", step: 1, option: 0 } },
];

// @ts-expect-error proportions and a width
export const size: Size = { ratio: 1, width: 3 };

// @ts-expect-error the parts and that they are moving
export const parts: PartsParams = { version: 1, parts: [], moving: true };

const settings = {
  protocol: "1.2",
  mode: "child",
  seed: "0",
  language: "en",
  theme: "dark",
  reduced_motion: true,
} as const;

// @ts-expect-error neither a scene nor a segment
export const bare: InitParams = settings;

// @ts-expect-error a scene and a segment both
export const both: InitParams = { ...settings, scene: {}, segment: { scenes: {}, steps: [] } };

export const walkthrough: StateParams = {
  version: 1,
  state: {},
  // @ts-expect-error the walkthrough makes no move
  event: { by: "walkthrough", move: {} },
};

const box = { x: 46, y: 30, width: 26, height: 13 };

export const outlined: PartsParams = {
  version: 0,
  parts: [
    {
      id: "back-1",
      label: "The tower of one cube at the back left",
      box,
      outline: [
        [
          { x: 59, y: 30 },
          { x: 72, y: 30 },
          { x: 59, y: 43 },
        ],
      ],
      changed: 0,
    },
  ],
};

export const deep: PartsParams = {
  version: 0,
  // @ts-expect-error a corner with a depth
  parts: [{ id: "back-1", label: "", box, outline: [[{ x: 59, y: 30, z: 1 }]], changed: 0 }],
};

// The parameters an operation or a goal of paint takes in a scene: the one colour it lays or asks.
import { object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Schema } from "./operation.js";
import { type Color, colors, type Mark } from "./sheet.js";

/** The schema of the parameters {"color": <colour>}, with what the colour does there. */
export function colorOptions(description: string, color: string): Schema {
  return {
    description,
    type: "object",
    properties: { color: { description: color, enum: [...colors] } },
    required: ["color"],
    unevaluatedProperties: false,
  };
}

/** The colour of the parameters {"color": <colour>}, or undefined with its errors added. */
export function readColor(value: unknown, path: string, errors: SceneError[]): Color | undefined {
  const o = object(value, path, errors, ["color"]);
  return o === undefined
    ? undefined
    : (string(o.color, pointer(path, "color"), errors, colors, `one of ${colors.join(", ")}`) as
        | Color
        | undefined);
}

/** The mark with the colour laid over it: another colour gives way, a number stays. */
export function painted(mark: Mark | undefined, color: Color): Mark {
  return { ...mark, color };
}

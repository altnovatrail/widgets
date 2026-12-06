// Things in the cells of a sheet — fruit in a market stall, toys in a box, animals in a row — each
// named once by an ID of its own with how it looks, and the cells that hold them. The looks are
// those of a line's things, read by the same code, with the letter of a cell beside them and more
// pictures: one set of looks, which one drawing draws. Things lie still: no move changes them, and
// they change no rule of another operation but one: a thing that blocks, as a rock, is a stone no
// figure steps on. A goal reads them, and a tap chooses a cell that holds one.
import { isObject, map, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import {
  idPattern,
  type Look,
  pictures as linePictures,
  lookForm,
  lookForms,
  maxIdLength,
  maxThings,
  readLook,
} from "../line/things.js";
import type { Schema } from "./operation.js";
import type { Direction } from "./path.js";

/**
 * The pictures beyond a line's that the things in cells of the course's first grade draw: the fruit,
 * the food, the stickers, the toys, the vegetables, the animals, the clothes, the things of a
 * cupboard and the vehicles of the topic of positions, the ladybird, the snail, the plants and the
 * landmarks of a map — a tree, a snowman, the moon — that the strips of arrows of the topics of
 * paths and positions pass, and the clothes, the small things and the aeroplane of the topic of rows
 * and columns. They have no figures yet: the drawing of things in cells draws them, and a line's set
 * then takes them, so that the two kinds share one set.
 */
export const morePictures = [
  ...["blueberries", "cherries", "coconut", "grapes", "biscuit", "bread", "cheese", "honey"],
  ...["milk", "pizza", "clover", "cloud", "fir-tree", "rainbow", "snowflake", "sun"],
  ...["aubergine", "broccoli", "corn", "garlic", "mushroom", "pepper", "dog", "dolphin"],
  ...["octopus", "penguin", "whale", "gloves", "socks", "lion", "snail", "bucket", "candle"],
  ...["crown", "lantern", "lorry", "ladybird", "cactus", "palm-tree", "puzzle-piece", "tree"],
  ...["snowman", "moon", "glasses", "shoe", "backpack", "ring", "button", "aeroplane"],
] as const;

/** The pictures a thing in a cell may be: a line's and those beyond them. */
export const pictures = [...linePictures, ...morePictures] as const;
export type Picture = (typeof pictures)[number];

/** The letters a cell may show, one capital Latin letter, as the options A to E of a task. */
export const letterPattern = /^[A-Z]$/;

/**
 * How a thing in a cell looks: a look of a line's things, or a letter; a picture may face us, as
 * children on a stage do, and its own right is then our left.
 */
export type CellThing = (Look<Picture> | { readonly letter: string }) & {
  readonly faces?: "us";
};

/** The things of a sheet: each by its ID, and the ID each cell that holds one holds. */
export interface CellThings {
  readonly things: ReadonlyMap<string, CellThing>;
  /** The ID of the thing each cell holds, by the cell's index; a cell with none is left out. */
  readonly holds: ReadonlyMap<number, string>;
  /** The IDs of the things that block: stones, which no figure steps on. */
  readonly blocking: ReadonlySet<string>;
}

/** The part of a thing on the widget, which the key of a goal that asks a thing names. */
export const thingPart = (id: string): string => `thing-${id}`;

/**
 * A thing in a cell as a scene describes it, or undefined with its errors added: its look, and
 * beside a picture whether it faces us.
 */
export function readCellThing(
  value: unknown,
  path: string,
  errors: SceneError[],
): CellThing | undefined {
  if (isObject(value) && Object.hasOwn(value, "faces")) {
    const { faces, ...look } = value;
    const before = errors.length;
    if (faces !== "us") {
      errors.push({ path: pointer(path, "faces"), message: '"us"' });
    }
    if (!Object.hasOwn(look, "picture")) {
      errors.push({ path, message: "a picture, the one look that faces us" });
      return undefined;
    }
    const thing = readCellThing(look, path, errors);
    return thing === undefined || errors.length > before ? undefined : { ...thing, faces: "us" };
  }
  if (isObject(value) && Object.hasOwn(value, "letter")) {
    const before = errors.length;
    for (const name of Object.keys(value)) {
      if (name !== "letter") {
        errors.push({
          path: pointer(path, name),
          message: "no member of this name is allowed here",
        });
      }
    }
    const letter = string(
      value.letter,
      pointer(path, "letter"),
      errors,
      letterPattern,
      "one capital Latin letter, A to Z",
    );
    return letter === undefined || errors.length > before ? undefined : { letter };
  }
  const before = errors.length;
  const thing = readLook(value, path, errors, pictures);
  if (thing === undefined && errors.length === before) {
    errors.push({ path, message: "a thing: a bead, a shape, a card, a picture or a letter" });
  }
  return thing;
}

/**
 * How a figure that walks the sheet looks, a strip's or a step's, as a scene describes it, or
 * undefined with its errors added: a look of a thing in a cell that faces no way, since the figure
 * goes where an arrow or a step takes it and no goal reads a side of its own.
 */
export function readFigure(
  value: unknown,
  path: string,
  errors: SceneError[],
): CellThing | undefined {
  if (isObject(value) && Object.hasOwn(value, "faces")) {
    errors.push({
      path: pointer(path, "faces"),
      message: "no member of this name is allowed here",
    });
    const { faces: _, ...look } = value;
    return readCellThing(look, path, errors);
  }
  return readCellThing(value, path, errors);
}

/** The part of the kind's schema that is a figure's look, with what the figure is in words. */
export const figureSchema = (description: string): Schema => ({
  description,
  $ref: "#/$defs/thing",
  unevaluatedProperties: false,
});

/**
 * The things of a sheet and the cells that hold them, or undefined with their errors added: each
 * ID kebab-case and short, a thing of the scene in each cell that holds one, never a hole. `cellOf`
 * reads a cell of the sheet by its name, as the sheet does.
 */
export function readCellThings(
  things: unknown,
  holds: unknown,
  path: string,
  errors: SceneError[],
  cellOf: (value: unknown, path: string) => number | undefined,
  holes: ReadonlySet<number>,
): CellThings | undefined {
  const before = errors.length;
  const read = new Map<string, CellThing>();
  // The IDs the scene names, those whose look or ID it refuses too, so that a cell that holds one
  // adds no second error to the thing's own.
  const named = new Set<string>();
  const blocking = new Set<string>();
  const thingsPath = pointer(path, "things");
  const members = things === undefined ? undefined : map(things, thingsPath, errors);
  if (members !== undefined) {
    const ids = Object.keys(members);
    for (const id of ids) named.add(id);
    if (ids.length === 0 || ids.length > maxThings) {
      errors.push({ path: thingsPath, message: `1 to ${maxThings} things` });
    }
    for (const id of ids) {
      const at = pointer(thingsPath, id);
      if (id.search(idPattern) === -1 || id.length > maxIdLength) {
        errors.push({
          path: at,
          message: `an ID in kebab-case, at most ${maxIdLength} characters`,
        });
        continue;
      }
      let look = members[id];
      if (isObject(look) && Object.hasOwn(look, "blocks")) {
        const { blocks, ...rest } = look;
        if (blocks !== true) {
          errors.push({ path: pointer(at, "blocks"), message: "true, or left out" });
        }
        blocking.add(id);
        look = rest;
      }
      const thing = readCellThing(look, at, errors);
      if (thing !== undefined) read.set(id, thing);
    }
  }
  const held = new Map<number, string>();
  if (holds !== undefined) {
    const holdsPath = pointer(path, "holds");
    for (const [name, id] of Object.entries(map(holds, holdsPath, errors) ?? {})) {
      const at = pointer(holdsPath, name);
      const cell = cellOf(name, at);
      if (typeof id !== "string" || !named.has(id)) {
        errors.push({ path: at, message: "the ID of a thing of the sheet's things" });
      } else if (cell !== undefined && holes.has(cell)) {
        errors.push({ path: at, message: "a thing on a hole" });
      } else if (cell !== undefined) {
        held.set(cell, id);
      }
    }
  }
  return errors.length > before ? undefined : { things: read, holds: held, blocking };
}

/**
 * The direction, as the sheet lies, of a side the statement tells of a thing: the same, but left
 * and right swapped where the thing faces us, whose own right is our left.
 */
export function asSeen(
  sheet: { readonly things?: ReadonlyMap<string, CellThing> },
  id: string,
  side: Direction,
): Direction {
  if (sheet.things?.get(id)?.faces !== "us") return side;
  return side === "left" ? "right" : side === "right" ? "left" : side;
}

/** The ID of the thing a cell holds, or undefined where it holds none. */
export const thingIn = (sheet: { readonly holds?: ReadonlyMap<number, string> }, cell: number) =>
  sheet.holds?.get(cell);

/**
 * The cells that hold a thing, in reading order, by the sheet's things; none where it has none.
 */
export function cellsOf(
  sheet: { readonly holds?: ReadonlyMap<number, string> },
  id: string,
): number[] {
  return [...(sheet.holds ?? new Map<number, string>())]
    .filter(([, held]) => held === id)
    .map(([cell]) => cell)
    .sort((a, b) => a - b);
}

/** The parts of the kind's schema that things in cells make: under $defs, and the sheet's members. */
export function cellThingsSchema(): {
  readonly defs: Readonly<Record<string, Schema>>;
  readonly members: Readonly<Record<string, Schema>>;
} {
  return {
    defs: {
      "thing-id": {
        description: `The ID of a thing the sheet's things name: kebab-case, at most ${maxIdLength} characters; its part on the widget is "thing-<id>".`,
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
      },
      thing: {
        description:
          "How a thing in a cell looks: a bead, a shape, a card with a number, a picture or a letter.",
        oneOf: [
          ...lookForms(pictures),
          lookForm(
            "A letter, one capital Latin letter, as the options of a task name cells.",
            {
              letter: {
                description: "The letter.",
                type: "string",
                pattern: letterPattern.source,
              },
            },
            ["letter"],
          ),
        ],
      },
    },
    members: {
      things: {
        description:
          "The things the sheet's cells hold, each by an ID of its own, with how it looks; two things alike are one thing for a goal only where they are one ID.",
        type: "object",
        propertyNames: { $ref: "#/$defs/thing-id" },
        additionalProperties: {
          description: "How the thing looks, whether a picture faces us, and whether it blocks.",
          $ref: "#/$defs/thing",
          properties: {
            faces: {
              description:
                "Faces us, as children on a stage do: a side a goal tells of the thing is its own, so its right is our left; a picture alone faces us; where left out, its sides are ours.",
              const: "us",
            },
            blocks: {
              description:
                "A stone, as a rock: no figure steps on it — a piece, the strip and a path stop before it, as at a hole; where left out, the thing stops nothing.",
              const: true,
            },
          },
          dependentRequired: { faces: ["picture"] },
          unevaluatedProperties: false,
        },
        minProperties: 1,
        maxProperties: maxThings,
      },
      holds: {
        description:
          "The thing each cell holds, by the cell's name, a thing of the sheet's things by its ID, never on a hole; a cell with none is left out. No move changes them.",
        type: "object",
        propertyNames: { $ref: "#/$defs/cell" },
        additionalProperties: {
          description: "The thing the cell holds, by its ID.",
          $ref: "#/$defs/thing-id",
        },
      },
    },
  };
}

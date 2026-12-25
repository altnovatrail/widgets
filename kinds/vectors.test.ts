// The scene vectors of every kind, in kinds/<kind>/vectors/: each by the schema of vectors, its
// scene, moves and states by the kind's own schema, and every state, verdict, refusal and proof by
// the kind's rules and solver, the proof's key by the form the kind's schema declares under
// $defs/key. A kind's folder that this table lacks, or that has no vector, fails.
import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json, Kind } from "../cores/kind.ts";
import { proofJson, prove } from "../cores/search.ts";
import { conventions } from "../scripts/schema-conventions.ts";
import { balance } from "./balance/index.ts";
import { bars } from "./bars/index.ts";
import { boxes } from "./boxes/index.ts";
import { cards } from "./cards/index.ts";
import { cells } from "./cells/index.ts";
import { cipher } from "./cipher/index.ts";
import { cycle } from "./cycle/index.ts";
import { dots } from "./dots/index.ts";
import { expr } from "./expr/index.ts";
import { games } from "./games/index.ts";
import { line } from "./line/index.ts";
import { logic } from "./logic/index.ts";
import { moves } from "./moves/index.ts";
import { solids } from "./solids/index.ts";
import { sums } from "./sums/index.ts";
import { tree } from "./tree/index.ts";

// biome-ignore lint/suspicious/noExplicitAny: a table of kinds of every scene, state and move.
const kinds: Readonly<Record<string, Kind<any, Json, Json>>> = {
  balance,
  bars,
  boxes,
  cards,
  cells,
  cipher,
  cycle,
  dots,
  expr,
  games,
  line,
  logic,
  moves,
  solids,
  sums,
  tree,
};

interface Step {
  readonly move: Json;
  readonly state?: Json;
  readonly goal?: boolean;
  readonly refused?: string;
}

interface Vector {
  readonly description: string;
  readonly scene: unknown;
  readonly seed: string;
  readonly start?: { readonly state: Json; readonly goal: boolean };
  readonly sequences: readonly (readonly Step[])[];
  readonly proof: Json;
}

/** A value as a module's package writes it: the members of each object by the order of their names. */
function packaged(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(packaged);
  if (typeof value !== "object" || value === null) return value;
  const members = Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1));
  return Object.fromEntries(members.map(([name, member]) => [name, packaged(member)]));
}

const json = (path: URL): unknown => JSON.parse(readFileSync(path, "utf8"));
const vectorSchema = json(new URL("../cores/vector.schema.json", import.meta.url)) as {
  readonly [keyword: string]: Json;
};

const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
const vectorValid = ajv.compile(vectorSchema);

const folders = readdirSync(new URL(".", import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

test("the schema of vectors keeps the conventions of the format's schemas", () => {
  expect(conventions(vectorSchema)).toEqual([]);
});

test("every kind's folder is a kind of the table", () => {
  expect(folders).toEqual(Object.keys(kinds).sort());
});

describe.each(folders)("the vectors of %s", (name) => {
  const kind = kinds[name] as Kind<unknown, Json, Json>;
  const dir = new URL(`./${name}/vectors/`, import.meta.url);
  const files = readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .sort();

  const kindSchema = json(new URL(`./${name}/${name}.schema.json`, import.meta.url)) as {
    readonly $id: string;
  };
  ajv.addSchema(kindSchema);
  const sceneValid = ajv.compile({ $ref: kindSchema.$id });
  const moveValid = ajv.compile({
    $ref: `${kindSchema.$id}#/$defs/move`,
    unevaluatedProperties: false,
  });
  const stateValid = ajv.compile({
    $ref: `${kindSchema.$id}#/$defs/state`,
    unevaluatedProperties: false,
  });
  // The form of a scene's key, which a module's build compares with the proof's as they are.
  const keyValid = ajv.compile({ $ref: `${kindSchema.$id}#/$defs/key` });

  test("are there", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  test.each(files)("%s", (file) => {
    const vector = json(new URL(file, dir)) as Vector;
    expect(vectorValid(vector), JSON.stringify(vectorValid.errors)).toBe(true);
    // The schema's pattern takes up to 20 digits; a u64 stops at 2 ** 64 - 1.
    expect(BigInt(vector.seed)).toBeLessThan(2n ** 64n);
    expect(proofJson(prove(kind, vector.scene, vector.seed))).toEqual(vector.proof);
    if (typeof vector.proof === "object" && vector.proof !== null && "key" in vector.proof) {
      expect(keyValid(vector.proof.key), JSON.stringify(keyValid.errors)).toBe(true);
    }

    const read = kind.read(vector.scene);
    // A package orders the things of a scene by name, and no order of them may cost a kind the scene.
    expect(kind.read(packaged(vector.scene)).ok).toBe(read.ok);
    if (!read.ok) {
      expect(vector.start).toBeUndefined();
      expect(vector.sequences).toEqual([]);
      return;
    }
    expect(sceneValid(vector.scene)).toBe(true);
    const scene = read.scene;
    const start = kind.start(scene);
    expect(vector.start).toEqual({ state: start, goal: kind.meets(scene, start) });
    expect(stateValid(start)).toBe(true);

    for (const sequence of vector.sequences) {
      let state = start;
      let version = 0;
      for (const step of sequence) {
        const played = kind.play(scene, state, step.move, { version, seed: vector.seed });
        if (step.refused !== undefined) {
          expect(played).toEqual({ ok: false, reason: step.refused });
          continue;
        }
        expect(moveValid(step.move)).toBe(true);
        expect(played).toEqual({ ok: true, state: step.state });
        state = step.state as Json;
        version++;
        expect(stateValid(state)).toBe(true);
        expect(kind.meets(scene, state)).toBe(step.goal);
      }
    }
  });
});

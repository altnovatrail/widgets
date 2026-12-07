// The handles of dots through the shell, in Node with a panel that lays nothing: the file keeps
// the schema of handles and leads with the shell's own; check takes every band of every scene
// vector, and nothing past the kind's schema of a band; and it plays every vector's checks as the
// rules do, each sequence up to its first move of another operation, which has no handle yet.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import file from "../../kinds/dots/dots.handles.json" with { type: "json" };
import schema from "../../kinds/dots/dots.schema.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import { Handles } from "../../shell/handles.ts";
import type { HandleSpec } from "../../shell/widget.ts";
import { fileOfHandles, playEveryVector, Stand, vectorsWithStart } from "../handles.fixture.ts";
import { dotsHandles, spec } from "./handles.ts";
import { layout, panelParts } from "./layout.ts";
import { bandVectors } from "./vectors.fixture.ts";
import { dotsWidget } from "./widget.ts";

const stand = () =>
  new Stand<Scene, State, Move, never>((view) => panelParts(layout(view.scene, 640), "en"));
const widget = () => dotsWidget(stand);

fileOfHandles("dots", file, new Handles(widget()).list(), dotsHandles, { spec });

describe("the handle check", () => {
  const handles = new Handles(widget());

  test("names a band as the kind's schema does", () => {
    const specs = file.handles as readonly unknown[] as readonly HandleSpec[];
    const properties = specs.find((h) => h.name === "check")?.inputSchema.properties as {
      bands: { items: Record<string, unknown> };
    };
    const { bands } = properties;
    expect(bands.items).toMatchObject({
      pattern: schema.$defs.band.pattern,
      maxLength: schema.$defs.band.maxLength,
    });
  });

  test("takes every band of every scene vector, and nothing past the schema", () => {
    for (const { file: name, scene } of bandVectors) {
      for (const band of scene.bands) {
        expect(handles.fits("check", { bands: [band.id] }), name).toBe(true);
      }
    }
    for (const args of [
      { bands: [] },
      { bands: ["a", "a"] },
      { bands: ["A"] },
      { bands: [1] },
      {},
    ]) {
      expect(handles.fits("check", args as Json), JSON.stringify(args)).toBe(false);
    }
  });

  test("plays every vector's checks as the rules do", async () => {
    const checking = vectorsWithStart<Scene, State, Move>(
      new URL("../../kinds/dots/vectors/", import.meta.url),
    ).map(({ name, vector }) => ({
      name,
      vector: {
        ...vector,
        sequences: vector.sequences.map((sequence) => {
          const end = sequence.findIndex((step) => !("check" in (step.move as object)));
          return end === -1 ? sequence : sequence.slice(0, end);
        }),
      },
    }));
    // A move of check and another operation at once is no move a handle's arguments carry.
    const handleOf = (move: Move): { name: string; args: Json } =>
      "check" in move && Object.keys(move).length === 1
        ? { name: "check", args: { bands: move.check as unknown as Json } }
        : { name: "", args: {} };
    expect(await playEveryVector(checking, widget, handleOf)).toBeGreaterThanOrEqual(8);
  });
});

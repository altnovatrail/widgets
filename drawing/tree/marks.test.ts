import { describe, expect, test } from "vitest";
import { orderOf, type State } from "../../kinds/tree/kind.ts";
import { layout } from "./layout.ts";
import { outlined, panelMarks } from "./marks.ts";
import { partsOf } from "./shown.ts";
import { named, PANEL } from "./vectors.fixture.ts";

const key = named("tree-lesson-key");
const grown = { grown: ["bus", "car", "root", "ship"] };
const l = layout(key, PANEL);
const nodes = new Set(l.nodes.keys());
const boxesOf = () => new Map(partsOf(l, key, grown, "en").map((p) => [p.id, p.box] as const));

describe("the marks of the panel", () => {
  test("lay the solver's answer first, under a lesson's parts, the highlights and the cursor", () => {
    expect(panelMarks(undefined, ["bus"], "car", [{ id: "option-6", kind: "answer" }])).toEqual([
      { id: "option-6", kind: "answer" },
      { id: "bus", kind: "highlight" },
      { id: "car", kind: "cursor" },
    ]);
    expect(panelMarks(undefined, [], undefined)).toEqual([]);
  });

  test("join the brief's run of the bus's two leaves into one outline round both cells", () => {
    const boxes = boxesOf();
    const kite = boxes.get("bus.kite");
    const drum = boxes.get("bus.drum");
    const run = outlined(
      [
        { id: "bus.drum", kind: "highlight" },
        { id: "bus.kite", kind: "highlight" },
      ],
      boxes,
      nodes,
    );
    expect(run.marks).toEqual([{ id: "bus.drum+bus.kite", kind: "highlight" }]);
    expect(run.boxes.get("bus.drum+bus.kite")).toEqual({
      ...kite,
      height: (drum?.y ?? 0) + (drum?.height ?? 0) - (kite?.y ?? 0),
    });
  });

  test("keep apart leaves that are no neighbours, other kinds, a part alone and one with no box", () => {
    const boxes = boxesOf();
    const marks = [
      { id: "bus.kite", kind: "highlight" },
      { id: "ship.kite", kind: "highlight" },
      { id: "bus.drum", kind: "cursor" },
      { id: "nowhere", kind: "highlight" },
      { id: "car.kite", kind: "lesson" },
      { id: "car.drum", kind: "lesson" },
    ];
    const run = outlined(marks, boxes, nodes);
    expect(run.marks).toEqual([
      { id: "bus.kite", kind: "highlight" },
      { id: "ship.kite", kind: "highlight" },
      { id: "bus.drum", kind: "cursor" },
      { id: "nowhere", kind: "highlight" },
      { id: "car.kite+car.drum", kind: "lesson" },
    ]);
    expect(run.boxes.get("bus.kite")).toEqual(boxes.get("bus.kite"));
  });

  test("join the brief's runs of Ada's three leaves and of the frog's four, and keep the rides apart", () => {
    const runOf = (file: string, state: State, ids: readonly string[]) => {
      const scene = named(file);
      const laid = layout(scene, PANEL, orderOf(scene, state));
      const boxes = new Map(partsOf(laid, scene, state, "en").map((p) => [p.id, p.box] as const));
      const marks = ids.map((id) => ({ id, kind: "highlight" }));
      return outlined(marks, boxes, new Set(laid.nodes.keys())).marks.map((m) => m.id);
    };
    const after: State = { grown: ["ada", "bo", "cy", "root"], order: "after" };
    expect(runOf("tree-lesson-fork", after, ["ada.bo", "ada.cy", "ada.di"])).toEqual([
      "ada.bo+ada.cy+ada.di",
    ]);
    const box: State = { grown: ["duck", "frog", "root"] };
    const frog = ["frog.kite", "frog.drum", "frog.balloon", "frog.bell"];
    expect(runOf("tree-lesson-box", box, frog)).toEqual([frog.join("+")]);
    // Step 1's rides stand rows apart, each with its leaves' room: three rings, none the group's.
    expect(runOf("tree-lesson-key", {}, ["bus", "ship", "car"])).toEqual(["bus", "ship", "car"]);
  });

  test("keep each part that is no node alone, though its box touch another's in a column", () => {
    const pill = { x: 0, y: 0, width: 44, height: 36 };
    const boxes = new Map([
      ["option-6", pill],
      ["option-7", { ...pill, y: 36 }],
    ]);
    const marks = [
      { id: "option-6", kind: "highlight" },
      { id: "option-7", kind: "highlight" },
    ];
    expect(outlined(marks, boxes, nodes).marks).toEqual(marks);
  });
});

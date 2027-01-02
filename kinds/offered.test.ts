// What each kind says a task's own buttons repeat, `offered` of its parts: on every scene vector the
// kind reads, parts of the scene that the kind can leave out, with every other part kept; and never
// an option that only the panel shows, a picture.
import { describe, expect, test } from "vitest";
import { namedIn, vectorsOf } from "../drawing/vectors.fixture.ts";
import { balance } from "./balance/index.ts";
import * as balanceParts from "./balance/parts.ts";
import { bars } from "./bars/index.ts";
import * as barsParts from "./bars/parts.ts";
import { boxes } from "./boxes/index.ts";
import * as boxesParts from "./boxes/parts.ts";
import { cards } from "./cards/index.ts";
import * as cardsParts from "./cards/parts.ts";
import { cipher } from "./cipher/index.ts";
import * as cipherParts from "./cipher/parts.ts";
import { dots } from "./dots/index.ts";
import * as dotsParts from "./dots/parts.ts";
import { expr } from "./expr/index.ts";
import * as exprParts from "./expr/parts.ts";
import { line } from "./line/index.ts";
import * as lineParts from "./line/parts.ts";
import { logic } from "./logic/index.ts";
import * as logicParts from "./logic/parts.ts";
import { solids } from "./solids/index.ts";
import * as solidsParts from "./solids/parts.ts";
import { sums } from "./sums/index.ts";
import * as sumsParts from "./sums/parts.ts";
import { tree } from "./tree/index.ts";
import * as treeParts from "./tree/parts.ts";

/** The parts of a kind's options: the row and its things, an option, a number, the ways, the two
 * answers of a tally of sums. */
const OPTION = /^((box|ways|option|number|way)(-|$)|(can|never)$)/;

const folder = (kind: string) => new URL(`./${kind}/vectors/`, import.meta.url);

function holds<Scene>(
  name: string,
  kind: { read(input: unknown): never | object; start(scene: Scene): unknown },
  given: {
    offered(scene: Scene): readonly string[];
    parts(scene: Scene, hidden?: readonly string[]): readonly { readonly id: string }[];
  },
): void {
  test(`${name}: what its tasks' buttons repeat is left out, and nothing else`, {
    timeout: 60_000,
  }, () => {
    let some = 0;
    for (const { file, scene } of vectorsOf<Scene, unknown>(folder(name), kind as never)) {
      const offered = given.offered(scene);
      const all = given.parts(scene).map((part) => part.id);
      const left = given.parts(scene, offered).map((part) => part.id);
      if (offered.length > 0) some += 1;
      for (const id of offered) {
        expect(all, `${file} ${id}`).toContain(id);
        expect(left, `${file} ${id}`).not.toContain(id);
      }
      const gone = all.filter((id) => !left.includes(id));
      // An option of cards bears an ID of the author's own.
      if (name !== "cards") for (const id of gone) expect(id, file).toMatch(OPTION);
      expect(left, file).toEqual(all.filter((id) => !gone.includes(id)));
    }
    expect(some).toBeGreaterThan(0);
  });
}

describe("offered", () => {
  holds("balance", balance, balanceParts);
  holds("bars", bars, barsParts);
  holds("boxes", boxes, boxesParts);
  holds("cards", cards, cardsParts);
  holds("cipher", cipher, cipherParts);
  holds("dots", dots, dotsParts);
  holds("expr", expr, exprParts);
  holds("line", line, lineParts);
  holds("logic", logic, logicParts);
  holds("solids", solids, solidsParts);
  holds("sums", sums, sumsParts);
  holds("tree", tree, treeParts);

  test("a way told by its things' pictures and a pool of cards stay", { timeout: 60_000 }, () => {
    const trees = vectorsOf(folder("tree"), tree);
    const ways = trees.filter(({ scene }) => scene.options?.some((o) => o.things !== undefined));
    expect(ways.length).toBeGreaterThan(0);
    for (const { file, scene } of ways) expect(treeParts.offered(scene), file).toEqual([]);

    const figures = vectorsOf(folder("sums"), sums);
    expect(sumsParts.offered(namedIn(figures, "number-puzzles-cross-cards"))).toEqual([]);
    expect(sumsParts.offered(namedIn(figures, "number-puzzles-cross-of-ten"))).toEqual(["box"]);
  });

  test("a strip of signs and a picture of a building stay, words and numbers go", {
    timeout: 60_000,
  }, () => {
    const ciphers = vectorsOf(folder("cipher"), cipher);
    const words = namedIn(ciphers, "cipher-riddle");
    expect(cipherParts.offered(words)).toEqual(["box"]);
    const strips = ciphers.filter(({ scene }) => scene.box?.some((thing) => "strip" in thing));
    expect(strips.length).toBeGreaterThan(0);
    for (const { file, scene } of strips) expect(cipherParts.offered(scene), file).toEqual([]);

    const buildings = vectorsOf(folder("solids"), solids);
    expect(solidsParts.offered(namedIn(buildings, "cubes-and-dice-kofi-three-towers"))).toEqual([
      "box",
    ]);
    expect(solidsParts.offered(namedIn(buildings, "views-low-middle-front"))).toEqual([]);
  });
});

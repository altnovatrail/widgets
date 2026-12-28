// The tests every kind's sample of the engines takes alike: it names vectors the kind takes, each
// once, with a start; it is played at the width of the test host's iframe; between them its vectors
// draw each thing any vector of the kind draws; and none of them draws only what the others do.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { PAGE_WIDTH } from "../template/host.ts";

type Read<V> = readonly { readonly file: string; readonly vector: V }[];

/**
 * The tests of a kind's sample, by what a vector of the kind draws and plays, each thing a few
 * words, as its `things` reads them.
 */
export function sampleOfEngines<V extends { readonly start?: unknown }>(
  folder: URL,
  sample: readonly string[],
  playedAt: number,
  things: (vector: V) => ReadonlySet<string>,
): void {
  const vectors: Read<V> = readdirSync(folder)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => ({
      file,
      vector: JSON.parse(readFileSync(new URL(file, folder), "utf8")) as V,
    }));

  // What each vector draws, read once: a kind has a hundred vectors and more, and a layout is not cheap.
  const read = new Map<string, ReadonlySet<string>>();
  const drawnBy = ({ file, vector }: Read<V>[number]): ReadonlySet<string> => {
    const found = read.get(file) ?? things(vector);
    read.set(file, found);
    return found;
  };

  // The things that some vector draws and no vector of the sample given does, in order.
  const missed = (of: readonly string[]): string[] => {
    const drawn = new Set(
      vectors.filter(({ file }) => of.includes(file)).flatMap((v) => [...drawnBy(v)]),
    );
    const all = new Set(vectors.flatMap((v) => [...drawnBy(v)]));
    return [...all].filter((thing) => !drawn.has(thing)).sort((a, b) => a.localeCompare(b));
  };

  describe("the sample of the engines", () => {
    test("names vectors the kind takes, each once", () => {
      expect(new Set(sample).size).toBe(sample.length);
      for (const file of sample) {
        expect(vectors.find((v) => v.file === file)?.vector.start, file).toBeDefined();
      }
    });

    test("is played at the width the test host lays the iframe", () => {
      expect(playedAt).toBe(PAGE_WIDTH);
    });

    test("draws each thing any vector draws", { timeout: 60_000 }, () => {
      expect(missed(sample)).toEqual([]);
    });

    // Alone, by a filter of names, it reads every vector itself, and on a busy host passes the default limit.
    test("holds no vector whose things the others draw", { timeout: 60_000 }, () => {
      for (const file of sample) {
        expect(missed(sample.filter((f) => f !== file)), file).not.toEqual([]);
      }
    });
  });
}

// The tests every kind's sample of the engines takes alike: it names vectors the kind takes, each
// once, with a start; it is played at the width of the test host's iframe; between them its vectors
// draw each thing any vector of the kind draws; and none of them draws only what the others do.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { PAGE_WIDTH } from "../template/host.ts";

type Read<V> = readonly { readonly file: string; readonly vector: V }[];

export function sampleOfEngines<V extends { readonly start?: unknown }>(
  folder: URL,
  sample: readonly string[],
  playedAt: number,
  missed: (vectors: Read<V>, sample: readonly string[]) => string[],
): void {
  const vectors: Read<V> = readdirSync(folder)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => ({
      file,
      vector: JSON.parse(readFileSync(new URL(file, folder), "utf8")) as V,
    }));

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

    test("draws each thing any vector draws", () => {
      expect(missed(vectors, sample)).toEqual([]);
    });

    test("holds no vector whose things the others draw", () => {
      for (const file of sample) {
        expect(
          missed(
            vectors,
            sample.filter((f) => f !== file),
          ),
          file,
        ).not.toEqual([]);
      }
    });
  });
}

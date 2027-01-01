// The widget's side of spec's conformance tests in the engines: each case played on each kind with a
// drawing, the test host as the host. Every case of spec's copy has its test here, by its name. The
// cases wait far more than they work and Vitest splits a run only by file, so the kinds are dealt
// among the files `widgets-<n>.engines.test.ts` beside this module: one file of them all would be
// three to four minutes long, and whichever check took it would end after its others.
import { readdirSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { type Bundle, bundle, kinds } from "../../scripts/bundle.ts";
import { protocolVersion } from "../../shell/messages.ts";
import {
  answersOf,
  type Case,
  cases,
  conformance,
  engines,
  launch,
  messages,
  quiet,
  spokenIn,
  type TestHost,
} from "../harness.ts";
import { firstScene, type Page, type Step } from "../host.ts";

const slow = { timeout: 60_000 };

// A widget case as a host speaks it to a bundle of the shell's version, the one its bundle's file
// names; one of a later minor version than the bundle's is not run, and is listed as skipped.
const spoken = cases("widget").map((given) => ({
  ...given,
  spoken: spokenIn(given.steps ?? [], protocolVersion),
}));
const widgetCases = spoken.filter(
  (given): given is typeof given & { spoken: Step[] } => given.spoken !== undefined,
);
const laterCases = spoken.filter((given) => given.spoken === undefined);

/**
 * The kinds of the file at `url`: each goes to the file of its place, round and round the files
 * beside this module, so a new kind is played with no change here, and no file is without its kinds
 * while there are more kinds than files.
 */
function kindsOf(url: string): string[] {
  const files = readdirSync(new URL(".", import.meta.url)).filter((file) =>
    /^widgets-[0-9]+\.engines\.test\.ts$/.test(file),
  );
  const place = files.indexOf(basename(fileURLToPath(url)));
  if (place < 0) throw new Error(`${url} is no file of the widget's cases`);
  return kinds().filter((_, i) => i % files.length === place);
}

/** The tests of the widget's cases on the kinds of the file at `url`, in each engine of `engines()`. */
export function playWidgetCases(url: string): void {
  const plays = kindsOf(url).flatMap((kind) =>
    engines().map((engine) => ({ kind, engine, scene: firstScene(kind) })),
  );

  describe.each(plays)("spec's widget cases on $kind in $engine", ({ kind, engine, scene }) => {
    let built: Bundle;
    let host: TestHost;

    beforeAll(async () => {
      built = await bundle(kind);
      host = await launch(engine, built);
    }, 60_000);

    afterAll(async () => {
      await host?.browser.close();
    });

    afterEach(async () => {
      expect(await conformance(host.tab, kind)).toEqual([]);
    });

    // Each case's musts are held by what any case shows: the answers listed and no other, nothing
    // over another port or the neighbour's, every message by the schemas and versions, after the
    // test, and no failure, of the widget or of what it sent.
    test.each(widgetCases)("$name: $title", slow, async (given: Case & { spoken: Step[] }) => {
      const steps = given.spoken;
      const answers = given.answers ?? [];
      if (steps.some((step) => step.from === "neighbour")) {
        await host.tab.evaluate(() => (globalThis as unknown as Page).host.neighbour());
      }
      await host.tab.evaluate(
        ({ steps, scene }) => (globalThis as unknown as Page).host.play(steps, scene),
        { steps, scene },
      );
      await host.tab.waitForFunction(
        (count) =>
          (globalThis as unknown as Page).host.messages.filter((m) => m.method === undefined)
            .length >= count,
        answers.length,
      );
      await quiet(host.tab);
      await host.tab.waitForTimeout(300);
      const sent = await messages(host.tab);
      expect(answersOf(sent)).toEqual(answers);
      expect(sent.filter((m) => m.method === "failed")).toEqual([]);
      const { strays, neighbourSaw, failure } = await host.tab.evaluate(() => {
        const { host } = globalThis as unknown as Page;
        return { strays: host.strays, neighbourSaw: host.neighbourSaw, failure: host.failure };
      });
      expect(strays).toEqual([]);
      expect(neighbourSaw).toEqual([]);
      expect(failure).toBeUndefined();
    });

    if (laterCases.length > 0) {
      test.skip.each(laterCases)(
        "$name, of a later minor version than the bundle's: $title",
        () => {},
      );
    }
  });
}

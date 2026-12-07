// The sample of scene vectors played in WebKit and Firefox, and with its motion in every engine:
// between them its vectors draw each thing that any vector of the kind draws, and each draws a
// thing that no other of the sample does, so a new member of the scene or a tap with no vector of
// the sample fails here, and so does a sample that grows past what it needs. Beside it, the moves
// the panel plays with no handle of the kind's own.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { Handles } from "../../shell/handles.ts";
import { sampleOfEngines } from "../sample.fixture.ts";
import { PLAYED_AT, SAMPLE, type Sampled, things, UNHANDLED } from "./sample.ts";
import { cycleWidget } from "./widget.ts";

const folder = new URL("../../kinds/cycle/vectors/", import.meta.url);
const vectorOf = (file: string): Sampled =>
  JSON.parse(readFileSync(new URL(`${file}.json`, folder), "utf8")) as Sampled;

sampleOfEngines<Sampled>(folder, SAMPLE, PLAYED_AT, things);

describe("what a vector draws", () => {
  test("reads the faces, a label, the clocks to choose and to turn, and the goal", () => {
    expect([...things({ ...vectorOf("cycle-lesson-key"), sequences: [] })]).toEqual([
      "face numbers",
      "a label",
      "a clock to choose",
      "a clock that turns",
      "goal later",
    ]);
    expect([...things({ ...vectorOf("cycle-swapped"), sequences: [] })]).toEqual(
      expect.arrayContaining(["face quarters", "hands swapped", 'a "?"', "goal which"]),
    );
  });

  test("names the taps played to a state, from the vector's start", () => {
    const key = vectorOf("cycle-lesson-key");
    const hop = (by: number) => ({ move: { hop: { clock: "A", by } }, state: {} });
    const played = [
      ...things({
        ...key,
        sequences: [
          [
            hop(1),
            hop(-1),
            hop(3),
            { move: { hop: { clock: "A", by: 13 } } },
            { move: { choose: "x" }, state: { chosen: "x" } },
            { move: { choose: "y" }, state: { chosen: "y" } },
            { move: { choose: "y" }, state: { chosen: null } },
          ],
        ],
      }),
    ];
    for (const tap of [
      "a hop on",
      "a hop back",
      "a hop of several hours",
      "choose",
      "choose in place of another",
      "a choice let go",
    ]) {
      expect(played, tap).toContain(tap);
    }
    // The start holds no choice: the first is no choice in another's place.
    const first = things({ ...key, sequences: [[{ move: { choose: "x" }, state: {} }]] });
    expect([...first]).toContain("choose");
    expect([...first]).not.toContain("choose in place of another");
  });

  test("is nothing for a vector the kind does not take, or with no start", () => {
    const key = vectorOf("cycle-lesson-key");
    expect(things({ scene: key.scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
  });
});

describe("a page and a strip", () => {
  test("reads the page or the strip, what its dates show, its buttons and the goal", () => {
    expect([...things({ ...vectorOf("calendar-fish-feed-one-row"), sequences: [] })]).toEqual([
      "a month's page",
      "a picture on a date",
      "a blot",
      "«+7» under the dates",
      "goal date-after",
    ]);
    expect([...things({ ...vectorOf("cycle-page-asked"), sequences: [] })]).toEqual([
      "a month's page",
      "a picture on a date",
      "a colour",
      "a date asked",
      "«±1» under the dates",
      "goal weekday",
    ]);
    expect([...things(vectorOf("calendar-hidden-names-twentieth"))]).toContain("a name hidden");
    expect([...things(vectorOf("cycle-strip-look"))]).toContain("a strip of dates");
  });

  test("names the peg's taps over the dates, a week down only where the scene has «+7»", () => {
    const fish = vectorOf("calendar-fish-feed-one-row");
    const hop = (by: number) => ({ move: { hop: { by } }, state: {} });
    const played = [...things({ ...fish, sequences: [[hop(1), hop(-1), hop(3), hop(7)]] })];
    for (const tap of [
      "a date's hop on",
      "a date's hop back",
      "a hop of several dates",
      "a week down the dates",
    ]) {
      expect(played, tap).toContain(tap);
    }
    // With no «+7», a week is seven taps of «+1».
    const reach = things({ ...vectorOf("cycle-page-reach"), sequences: [[hop(7)]] });
    expect([...reach]).not.toContain("a week down the dates");
    expect([...reach]).toContain("a hop of several dates");
  });
});

describe("a wheel", () => {
  test("reads the wheel, its sheet asked, its dates, its buttons, a day to choose and the goal", () => {
    expect([...things({ ...vectorOf("cycle-wheel-asked-before"), sequences: [] })]).toEqual([
      "a wheel",
      "a sheet asked",
      "dates on the wheel",
      "the buttons",
      "a day to choose",
      "goal before",
    ]);
    expect([...things({ ...vectorOf("cycle-wheel-key"), sequences: [] })]).toContain(
      "the buttons with «+7»",
    );
  });

  test("names the peg's taps and a day's, «+7» only where the scene has it", () => {
    const key = vectorOf("cycle-wheel-key");
    const hop = (by: number) => ({ move: { hop: { by } }, state: {} });
    const played = [
      ...things({
        ...key,
        sequences: [
          [
            hop(1),
            hop(-1),
            hop(3),
            hop(7),
            { move: { choose: "tue" }, state: { chosen: "tue" } },
            { move: { choose: "mon" }, state: { chosen: "mon" } },
            { move: { choose: "mon" }, state: { chosen: null } },
          ],
        ],
      }),
    ];
    for (const tap of [
      "a peg's hop on",
      "a peg's hop back",
      "a peg's hop of several days",
      "a week on",
      "a day chosen",
      "a day chosen in place of another",
      "a day let go",
    ]) {
      expect(played, tap).toContain(tap);
    }
    // With no «+7», a week is seven taps of «+1».
    const aunt = things(vectorOf("calendar-aunt-six-days-ago"));
    expect([...aunt]).not.toContain("a week on");
    expect([...aunt]).toContain("a peg's hop of several days");
  });
});

describe("what waits for its own task", () => {
  test("is nothing: the handles carry every move a tap plays, a dial's, a wheel's and a page's", () => {
    const handles = new Handles(cycleWidget(() => ({}) as never));
    expect(UNHANDLED).toEqual([]);
    expect(handles.fits("hop", { by: 1 })).toBe(true);
    expect(handles.fits("hop", { by: 7 })).toBe(true);
    expect(handles.fits("choose", { day: "sat" })).toBe(true);
    expect(handles.fits("hop", { clock: "A", by: 1 })).toBe(true);
    expect(handles.fits("choose", { clock: "y" })).toBe(true);
  });
});

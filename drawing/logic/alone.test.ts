// The pictures of logic that take the whole panel: every state their vectors' moves reach within the
// panel a lesson's stages leave on a phone and an iPad, each tap a finger's size and clear of the
// others, no text over another or over a part it is not in, and nothing moved by a state or a
// language; what a state and a supposition of a fork write; the move each tap plays and the parts a
// move acts on; what a step hides; what a showing of the solver lays; and the words of a refusal.
import { describe, expect, test } from "vitest";
import { logic } from "../../kinds/logic/index.ts";
import type { Move, Scene, State } from "../../kinds/logic/kind.ts";
import { parts as partsOf } from "../../kinds/logic/parts.ts";
import { type Alone, stepsAlone } from "../../kinds/logic/pictures.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { bounds } from "../line/shapes.ts";
import { aloneButtons, aloneLaid, aloneMoveParts, alonePanel, aloneRefuses } from "./alone.ts";
import { aloneRefused } from "./aloneText.ts";
import { layout } from "./layout.ts";
import { tapped } from "./showing.ts";
import type { Language } from "./text.ts";
import { answerShown, stepShown } from "./told.ts";
import { aloneVectors, named, overlap, sceneOf, within } from "./vectors.fixture.ts";

/** A phone's narrowest panel, a wider phone's, two of a shared screen, the test host's and the widest paper's. */
const WIDTHS = [288, 298, 481, 540, PAGE_WIDTH, 800] as const;
/** The most a panel takes under a step's words, on a phone and an iPad. */
const TALLEST = { phone: 310, ipad: 470 } as const;
const LANGUAGES: readonly Language[] = ["en", "ru"];

/** Where a text of a look stands about its place: from it, to it, or in its middle. */
const edgeOf = (look: string): number => {
  if (look.includes(" start")) return 0;
  return look.includes(" end") ? 1 : 0.5;
};
const aloneOf = (scene: Scene): Alone => {
  if (scene.alone === null) throw new Error("the scene has no picture of its own");
  return scene.alone;
};
const play = (scene: Scene, state: State, move: Move) =>
  logic.play(scene, state, move, { version: 0, seed: "0" });
const stateAt = (scene: Scene, ...moves: readonly object[]): State =>
  moves.reduce<State>((state, move) => {
    const played = play(scene, state, move as Move);
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    return played.state;
  }, logic.start(scene));

const drawn = (scene: Scene, state: State, lang: Language = "en") =>
  aloneLaid(aloneOf(scene), 288).picture.shown({ state, lang });
/** The texts a look names at a state. */
const written = (scene: Scene, state: State, look: string, lang: Language = "en") =>
  drawn(scene, state, lang).flatMap((one) =>
    one.el === "text" && one.look.split(" ")[0] === look ? [one.text] : [],
  );
/** How many figures of a look a state draws. */
const count = (scene: Scene, state: State, look: string): number =>
  drawn(scene, state).filter((one) => one.look === look).length;
const looks = (scene: Scene, state: State, lang: Language = "en") =>
  new Map(
    aloneLaid(aloneOf(scene), 288)
      .picture.parts({ state, lang })
      .map(({ id, look }) => [id, look]),
  );
const targetsAt = (scene: Scene, state: State, hidden: readonly string[] = []) =>
  new Map(
    aloneLaid(aloneOf(scene), 288, hidden)
      .picture.targets({ state, lang: "en" })
      .map(({ id, plays }) => [id, plays]),
  );

/** A tap on ties as far as it turns a mark. */
type Turn = { readonly ties: { readonly [what in "tie" | "group"]?: { readonly as: string } } };

const NAMES = ["Wilhelma", "Maximili", "Ada", "Konstant", "Eli"];
/** Tellers in a row or a ring, each speaking of the next, the longest names and words. */
const tied = (tellers: number, ring: boolean): Scene =>
  sceneOf({
    ties: {
      tellers: NAMES.slice(0, tellers).map((name, i) => ({ id: `t${i}`, name })),
      says: Array.from({ length: ring ? tellers : tellers - 1 }, (_, i) => ({
        by: `t${i}`,
        is: "knight",
        of: `t${(i + 1) % tellers}`,
      })),
      ...(ring ? { ring } : {}),
      play: ["tie", "group", "suppose"],
    },
    goal: { possible: true },
  });
const shapes = [
  ...[2, 3, 4, 5].map((n) => [`a row of ${n}`, tied(n, false)] as const),
  ...[3, 4, 5].map((n) => [`a ring of ${n}`, tied(n, true)] as const),
];
/** Each of a few says that the next lies, which cannot be: of a ring, or by the number told. */
const never = (tellers: number, more: object): Scene =>
  sceneOf({
    ties: {
      tellers: NAMES.slice(0, tellers).map((name, i) => ({ id: `t${i}`, name })),
      says: Array.from({ length: "ring" in more ? tellers : tellers - 1 }, (_, i) => ({
        by: `t${i}`,
        is: "liar",
        of: `t${(i + 1) % tellers}`,
      })),
      play: ["tie", "group"],
      ...more,
    },
    goal: { possible: true },
  });
const sums = sceneOf({
  heard: {
    cards: [1, 2, 3, 4, 5, 6, 7],
    sum: true,
    ways: true,
    suppose: true,
    says: [{ name: "Kim" }],
  },
});

describe("every scene with a picture of its own", () => {
  const scenes = [
    ...aloneVectors.map(({ file, scene, states }) => [file, scene, states] as const),
    ...shapes.map(
      ([name, scene]) =>
        [name, scene, [stateAt(scene, { ties: { suppose: { liars: ["t1"] } } })]] as const,
    ),
    ["a ring that cannot be", never(3, { ring: true }), []] as const,
    ["a number that cannot be", never(3, { liars: 3 }), []] as const,
    ["the sums of seven cards", sums, []] as const,
  ];

  test("keeps its parts, its figures and its words in the panel, clear of each other", {
    timeout: 120_000,
  }, () => {
    expect(aloneVectors.length).toBeGreaterThan(20);
    for (const [name, scene, states] of scenes) {
      const ids = partsOf(scene).map(({ id }) => id);
      for (const width of WIDTHS) {
        const l = aloneLaid(aloneOf(scene), width);
        const panel = { x: 0, y: 0, width, height: l.height };
        expect(l.height, `${name} at ${width}`).toBeLessThanOrEqual(TALLEST[l.device]);
        const stands = new Map<string, Box>();
        const solved = stepsAlone(aloneOf(scene)) as readonly State[];
        for (const state of [logic.start(scene), ...states, ...solved]) {
          const said = `${name} at ${width}: ${JSON.stringify(state)}`;
          for (const lang of LANGUAGES) {
            const laid = l.picture.parts({ state, lang });
            expect(
              laid.map(({ id }) => id),
              said,
            ).toEqual(ids);
            for (const part of laid) {
              expect(within(part.box, panel), `${said} ${part.id}`).toBe(true);
              expect(part.label).not.toBe("");
              expect(part.box, `${said} ${part.id}`).toEqual(stands.get(part.id) ?? part.box);
              stands.set(part.id, part.box);
            }
            const texts: [string, Box][] = [];
            for (const one of l.picture.shown({ state, lang })) {
              const { x0, y0, x1, y1 } = bounds(one);
              const box = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
              if (one.el !== "text") {
                expect(within(box, panel), `${said} ${one.look}`).toBe(true);
                continue;
              }
              // A face wider than its room is squeezed into it, and some stand at an edge of theirs.
              const wide = Math.min(box.width, one.room ?? box.width);
              const edge = edgeOf(one.look);
              const fitted = { ...box, x: one.x - wide * edge, width: wide };
              expect(within(fitted, panel), `${said} ${one.text}`).toBe(true);
              for (const [other, b] of texts) {
                expect(overlap(fitted, b), `${said}: ${one.text} over ${other}`).toBe(false);
              }
              texts.push([one.text, fitted]);
              if (one.look.split(" ")[0] !== "pic-word") continue;
              for (const part of laid) {
                expect(overlap(fitted, part.box), `${said}: ${one.text} over ${part.id}`).toBe(
                  false,
                );
              }
            }
          }
          const taps = l.picture.targets({ state, lang: "en" });
          for (const [i, { id, box }] of taps.entries()) {
            expect(Math.min(box.width, box.height), `${said} ${id}`).toBeGreaterThanOrEqual(24);
            expect(stands.get(id), `${said} ${id}`).toEqual(box);
            for (const other of taps.slice(i + 1)) {
              expect(overlap(box, other.box), `${said}: ${id} and ${other.id}`).toBe(false);
            }
          }
        }
      }
    }
  });

  test("plays by each tap a move the rules know, which acts on the part tapped", {
    timeout: 60_000,
  }, () => {
    let taken = 0;
    for (const { file, scene, states } of aloneVectors) {
      for (const state of [logic.start(scene), ...states]) {
        for (const [id, plays] of targetsAt(scene, state)) {
          expect(aloneMoveParts(plays), file).toEqual([id]);
          expect(tapped({ move: plays }), file).toEqual([id]);
          const played = play(scene, state, plays);
          if (played.ok) {
            taken += 1;
            continue;
          }
          // The one tap the rules refuse has words for it, and its panel a line.
          expect(aloneRefuses(scene), file).toBe(true);
          for (const lang of LANGUAGES) {
            expect(aloneRefused(played.reason, lang), played.reason).not.toBe("");
          }
        }
      }
    }
    expect(taken).toBeGreaterThan(300);
  });
});

describe("ties between tellers", () => {
  const key = named("true-and-false-6-key");
  const fork = named("true-and-false-6-fork");

  test("turn a sign and a colour at each tap, and back to none", () => {
    const turns = (id: string): readonly unknown[] => {
      let state = logic.start(key);
      return [0, 1, 2].map(() => {
        const plays = targetsAt(key, state).get(id) as unknown as Turn;
        const played = play(key, state, plays as unknown as Move);
        if (!played.ok) throw new Error(played.reason);
        state = played.state;
        return (plays.ties.tie ?? plays.ties.group)?.as;
      });
    };
    expect(turns("tie:ada")).toEqual(["different", "alike", "none"]);
    expect(turns("teller:ada")).toEqual(["first", "second", "none"]);
  });

  test("say on each part what it shows of the state, in both languages", () => {
    const state = stateAt(
      key,
      { ties: { tie: { by: "ada", as: "different" } } },
      { ties: { tie: { by: "ben", as: "alike" } } },
      { ties: { group: { who: "ada", as: "first" } } },
      { ties: { group: { who: "ben", as: "second" } } },
    );
    expect(looks(key, state).get("tie:ada")).toBe("different");
    expect(looks(key, state, "ru").get("tie:ben")).toBe("одинаковые");
    expect(looks(key, state).get("teller:ada")).toBe("the first group");
    expect(looks(key, state, "ru").get("teller:ben")).toBe("вторая группа");
    expect(looks(key, state).get("teller:cem")).toBe("");
    expect(count(key, state, "pic-group first")).toBe(1);
    expect(count(key, state, "pic-group second")).toBe(1);
  });

  test("write a fork's liars on the cards, and what breaks first under them", () => {
    const state = stateAt(fork, { ties: { suppose: { liars: ["ben", "dot"] } } });
    expect(written(fork, state, "pic-is")).toEqual(["knight", "liar", "knight", "liar", "knight"]);
    expect(written(fork, state, "pic-line")).toEqual([
      "Eli and Ada come out alike here,",
      "but the words make them different.",
    ]);
    expect(written(fork, state, "pic-line", "ru")).toEqual([
      "Eli и Ada вышли одинаковыми,",
      "а по словам они разные.",
    ]);
    expect(looks(fork, state).get("tie:eli")).toBe("does not hold");
    expect(looks(fork, state).get("teller:ben")).toBe("liar, supposed");
    expect(count(fork, state, "pic-arrow breaks")).toBe(1);
    const round = stateAt(fork, { ties: { suppose: { from: "ada" } } });
    expect(written(fork, round, "pic-is")).toEqual([]);
    expect(looks(fork, round).get("teller:ben")).toBe("the second group, supposed");
  });

  test("say of a supposition that it holds, or how many lie in place of how many", () => {
    const told = named("logic-ties-count-refused");
    const lines = (liars: readonly string[], lang: Language = "en") =>
      written(told, stateAt(told, { ties: { suppose: { liars } } }), "pic-line", lang);
    expect(lines(["ben"])).toEqual(["Every sentence holds."]);
    expect(lines(["ada", "cem"])).toEqual(["The words hold,", "but 2 lie here, not 1."]);
    expect(lines(["ada", "cem"], "ru")).toEqual(["Слова сходятся,", "но лжецов здесь 2, а не 1."]);
    // The colours sent round tell of no one number, and the solver's answer says why it is never.
    const unlike = never(3, { liars: 3 });
    const shown = answerShown(unlike);
    if (typeof shown === "string") throw new Error(shown);
    const why = (lang: Language) =>
      written(unlike, shown.picture?.state as State, "pic-line", lang);
    expect(shown.picture?.framed).toEqual(["never"]);
    expect(why("en")).toEqual(["The words hold,", "but 1 or 2 lie here, not 3."]);
    expect(why("ru")).toEqual(["Слова сходятся,", "но лжецов здесь 1 или 2, а не 3."]);
    const alike = sceneOf({
      ties: {
        tellers: [
          { id: "ada", name: "Ada" },
          { id: "ben", name: "Ben" },
        ],
        says: [{ by: "ada", is: "knight", of: "ben" }],
        liars: 2,
        play: ["suppose"],
      },
    });
    const at = (...liars: string[]) => stateAt(alike, { ties: { suppose: { liars } } });
    expect(written(alike, at("ada"), "pic-line")[0]).toBe("Ada and Ben come out different here,");
    expect(written(alike, at("ada"), "pic-line", "ru")[1]).toBe("а по словам они одинаковые.");
    // With no sign to set the arrows stand alone, and only a play takes a tap.
    expect(count(alike, at(), "pic-sign-ground empty")).toBe(0);
    expect(targetsAt(alike, at()).size).toBe(0);
  });

  test("hide the answers a step hides, and take no room for them", () => {
    const whole = aloneLaid(aloneOf(fork), 288);
    const without = aloneLaid(aloneOf(fork), 288, ["can", "never"]);
    expect(without.height).toBeLessThan(whole.height);
    // A task whose touches the host takes has no room for the lines either.
    const hosted = aloneLaid(aloneOf(fork), 288, [], true);
    expect(hosted.height).toBeLessThan(without.height);
    expect(hosted.picture.targets({ state: logic.start(fork), lang: "en" })).toEqual(
      without.picture.targets({ state: logic.start(fork), lang: "en" }),
    );
    expect(targetsAt(fork, logic.start(fork), ["can"]).has("can")).toBe(false);
    expect(targetsAt(fork, logic.start(fork), ["can"]).has("never")).toBe(true);
    const state = stateAt(fork, { ties: { say: "never" } });
    expect(looks(fork, state).get("never")).toBe("chosen");
  });
});

describe("the cases a sentence heard crosses out", () => {
  const key = named("who-knows-what-6-key");
  const fork = named("who-knows-what-6-fork");
  const cross = (at: string) => ({ heard: { cross: at } });
  const next = { heard: { next: true } };

  test("stand empty until their sentence is heard, and take no tap till then", () => {
    const start = logic.start(key);
    expect(written(key, start, "pic-heard")).toEqual(["Ida: “I do not know”", "Jon: …"]);
    expect(count(key, start, "pic-case later")).toBe(6);
    expect(looks(key, start).get("case:2:3")).toBe("not said yet");
    expect(looks(key, start).get("says:2")).toBe("not said yet");
    expect([...targetsAt(key, start).keys()].at(-1)).toBe("next");
    expect(targetsAt(key, start).has("case:2:3")).toBe(false);
    const heard = stateAt(key, cross("1:1"), next);
    expect(written(key, heard, "pic-heard", "ru")).toEqual(["Ida: «Не знаю»", "Jon: «Не знаю»"]);
    expect(targetsAt(key, heard).has("case:2:3")).toBe(true);
    expect(targetsAt(key, heard).has("next")).toBe(false);
    expect(looks(key, heard).get("case:1:1")).toBe("crossed out");
    expect(count(key, heard, "pic-button off")).toBe(1);
  });

  test("are heard from the first, with no button, where the host takes the touches", () => {
    const hosted = layout(key, 288, [], true);
    const view = { state: logic.start(key), lang: "en" } as const;
    const texts = (hosted.alone?.shown(view) ?? []).flatMap((one) =>
      one.el === "text" && one.look.startsWith("pic-heard") ? [one.text] : [],
    );
    expect(texts).toEqual(["Ida: “I do not know”", "Jon: “I do not know”"]);
    const parts = new Map(hosted.alone?.parts(view).map(({ id, look }) => [id, look]));
    expect(parts.get("case:2:3")).toBe("");
    expect(parts.has("next")).toBe(false);
    expect(hosted.height).toBe(layout(key, 288, ["next"]).height);
  });

  test("ring what a fork's supposition gets wrong, and say why the first is", () => {
    const at = (...left: string[]) => stateAt(fork, { heard: { suppose: { left } } });
    const lines = (state: State, lang: Language = "en") => written(fork, state, "pic-line", lang);
    expect(lines(at("1:5", "1:6", "1:7"))).toEqual(["Just the cases that fit are left."]);
    expect(lines(at("1:3", "1:5", "1:6", "1:7"), "ru")).toEqual([
      "3 — это 1 + 2:",
      "ответ был бы известен.",
    ]);
    expect(lines(at("1:6"))).toEqual([
      "5 is 1 + 4, 2 + 3:",
      "the answer is not known, so it stays.",
    ]);
    expect(looks(fork, at("1:6")).get("case:1:5")).toBe("crossed out, wrong");
    expect(count(fork, at("1:6"), "pic-case gone wrong")).toBe(2);
  });

  test("say it of cards and of caps, of one who knows, and of what was ruled out before", () => {
    const cards = named("logic-heard-cards-suppose");
    const lines = (scene: Scene, state: State) => written(scene, state, "pic-line");
    const first = stateAt(cards, { heard: { suppose: { left: ["1:1", "1:2", "1:3", "1:4"] } } });
    expect(lines(cards, first)).toEqual(["With card 1", "the answer would be known."]);
    const heard = [cross("1:1"), cross("1:5"), next];
    const second = (...left: string[]) =>
      stateAt(cards, ...heard, { heard: { suppose: { left } } });
    expect(lines(cards, second("2:3", "2:5"))).toEqual([
      "With card 3",
      "the answer would not be known.",
    ]);
    expect(lines(cards, second("2:1"))).toEqual([
      "With card 2",
      "the answer is known, so it stays.",
    ]);
    // The first row keeps the learner's crosses beside the second's supposed ones.
    expect(looks(cards, second("2:1")).get("case:1:5")).toBe("crossed out");
    const caps = named("logic-heard-caps-suppose");
    const blue = stateAt(caps, { heard: { suppose: { left: ["1:blue-blue"] } } });
    expect(lines(caps, blue)).toEqual(["Seeing blue, blue", "the answer would be known."]);
    // Of three cards the first who does not know has 2, so the second cannot.
    const two = sceneOf({
      heard: {
        cards: [1, 2, 3],
        suppose: true,
        says: [{ name: "Ida" }, { name: "Jon", knows: true }],
      },
    });
    const never = stateAt(two, cross("1:1"), next, {
      heard: { suppose: { left: ["2:1", "2:2", "2:3"] } },
    });
    expect(lines(two, never)).toEqual(["With card 2", "this cannot be after what was said."]);
  });

  test("keep the button out of a step that hides it", () => {
    expect(targetsAt(key, logic.start(key), ["next"]).has("next")).toBe(false);
    expect(aloneLaid(aloneOf(key), 288, ["next"]).height).toBeLessThan(
      aloneLaid(aloneOf(key), 288).height,
    );
    expect(aloneButtons(key)).toEqual(["next"]);
    expect(aloneButtons(named("logic-lesson-key"))).toEqual([]);
    expect(aloneRefuses(fork)).toBe(false);
  });
});

describe("the panel of a picture", () => {
  test("is named in words, and has none of another scene's parts", () => {
    const panel = (file: string, lang: Language) => alonePanel(aloneOf(named(file)), lang);
    expect(panel("true-and-false-6-key", "en")).toBe("Tellers in a ring");
    expect(panel("true-and-false-6-riddle", "ru")).toBe("Жители в ряд");
    expect(panel("who-knows-what-6-key", "en")).toBe("What is left after each sentence");
    const l = layout(named("true-and-false-6-key"), 288);
    expect([l.table, l.tellers, l.box, l.slots]).toEqual([null, null, null, []]);
  });

  test("marks no part for a supposition, or for a move of another scene", () => {
    for (const move of [
      { ties: { suppose: { from: "ada" } } },
      { heard: { suppose: { left: ["1:1"] } } },
      { choose: "ada" },
    ]) {
      expect(aloneMoveParts(move as Move)).toEqual([]);
    }
  });
});

describe("the solver's showings of a picture", () => {
  const key = named("who-knows-what-6-key");

  test("lay its answer, the parts that answer framed, and each step before it", () => {
    const shown = answerShown(key);
    if (typeof shown === "string") throw new Error(shown);
    expect(shown.picture?.framed).toEqual(["case:2:3", "case:2:4"]);
    expect(logic.meets(key, shown.picture?.state as State)).toBe(true);
    const step = stepShown(key, 1);
    expect(step).toMatchObject({
      picture: { state: { heard: { at: 1, crossed: ["1:1", "1:6"] } }, framed: [] },
    });
    expect(stepShown(key, 3)).toBe("no-step");
    const green = aloneLaid(aloneOf(key), 288).picture.shown({
      state: shown.picture?.state as State,
      lang: "en",
      shown: true,
    });
    expect(green.filter(({ look }) => look === "pic-cross shown")).toHaveLength(6);
  });

  test("frame nothing where a number answers, and are refused with no goal", () => {
    const many = answerShown(named("true-and-false-6-key-many"));
    expect(many).toMatchObject({ picture: { framed: [] } });
    const none = named("logic-ties-look");
    expect(answerShown(none)).toBe("no-goal");
    expect(stepShown(none, 1)).toBe("no-goal");
  });
});

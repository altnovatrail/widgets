// How a member of logic is drawn: a thing by a line's figures, a card of a creature by the picture
// of cards with the words of what it does not show, a name's picture, a card of a number, the tick
// of a pair and the cross of a pair lost within their cell; the words of the panel in both
// languages; and the look — its tokens in both themes, those the shared looks it imports read of
// it, and a rule for every class the panel names on every scene vector and state, and under every
// showing of the solver.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { isWorded, type Thing, type Worded } from "../../kinds/logic/scene.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { bounds } from "../line/shapes.ts";
import { thingFigures } from "../line/thing.ts";
import { layout } from "./layout.ts";
import { cardPictured, cross, namePictured, TABLE_MARKS, thingPictured, tick } from "./picture.ts";
import { heldOf, stateLaid, stateMarks } from "./showing.ts";
import {
  creatureWords,
  itemWords,
  language,
  memberWords,
  placeLabel,
  said,
  strandedSaid,
  thingWords,
} from "./text.ts";
import { answerShown, stepShown, toldLaid } from "./told.ts";
import { jsonOf, named, PANEL, sceneOf, vectors } from "./vectors.fixture.ts";

type Drawable = Exclude<Thing, Worded>;

const thingOf = (file: string, id: string): Drawable => {
  const thing = named(file).what.find((m) => m.id === id);
  if (thing === undefined || isWorded(thing)) throw new Error(`no thing ${id}`);
  return thing;
};

describe("a thing", () => {
  test("is drawn by a line's figures of its look, with no words", () => {
    const drum = thingPictured({ signs: null }, { id: "drum", picture: "drum" });
    expect(drum).toEqual({
      look: "thing",
      figures: thingFigures({ picture: "drum" }),
      words: [],
    });
    expect(drum.figures.length).toBeGreaterThan(0);
  });

  test("carries its colour's mark, but for blue, whose cross would read as a table's", () => {
    const blue = thingPictured({ signs: null }, { id: "blue", bead: "blue" });
    expect(blue.figures).toEqual(thingFigures({ bead: "blue" }, TABLE_MARKS));
    expect(blue.figures).not.toEqual(thingFigures({ bead: "blue" }));
    const { blue: mark, ...others } = TABLE_MARKS;
    expect(Object.values(others)).not.toContain(mark);
    expect(Object.values(TABLE_MARKS)).not.toContain("cross");
    const red = { id: "red", shape: "square", color: "red" } as const;
    expect(thingPictured({ signs: null }, red).figures).toEqual(thingFigures(red));
  });

  test("of a row is its place's picture", () => {
    const scene = named("logic-lesson-fork");
    const house = thingPictured(scene, scene.what[0] as Drawable);
    expect(house).toEqual({
      look: "thing",
      figures: thingFigures({ picture: "house" }),
      words: [],
    });
  });
});

describe("a card of a creature", () => {
  const scene = named("who-has-what-creature-names");

  test("is drawn by the picture of cards, in a group of its colour, each shape a figure", () => {
    const zog = thingPictured(scene, thingOf("who-has-what-creature-names", "zog"));
    expect(zog.look).toBe("creature green");
    expect(zog.words).toEqual([]);
    expect(new Set(zog.figures.map((f) => f.el))).toEqual(new Set(["ellipse", "rect", "path"]));
    expect(zog.figures.map((f) => f.look)).toEqual(
      expect.arrayContaining(["ground", "leg", "horn", "body", "eye", "pupil", "mouth"]),
    );
    for (const figure of zog.figures) {
      const b = bounds(figure);
      expect(b.x0).toBeGreaterThanOrEqual(0);
      expect(b.x1).toBeLessThanOrEqual(100);
    }
  });

  test("draws its cards apart: one that differs in a sign differs in its figures", () => {
    const [zog, pim] = ["zog", "pim"].map((id) =>
      thingPictured(scene, thingOf("who-has-what-creature-names", id)),
    );
    expect(zog?.figures).not.toEqual(pim?.figures);
  });

  test("gives the labels of the values the picture does not show, and is plain with no colour", () => {
    const card = {
      id: "nib",
      name: "Nib",
      signs: new Map([["voice", "loud"]]),
    } as unknown as Drawable;
    const signs = [
      { id: "voice", label: "voice", values: [{ id: "loud", label: "a loud voice" }] },
    ] as never;
    const nib = thingPictured({ signs }, card);
    expect(nib.look).toBe("creature plain");
    expect(nib.words).toEqual(["a loud voice"]);
    // A scene that reads no signs draws the creature bare.
    expect(thingPictured({ signs: null }, card).words).toEqual([]);
  });
});

describe("a name, a card and a tick", () => {
  test("a name is its picture where the scene gives it one", () => {
    expect(namePictured({ id: "kit", name: "Kit" })).toBeUndefined();
    expect(namePictured({ id: "kit", name: "Kit", picture: "boy" })).toEqual({
      look: "thing",
      figures: thingPictured({ signs: null }, { id: "kit", picture: "boy" }).figures,
    });
  });

  test("a card of a number is a card as a line draws it, its dots left out", () => {
    expect(cardPictured("3")).toEqual({
      look: "thing",
      figures: thingFigures({ card: 3, dots: false }),
    });
    expect(cardPictured("3").figures[0]).toMatchObject({ look: "card" });
  });

  test("a tick is two strokes about the middle of its box, half its shorter side wide", () => {
    const drawn = tick("tick given", { x: 100, y: 40, width: 72, height: 40 });
    expect(drawn).toEqual({
      el: "path",
      look: "tick given",
      d: "M126.4 60.8 L133.2 67.2 L146 52.8",
    });
    const b = bounds(drawn);
    expect(b.x1 - b.x0).toBeCloseTo(0.49 * 40, 1);
    expect((b.x0 + b.x1) / 2).toBeCloseTo(136, 0);
    expect((b.y0 + b.y1) / 2).toBeCloseTo(60, 0);
  });

  test("a cross is two strokes through the middle of its box, two fifths of its shorter side wide", () => {
    const drawn = cross("cross shown", { x: 100, y: 40, width: 72, height: 40 });
    expect(drawn).toEqual({
      el: "path",
      look: "cross shown",
      d: "M128 52 L144 68 M128 68 L144 52",
    });
  });
});

describe("the words", () => {
  test("come in English and in Russian, English for any other language", () => {
    expect(said("en").panel).toBe("Who has what.");
    expect(said("ru").panel).toBe("У кого что.");
    expect(said(language("ru-RU")).options).toBe("Варианты");
    expect(said(language("de")).options).toBe("Options");
    expect(Object.keys(said("ru"))).toEqual(Object.keys(said("en")));
    for (const word of Object.values(said("ru")))
      expect(typeof word === "string" ? word : word("Teo")).toMatch(/[а-яё]/i);
  });

  test("say a thing by what it is: a place by its number, a card by its name, a picture by its word", () => {
    const fork = named("logic-lesson-fork");
    expect(thingWords(fork, fork.what[2] as Thing, "en")).toBe("Place 3");
    expect(placeLabel("3", "ru")).toBe("Место 3");
    const creatures = named("who-has-what-creature-names");
    expect(thingWords(creatures, creatures.what[0] as Thing, "ru")).toBe(
      (creatures.what[0] as { name: string }).name,
    );
    const key = named("logic-lesson-key");
    expect(thingWords(key, key.what[0] as Thing, "en")).toBe("drum");
    expect(thingWords(key, key.what[0] as Thing, "ru")).toBe("барабан");
    // A thing the scene names is said by its name.
    const namedThing = sceneOf({
      ...jsonOf("logic-lesson-key"),
      what: [
        { id: "drum", picture: "drum", name: "Big drum" },
        { id: "kite", picture: "kite" },
        { id: "robot", picture: "robot" },
      ],
    });
    expect(thingWords(namedThing, namedThing.what[0] as Thing, "ru")).toBe("Big drum");
  });

  test("say a creature at the head of its column by its name and its values, in the scene's order", () => {
    const scene = named("who-has-what-creature-sela");
    expect(creatureWords(scene, thingOf("who-has-what-creature-sela", "mip"))).toBe(
      "Mip: purple, stripes, three eyes, no horns, no hat, two legs, a tail",
    );
    expect(creatureWords({ signs: null }, thingOf("who-has-what-creature-sela", "mip"))).toBe(
      "Mip",
    );
    expect(creatureWords(scene, { id: "drum", picture: "drum" })).toBeUndefined();
  });

  test("say a member by its ID, and an item of the box as the box holds it", () => {
    const key = named("logic-lesson-key");
    expect(memberWords(key, "remy", "en")).toBe("Remy");
    expect(memberWords(key, "kite", "en")).toBe("kite");
    expect(memberWords(key, "nobody", "en")).toBe("nobody");
    const cases = named("logic-cases");
    expect(itemWords(cases, "untold", "ru")).toBe("It cannot be told");
    expect(itemWords(cases, "none", "en")).toBe("Nothing");
    expect(itemWords(cases, "cup", "en")).toBe("cup");
    // Beside a row a card of a number is its figure, no place.
    const ravi = named("who-has-what-castles-ravi");
    expect(itemWords(ravi, "2", "en")).toBe("2");
    expect(memberWords(ravi, "2", "en")).toBe("Place 2");
  });

  test("give the bar's line the name as it stands, so no language bends it", () => {
    expect(strandedSaid({ row: { picture: "house", count: 4 } } as never, "Teo", "en")).toBe(
      "No place is left for Teo.",
    );
    expect(strandedSaid({ row: null }, "Teo", "en")).toBe("Nothing is left for Teo.");
    expect(strandedSaid({ row: null }, "Teo", "ru")).toBe("Teo: ничего не осталось.");
  });
});

describe("the look", () => {
  const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
  const things = readFileSync(new URL("../things.css", import.meta.url), "utf8");
  const creatures = readFileSync(new URL("../creatures.css", import.meta.url), "utf8");
  const tokens = (block: string) =>
    [...block.matchAll(/(--[a-z-]+):/g)]
      .map((m) => m[1] as string)
      .sort((a, b) => Number(a > b) - Number(a < b));
  const ruled = (look: string, selector: string) =>
    new RegExp(`${selector.replaceAll(".", "\\.")}(?![\\w-])`).test(look);

  test("gives each token in the dark theme too, and names none it does not give", () => {
    const light = css.slice(css.indexOf(":root {"), css.indexOf(":root[data-theme"));
    const dark = css.slice(css.indexOf(":root[data-theme"), css.indexOf("* {"));
    expect(tokens(light).length).toBeGreaterThan(0);
    expect(tokens(dark)).toEqual(tokens(light));
    const given = new Set([...tokens(light), ...tokens(things), ...tokens(creatures)]);
    // The shared looks read tokens of the kind's own, as a card's face its surface.
    for (const look of [css, things, creatures]) {
      for (const [, token] of look.matchAll(/var\((--[a-z-]+)\)/g)) expect(given).toContain(token);
    }
  });

  test("imports the look of a thing and of a creature, each on a line of its own", () => {
    expect(css).toContain('\n@import "../things.css";\n@import "../creatures.css";\n');
    expect(css).not.toMatch(/url\(/);
  });

  test("has a rule for every class the panel names, on every vector and state, at both sizes", () => {
    // How a member came to stand in its place, which the look paints alike but for a supposition.
    const HOWS = ["given", "filled", "derived"];
    const seen = new Set<string>();
    for (const { file, scene, states } of vectors) {
      for (const width of [PANEL, PAGE_WIDTH]) {
        const l = layout(scene, width);
        const laid = states.map((state) => {
          const held = heldOf(scene, state);
          for (const mark of stateMarks(scene, held, l)) {
            expect(ruled(css, `.mark.${mark.kind}`), `${file}: ${mark.kind}`).toBe(true);
          }
          return stateLaid(scene, held, l, "en");
        });
        // What the solver's showings lay over the start: the answer and the first steps.
        const start = heldOf(scene, states[0] as (typeof states)[number]);
        for (const showing of [answerShown(scene), stepShown(scene, 1), stepShown(scene, 5)]) {
          if (typeof showing === "string") continue;
          const told = toldLaid(scene, start, l, showing, "en");
          for (const mark of told.marks) {
            expect(ruled(css, `.mark.${mark.kind}`), `${file}: ${mark.kind}`).toBe(true);
          }
          laid.push(told);
        }
        const flat = [
          ...l.figures,
          ...l.written,
          ...laid.flatMap((s) => [...s.figures, ...s.written]),
        ];
        for (const { look } of flat) {
          for (const name of look.split(" ").filter((c) => !HOWS.includes(c))) {
            seen.add(name);
            expect(ruled(css, `.${name}`), `${file}: ${look}`).toBe(true);
          }
        }
        for (const stamp of [...l.stamps, ...laid.flatMap((s) => s.stamps)]) {
          const [group, colour] = stamp.look.split(" ") as [string, string | undefined];
          seen.add(group);
          if (group === "creature") {
            expect(ruled(creatures, `.creature.${colour}`), `${file}: ${stamp.look}`).toBe(true);
          } else {
            expect(group, file).toBe("thing");
            expect(ruled(things, ".thing"), file).toBe(true);
          }
          const shared = group === "creature" ? creatures : things;
          for (const figure of stamp.figures) {
            for (const name of figure.look.split(" ").filter(Boolean)) {
              expect(ruled(shared, `.${group} .${name}`), `${file}: ${figure.look}`).toBe(true);
            }
          }
        }
      }
    }
    for (const name of ["sheet", "heads", "grid", "frame", "slot", "place", "number", "name"]) {
      expect(seen, name).toContain(name);
    }
    for (const name of ["held", "words", "option", "tick", "supposed", "bar-said", "hair"]) {
      expect(ruled(css, `.${name}`), name).toBe(true);
    }
    expect(seen).toContain("thing");
    expect(seen).toContain("creature");
    for (const name of ["mark.break", "mark.chosen"]) {
      expect(ruled(css, `.${name}`), name).toBe(true);
    }
    for (const name of ["cross", "shown", "tried"]) expect(seen, name).toContain(name);
    for (const name of ["thing.shown", "creature.shown", "mark.answer", "mark.other"]) {
      expect(ruled(css, `.${name}`), name).toBe(true);
    }
    expect(ruled(css, ".logic .solver")).toBe(true);
  }, 60_000);

  test("fades a supposition and what follows from it, and dashes a slot a tap fills", () => {
    expect(css).toMatch(/\.supposed \{\s*opacity: 0\.45;/);
    // A picture one of two matches lays fades as far, past the look of a picture shown.
    expect(css).toMatch(
      /\.tried,\s*\.thing\.shown\.tried,\s*\.creature\.shown\.tried \{\s*opacity: 0\.45;/,
    );
    expect(css).toMatch(/\.slot\.place \{\s*stroke-dasharray:/);
  });

  test("leaves the document and its body transparent until init gives the theme", () => {
    expect(css).toMatch(
      /:root:not\(\[data-theme\]\),\s*:root:not\(\[data-theme\]\) body \{\s*background: transparent;/,
    );
  });
});

// The words of solids in English and Russian, English for a language they lack; and its look:
// every token in either theme, every figure the drawing lays painted.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { floorOf } from "../../kinds/solids/count.ts";
import { solids } from "../../kinds/solids/index.ts";
import { sides } from "../../kinds/solids/scene.ts";
import { layBox } from "./box.ts";
import { layBuilding } from "./building.ts";
import { layDice } from "./die.ts";
import { layEye, layView, rings } from "./grid.ts";
import { layout } from "./layout.ts";
import { layPlan } from "./plan.ts";
import { shown } from "./showing.ts";
import { SIZES } from "./sizes.ts";
import {
  arrowLabel,
  blockCubeLabel,
  boxLabel,
  cubeLabel,
  cubesWords,
  cutLabel,
  dieLabel,
  faceLabel,
  flatFaceLabel,
  foldedWords,
  language,
  layerLabel,
  paintedLabel,
  panelLabel,
  planLabel,
  planSquareLabel,
  rowOf,
  said,
  shapeLabel,
  squareName,
  supposedWords,
  tapSaid,
  topLabel,
  towerLabel,
} from "./text.ts";
import { SHEET, vectors } from "./vectors.fixture.ts";
import { layWall } from "./wall.ts";

describe("the panel's words", () => {
  test("say a tower by its row, its place and its cubes, as the module's alt does", () => {
    expect(towerLabel("back", 1, 1, "en")).toBe("Back row, place 1, 1 cube");
    expect(towerLabel("front", 3, 2, "en")).toBe("Front row, place 3, 2 cubes");
    expect(towerLabel("back", 2, 1, "ru")).toBe("Задний ряд, место 2, 1 кубик");
    expect(towerLabel("front", 1, 3, "ru")).toBe("Передний ряд, место 1, 3 кубика");
    expect(towerLabel("front", 1, 4, "ru")).toBe("Передний ряд, место 1, 4 кубика");
    expect(towerLabel("front", 1, 11, "ru")).toBe("Передний ряд, место 1, 11 кубиков");
    expect(towerLabel("front", 1, 21, "ru")).toBe("Передний ряд, место 1, 21 кубик");
    expect(towerLabel("front", 1, 0, "ru")).toBe("Передний ряд, место 1, 0 кубиков");
    expect(rowOf("back-2")).toBe("back");
    expect(rowOf("front-1")).toBe("front");
    expect(rowOf("middle-3")).toBe("middle");
    expect(towerLabel("middle", 3, 5, "en")).toBe("Middle row, place 3, 5 cubes");
    expect(towerLabel("middle", 3, 5, "ru")).toBe("Средний ряд, место 3, 5 кубиков");
  });

  test("say a cube by its tower and its level, the arrow by the scene's word or the interface's", () => {
    expect(cubeLabel("back", 2, 1, "en")).toBe("Back row, place 2, cube 1 from the table");
    expect(cubeLabel("back", 2, 1, "ru")).toBe("Задний ряд, место 2, кубик 1 от стола");
    expect(arrowLabel("Front", "ru")).toBe("Front");
    expect(arrowLabel(undefined, "en")).toBe("Arrow at the front");
    expect(arrowLabel(undefined, "ru")).toBe("Стрелка спереди");
    expect(boxLabel("ru")).toBe("Варианты");
    expect(
      topLabel(
        [
          [0, 0, 1],
          [0, 0, 0],
        ],
        "ru",
      ),
    ).toBe("Сверху: задний ряд место 3; передний ряд пусто");
  });

  test("say a cube put on, the plan's squares, a die, its faces and a flat face", () => {
    expect(cubeLabel("front", 4, 2, "en", true)).toBe(
      "Front row, place 4, cube 2 from the table, put on",
    );
    expect(cubeLabel("front", 4, 2, "ru", true)).toBe(
      "Передний ряд, место 4, кубик 2 от стола, поставлен",
    );
    expect(planLabel("ru")).toBe("План");
    expect(planSquareLabel("back", 2, 2, true, "en")).toBe("Back row, place 2: 2");
    expect(planSquareLabel("back", 2, null, true, "en")).toBe("Back row, place 2: none");
    expect(planSquareLabel("front", 1, null, false, "ru")).toBe(
      "Передний ряд, место 1: не под постройкой",
    );
    expect(dieLabel("A", "ru")).toBe("Кубик A");
    expect(faceLabel("front", 1, "en")).toBe("Front face, 1 dot");
    expect(faceLabel("top", 1, "ru")).toBe("Верхняя грань, 1 точка");
    expect(faceLabel("top", 5, "ru")).toBe("Верхняя грань, 5 точек");
    expect(flatFaceLabel("снизу", null, 4, "ru")).toBe("снизу: ?, предположение 4 точки");
  });

  test("say what a tap did, a supposition's dots and how many cubes", () => {
    expect(tapSaid({ said: "picked" }, "Back row, place 2: none", null, "en")).toBe(
      "Back row, place 2: none: tap a card among the options to write its number there.",
    );
    expect(tapSaid({ said: "height" }, "", null, "ru")).toBe(
      "Башен выше 4 кубиков нет: выбери меньше.",
    );
    expect(tapSaid({ said: "card" }, "", null, "ru")).toBe("Нажми на карточку от 1 до 4.");
    expect(tapSaid({ said: "height", most: 5 }, "", null, "en")).toBe(
      "No tower is over 5 cubes: pick a smaller card.",
    );
    expect(tapSaid({ said: "card", most: 5 }, "", null, "en")).toBe("Tap a card of 1 to 5.");
    expect(tapSaid({ said: "first" }, "", null, "en")).toBe(
      "A square of the plan first, then a card.",
    );
    expect(tapSaid({}, "", "full", "en")).toBe("That tower is as high as the wall already.");
    expect(tapSaid({}, "", "not-a-move", "ru")).toBe("Так нажать нельзя.");
    expect(tapSaid({}, "", null, "en")).toBe("");
    expect(supposedWords(1, "ru")).toBe("предположение 1 точка");
    expect(cubesWords(2, "ru")).toBe("2 кубика");
    expect(said("ru").panel).toBe("Постройка из кубиков.");
  });

  test("say a layer, a cube and a cut of a block", () => {
    expect(layerLabel(2, 8, "en")).toBe("Layer 2 from the table, 8 cubes");
    expect(layerLabel(1, 21, "ru")).toBe("Слой 1 от стола, 21 кубик");
    expect(blockCubeLabel(4, 1, 2, "en")).toBe("Cube: place 4, row from the back 1, layer 2");
    expect(blockCubeLabel(4, 1, 2, "ru")).toBe("Кубик: место 4, ряд сзади 1, слой 2");
    expect(cutLabel("the tunnel", "en")).toBe("The tunnel");
    expect(cutLabel(null, "ru")).toBe("Вырез");
    expect(panelLabel({ block: {}, net: null, track: null, tower: null }, "ru")).toBe(
      "Блок из кубиков.",
    );
    expect(panelLabel({ block: null, net: {}, track: null, tower: null }, "en")).toBe(
      "A shape to fold into a cube.",
    );
    expect(panelLabel({ block: null, net: null, track: null, tower: null }, "en")).toBe(
      "A building of cubes.",
    );
  });

  test("say a net's squares, the cube they make, a shape and a cube of the box", () => {
    expect(squareName({ picture: "star" }, 1, "en")).toBe("Star");
    expect(squareName({ picture: "star" }, 1, "ru")).toBe("Звезда");
    expect(squareName({ color: "red" }, 1, "ru")).toBe("Красный");
    expect(squareName(null, 3, "en")).toBe("Square 3");
    const faces = [
      { face: "bottom", names: ["Apple"] },
      { face: "back", names: ["Star", "Sun"] },
      { face: "top", names: [] },
    ] as const;
    expect(foldedWords(faces, "en")).toBe("bottom: Apple, back: Star and Sun");
    expect(foldedWords(faces, "ru")).toBe("низ: Apple, сзади: Star и Sun");
    const shape = {
      columns: 3,
      rows: 2,
      squares: [
        { column: 1, row: 0 },
        { column: 0, row: 1 },
        { column: 2, row: 1 },
      ],
    };
    expect(shapeLabel(shape, "en")).toBe(
      "Shape of 6 squares: row 1, place 2; row 2, places 1 and 3",
    );
    expect(shapeLabel(shape, "ru")).toBe(
      "Фигура из 6 квадратов: ряд 1, место 2; ряд 2, места 1 и 3",
    );
    const painted = { top: "orange", front: "red", right: "green" } as const;
    expect(paintedLabel(painted, "en")).toBe(
      "Cube: top face orange, front face red, right face green",
    );
    expect(paintedLabel(painted, "ru")).toBe(
      "Куб: верхняя грань оранжевая, передняя грань красная, правая грань зелёная",
    );
  });

  test("say why a square does not fold", () => {
    expect(tapSaid({}, "", "bottom", "en")).toBe("This square lies on the table.");
    expect(tapSaid({}, "", "not-joined", "en")).toBe(
      "Fold the square that joins it to the bottom first.",
    );
  });

  test("fall back to English for a language they lack", () => {
    expect(language("ru-RU")).toBe("ru");
    expect(language("de")).toBe("en");
  });
});

describe("the look", () => {
  const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
  const tokens = (block: string) =>
    [...block.matchAll(/(--[a-z-]+):/g)].map((m) => m[1] as string).sort();
  const light = css.slice(css.indexOf(":root {"), css.indexOf(":root[data-theme"));
  const dark = css.slice(css.indexOf(":root[data-theme"), css.indexOf(".floor"));

  test("gives each token in the dark theme too", () => {
    expect(tokens(dark)).toEqual(tokens(light));
    expect(tokens(light).length).toBeGreaterThan(10);
  });

  test("paints every figure the drawing lays, of every scene vector at either size", () => {
    const origin = { x: 0, y: 0 };
    const looks = new Set<string>();
    for (const { scene } of vectors)
      for (const [width, s] of [
        [SHEET, SIZES.phone],
        [640, SIZES.ipad],
      ] as const) {
        if (scene.rows !== null)
          for (const eye of sides) {
            const b = layBuilding(
              scene.rows,
              { cube: s.cube, eye, arrow: { sizes: s.arrow, word: "Front" } },
              { x: 0, y: 0 },
            );
            for (const f of b.figures) looks.add(f.look);
          }
        for (const v of scene.views)
          for (const f of layView(v, scene.rows, "Caption", ["1-1"], s, { x: 0, y: 0 }, "en")
            .figures)
            looks.add(f.look);
        for (const t of layBox(scene, width, 0, s, "en")?.things ?? [])
          for (const f of t.figures) looks.add(f.look);
        for (const f of layBox(scene, width, 0, s, "en")?.figures ?? []) looks.add(f.look);
        if (scene.plan && scene.rows !== null) {
          const filled = { [floorOf(scene.rows)[0] as string]: 1 };
          const chosen = floorOf(scene.rows)[0] as string;
          for (const f of layPlan(scene.rows, scene.ground, filled, chosen, s, origin, "en")
            .figures)
            looks.add(f.look);
        }
        if (scene.wall !== null && scene.rows !== null)
          for (const f of layWall(
            scene.rows,
            scene.wall,
            { "front-1": 1 },
            { cube: s.cube, arrow: null },
            origin,
          ).figures)
            looks.add(f.look);
        const supposed = scene.faces[0] === undefined ? null : { face: scene.faces[0].id, dots: 3 };
        const state = { painted: {}, chosen: null, eye: null, supposed };
        const dice = layDice(scene, state, s, width, 0, "en");
        for (const f of [
          ...dice.figures,
          ...[...dice.dice, ...dice.flats].flatMap((d) => d.figures),
        ])
          looks.add(f.look);
      }
    // A block with every cut taken, and with none; a net with every square folded, and with none.
    const things = new Set<string>();
    for (const { scene } of vectors)
      for (const width of [SHEET, 640]) {
        const l = layout(scene, width, "en");
        const taken = scene.block?.cuts.map((cut) => cut.id) ?? [];
        const folded = scene.net?.squares.flatMap((q) =>
          q.id === scene.net?.bottom ? [] : [q.id],
        );
        for (const state of [
          solids.start(scene),
          { ...solids.start(scene), taken, folded: folded ?? [] },
        ]) {
          if (scene.block === null && scene.net === null && !("net" in (scene.goal ?? {})))
            continue;
          for (const f of shown(scene, state, l, "en", null).figures) {
            if (f.el === "stamp") {
              for (const g of [f, ...f.figures]) things.add(g.look);
            } else looks.add(f.look);
          }
        }
      }
    expect(things.size).toBeGreaterThan(15);
    const shared = readFileSync(new URL("../things.css", import.meta.url), "utf8");
    for (const look of things)
      for (const name of look.split(" ")) {
        if (name !== "folded") expect(shared, name).toMatch(new RegExp(`\\.${name}\\b`));
      }
    const eye = layEye([1, 2], 2, SIZES.phone, { x: 0, y: 0 }, "en");
    for (const f of eye.figures) looks.add(f.look);
    const box = { x: 0, y: 0, width: 52, height: 52 };
    for (const f of rings([1, 2], [1, 3], 2, { eye: box, given: box }, SIZES.phone))
      looks.add(f.look);
    const classes = new Set([...looks].flatMap((look) => look.split(" ")));
    expect(classes.size).toBeGreaterThan(25);
    for (const name of classes) expect(css, name).toMatch(new RegExp(`\\.${name}\\b`));
    // Every vector laid at two sizes takes about 5 s beside another suite; the default is 5 s.
  }, 60_000);
});

// A child's task whose touches the host takes, `hosted`: over every scene vector of the kinds whose
// panel lays buttons that make a move, the layout has none of them, nor their room, and every other
// part it lays with the learner's moves.
import { describe, expect, test } from "vitest";
import { balance } from "../kinds/balance/index.ts";
import type { Scene as BalanceScene } from "../kinds/balance/kind.ts";
import { countsOf } from "../kinds/bars/counts.ts";
import type { Scene as BarsScene } from "../kinds/bars/kind.ts";
import { offered } from "../kinds/bars/parts.ts";
import { boxes } from "../kinds/boxes/index.ts";
import type { AnyScene as BoxesScene } from "../kinds/boxes/modes.ts";
import { dots } from "../kinds/dots/index.ts";
import type { Scene as DotsScene } from "../kinds/dots/kind.ts";
import { counted as games, games as onPlaces } from "../kinds/games/index.ts";
import { type AnyScene as AnyGame, isPlaces } from "../kinds/games/modes.ts";
import { placesStart } from "../kinds/games/placesKind.ts";
import type { Scene as GamesScene } from "../kinds/games/scene.ts";
import { moves } from "../kinds/moves/index.ts";
import type { Scene as MovesScene } from "../kinds/moves/scene.ts";
import { layout as balanceLayout } from "./balance/layout.ts";
import { panelLayout } from "./bars/rows.ts";
import { vectors as barsParts, rowVectors } from "./bars/vectors.fixture.ts";
import { laidFor } from "./boxes/modes.ts";
import { layout as dialLayout } from "./cycle/layout.ts";
import { pageLayout } from "./cycle/page.ts";
import { vectors as dials, pages, wheels } from "./cycle/vectors.fixture.ts";
import { wheelLayout } from "./cycle/wheel.ts";
import { layout as dotsLayout } from "./dots/layout.ts";
import { heldOf, stateLaid } from "./dots/showing.ts";
import { layout as gamesLayout } from "./games/layout.ts";
import { placesLayout } from "./games/placesLayout.ts";
import { placesItems } from "./games/placesShown.ts";
import { shownItems as gamesItems } from "./games/shown.ts";
import { layout as movesLayout } from "./moves/layout.ts";
import { shownItems } from "./moves/shown.ts";
import { PANEL, vectorsOf } from "./vectors.fixture.ts";

interface Laid {
  readonly height: number;
  readonly figures: readonly { readonly look?: string | undefined }[];
}

/** The looks the panels' style hides while the host takes every touch. */
const BUTTON = /(^| )(button|button-face|button-icon|button-undo|share|halve)( |$)/;

function holds<Scene>(
  name: string,
  vectors: readonly { readonly file: string; readonly scene: Scene }[],
  layout: (scene: Scene, width: number, hosted: boolean) => Laid,
): void {
  test(`${name}: no button on any scene, and a panel no higher`, { timeout: 60_000 }, () => {
    let some = 0;
    for (const { file, scene } of vectors) {
      for (const width of [PANEL, 390, 640]) {
        const [own, hosted] = [layout(scene, width, false), layout(scene, width, true)];
        const buttons = (l: Laid) => l.figures.filter(({ look = "" }) => BUTTON.test(look)).length;
        const at = `${file} at ${width}`;
        expect(buttons(hosted), at).toBe(0);
        // Every other figure stays: only the buttons go.
        expect(hosted.figures.length, at).toBe(own.figures.length - buttons(own));
        expect(hosted.height, at).toBeLessThanOrEqual(own.height);
        // Beside a taller neighbour the buttons end no lower than the line does.
        if (buttons(own) > 0 && hosted.height < own.height) some += 1;
      }
    }
    expect(some).toBeGreaterThan(0);
  });
}

const read = <Scene>(name: string, kind: never) =>
  vectorsOf<Scene, unknown>(new URL(`../kinds/${name}/vectors/`, import.meta.url), kind);

describe("a child's task whose touches the host takes", () => {
  holds("a dial", dials, (scene, width, hosted) => dialLayout(scene, width, [], hosted));
  holds("a wheel", wheels, wheelLayout);
  holds("a page or a strip", pages, pageLayout);
  // The options go with the buttons, as the shell names them hidden, some beside a button of deal.
  const barsAt = (scene: BarsScene, width: number, hosted: boolean) =>
    panelLayout(scene, width, countsOf(scene, {}), [], [], offered(scene), 0, hosted);
  holds("bars in parts", barsParts, barsAt);
  holds("bars in rows", rowVectors, barsAt);
  holds("boxes", read<BoxesScene>("boxes", boxes as never), (scene, width, hosted) =>
    laidFor(scene, width, [], hosted, "en"),
  );
  holds("balance", read<BalanceScene>("balance", balance as never), (scene, width, hosted) =>
    balanceLayout(scene, width, "en", [], undefined, true, hosted),
  );
  holds("dots", read<DotsScene>("dots", dots as never), (scene, width, hosted) => {
    const l = dotsLayout(scene, width, [], hosted);
    return { height: l.height, figures: stateLaid(l, heldOf(scene, dots.start(scene))).lengths };
  });
  holds("games", read<GamesScene>("games", games as never), (scene, width, hosted) => {
    const l = gamesLayout(scene, width, [], hosted);
    const over = { lang: "en", hidden: new Set<string>() } as const;
    const items = gamesItems({ scene, state: games.start(scene) }, l, over);
    return {
      height: l.height,
      figures: items.map((item) => ("roomed" in item ? item.roomed : item)),
    };
  });
  const places = read<AnyGame>("games", onPlaces as never).flatMap(({ file, scene }) =>
    isPlaces(scene) ? [{ file, scene }] : [],
  );
  holds("games on places", places, (scene, width, hosted) => {
    const l = placesLayout(scene, width, [], hosted);
    const over = { lang: "en", hidden: new Set<string>() } as const;
    const items = placesItems({ scene, state: placesStart(scene) }, l, over);
    return {
      height: l.height,
      figures: items.map((item) => ("roomed" in item ? item.roomed : item)),
    };
  });
  holds("moves", read<MovesScene>("moves", moves as never), (scene, width, hosted) => {
    const l = movesLayout(scene, width, hosted);
    const over = { lang: "en", hidden: new Set<string>() } as const;
    const items = shownItems({ scene, state: moves.start(scene) }, l, over);
    return {
      height: l.height,
      figures: items.map((item) => ("roomed" in item ? item.roomed : item)),
    };
  });
});

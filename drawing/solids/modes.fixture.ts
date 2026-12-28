// What the tests of the scenes a learner builds, wraps, sinks and lays in share: the panel of a
// scene vector as it stands after moves, at a phone's width or an iPad's, in a language.
import { solids } from "../../kinds/solids/index.ts";
import type { Move, State } from "../../kinds/solids/kind.ts";
import type { Showing } from "./answer.ts";
import { type Layout, layout } from "./layout.ts";
import { type Shown, shown } from "./showing.ts";
import type { Language } from "./text.ts";
import { named, read } from "./vectors.fixture.ts";

export interface After {
  readonly state: State;
  readonly l: Layout;
  readonly now: Shown;
  /** A part by its ID; an error where the panel has none. */
  readonly part: (id: string) => Shown["parts"][number];
  /** How many figures have a look, by a class of it. */
  readonly looks: (name: string) => number;
  /** The words the panel lays. */
  readonly words: readonly string[];
}

/** The panel of a scene, a vector's by its name, after moves, each of which the rules take. */
export function panelAfter(
  scene: string | object,
  moves: readonly Move[] = [],
  {
    width = 298,
    lang = "en" as Language,
    pressed = null as string | null,
    showing = undefined as Showing | undefined,
  } = {},
): After {
  const own = typeof scene === "string" ? named(scene) : read(scene);
  let state = solids.start(own);
  for (const move of moves) {
    const r = solids.play(own, state, move, { version: 0, seed: "0" });
    if (!r.ok) throw new Error(`${JSON.stringify(move)}: ${r.reason}`);
    state = r.state;
  }
  const l = layout(own, width, lang);
  const now = shown(own, state, l, lang, pressed, showing);
  return {
    state,
    l,
    now,
    part(id) {
      const found = now.parts.find((p) => p.id === id);
      if (found === undefined) throw new Error(`no part ${id}`);
      return found;
    },
    looks: (name) => now.figures.filter((f) => f.look.split(" ").includes(name)).length,
    words: now.figures.flatMap((f) => (f.el === "text" ? [f.text] : [])),
  };
}

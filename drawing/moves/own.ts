// The panel of a mode of moves whose drawing has files of its own, by the mode of a scene: beads of
// three colours, two days, and a river with its stream.
import { countersPanel } from "./countersShown.js";
import { daysPanel } from "./daysShown.js";
import type { OwnPanel, OwnScene } from "./ownPanel.js";
import { streamPanel } from "./streamShown.js";

const panels = { counters: countersPanel, days: daysPanel, stream: streamPanel } as const;

/** The panel of a scene's mode, which takes the scenes of that mode alone. */
export const panelOf = ({ mode }: OwnScene): OwnPanel<OwnScene> => panels[mode] as OwnPanel<never>;

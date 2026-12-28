// The parts of a scene of a job, each with its ID: one who does it by the place, "worker-1", its name
// with the time it needs alone; the strip of the job, "job"; a part of its cut from the left,
// "job-3"; the place of the number the goal asks, "asked"; the buttons that cut it, "slice-12"; the
// hours played, "hours", between the buttons "hour-back" and "hour"; an option, "option-3". They
// follow the scene alone: a part of a cut not made is a part the panel lays none of then. A step may
// hide a button, the hours, the place of the number asked and an option.
import { hiddenSection } from "../hidden.js";
import type { JobScene } from "./job.js";
import { ASKED_PART } from "./ratioParts.js";

export type JobPart =
  | { readonly id: string; readonly of: "worker"; readonly worker: number }
  | { readonly id: string; readonly of: "job" }
  | { readonly id: string; readonly of: "job-part"; readonly n: number }
  | { readonly id: string; readonly of: "number" }
  | { readonly id: string; readonly of: "button" }
  | { readonly id: string; readonly of: "option"; readonly option: string };

/** The part of one who does the job by the place from 1, of a part of the cut, and of a cut's button. */
export const workerPart = (worker: number): string => `worker-${worker}`;
export const JOB_PART = "job";
export const jobPiece = (n: number): string => `job-${n}`;
export const slicePart = (into: number): string => `slice-${into}`;
export const HOUR_BACK_PART = "hour-back";
export const HOURS_PART = "hours";
export const HOUR_PART = "hour";

/** Every part of a scene of a job, in the order the panel reports them, less what a step hides. */
export function jobParts(scene: JobScene, hidden: readonly string[]): JobPart[] {
  const options = (scene.options ?? []).map((o) => ({ id: `option-${o.id}`, option: o.id }));
  const slices = (scene.cuts ?? []).map(slicePart);
  const mayHide = [ASKED_PART, ...slices, HOUR_BACK_PART, HOURS_PART, HOUR_PART];
  const gone = new Set([
    ...hidden.filter((id) => mayHide.includes(id)),
    ...hiddenSection(
      null,
      options.map(({ id }) => id),
      hidden,
    ).members,
  ]);
  const most = scene.into ?? Math.max(0, ...(scene.cuts ?? []));
  const all: JobPart[] = [
    ...scene.workers.map(
      (_, i): JobPart => ({ id: workerPart(i + 1), of: "worker", worker: i + 1 }),
    ),
    { id: JOB_PART, of: "job" },
    ...Array.from(
      { length: most },
      (_, i): JobPart => ({ id: jobPiece(i + 1), of: "job-part", n: i + 1 }),
    ),
    ...(scene.goal === null ? [] : [{ id: ASKED_PART, of: "number" } as const]),
    ...slices.map((id): JobPart => ({ id, of: "button" })),
    ...(scene.hours
      ? ([
          { id: HOUR_BACK_PART, of: "button" },
          { id: HOURS_PART, of: "number" },
          { id: HOUR_PART, of: "button" },
        ] as const)
      : []),
    ...options.map(({ id, option }): JobPart => ({ id, of: "option", option })),
  ];
  return all.filter(({ id }) => !gone.has(id));
}

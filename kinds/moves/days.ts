// The rules of a usual day and of today beside it. Every day a car goes from home to a school, takes
// somebody there and turns back; today it set out some minutes late or none, met them on the road
// and turned there. All that today differs in is the piece of road it did not drive, there and back:
// each minute of the car's that the meeting is short of the school is won twice. So where they met
// follows from how much sooner the two were home, though nobody tells how long the way is or how
// fast anybody goes. What a state says is how many minutes of the car's short of the school they
// meet.

/** What is told of the two days, in whole minutes, its times from midnight. */
export interface Days {
  /** When the car is at the school on a usual day; null where no time is told. */
  readonly usual: number | null;
  /** When the one it meets set out from the school today; null where that is not told. */
  readonly walks: number | null;
  /** How many minutes late the car set out today. */
  readonly late: number;
  /** How many minutes sooner they were home today, below nought for later; null where not told. */
  readonly sooner: number | null;
  /** How long the whole way is as it is drawn, in minutes of the car's. */
  readonly way: number;
}

/** How many minutes the car won today, there and back, over the time it would have needed. */
export const wonOf = ({ late, sooner }: Days): number | null =>
  sooner === null ? null : late + sooner;

/** How much sooner they are home than on a usual day where they meet so far short of the school. */
export const soonerAt = ({ late }: Days, meet: number): number => 2 * meet - late;

/** When they meet so many of the car's minutes short of the school; null where no time is told. */
export const metAt = ({ usual, late }: Days, meet: number): number | null =>
  usual === null ? null : usual + late - meet;

/** How long the one met has walked by then; null where that is not told. */
export function walkedAt(days: Days, meet: number): number | null {
  const at = metAt(days, meet);
  return at === null || days.walks === null ? null : at - days.walks;
}

/**
 * Why two cannot meet so far short of the school: road-ends, at the home's door or past it; not-out,
 * before the one on foot has set out. Undefined where they can.
 */
export function unmet(days: Days, meet: number): string | undefined {
  if (meet >= days.way) return "road-ends";
  const walked = walkedAt(days, meet);
  return meet > 0 && walked !== null && walked <= 0 ? "not-out" : undefined;
}

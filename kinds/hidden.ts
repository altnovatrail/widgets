// What a lesson's step hides of a section of a kind's parts — the row of options and its things, the
// options, the ways under a line of gears —, by the part IDs the kind already gives, so that every
// kind reads `hidden` by one rule: the section's own part hides it whole, a member's hides that
// member alone, and a section whose every member is hidden goes whole too, its own part with it.

/** What a step hides of one section: whether the whole of it, and which of its members. */
export interface HiddenSection {
  /** Whether the section goes whole: its own part named, or every member of it. */
  readonly whole: boolean;
  /** The members hidden, by their part IDs: every member where the section goes whole. */
  readonly members: ReadonlySet<string>;
}

/**
 * What the hidden IDs hide of a section: `own`, the section's own part, or null where the kind
 * gives it none, as the options of most kinds; `members`, the part IDs of its members. With no own
 * part a section with no member hides nothing; an ID of no member and not the section's own is
 * left out.
 */
export function hiddenSection(
  own: string | null,
  members: readonly string[],
  hidden: readonly string[],
): HiddenSection {
  const named = new Set(hidden);
  const whole =
    (own !== null && named.has(own)) ||
    (members.length > 0 && members.every((member) => named.has(member)));
  return {
    whole,
    members: new Set(whole ? members : members.filter((member) => named.has(member))),
  };
}

// The shell's codes of a call refused, in a module that imports nothing: the test host reads them
// under Node, which does not resolve the shell's imports written with ".js" to their sources.

/** The shell's codes of a call refused; a kind's handle may refuse with codes of its own. */
export const refusals = {
  /** The widget has no handle of the name. */
  noHandle: "no-handle",
  /** The arguments fail the handle's schema, or name a part the widget does not have. */
  badArguments: "bad-arguments",
  /** The handle's class is not allowed in this mode and place. */
  notAllowed: "not-allowed",
  /** A show handle changed the state. */
  changedState: "changed-state",
  /** A rewind handle reached no state of the history. */
  notInHistory: "not-in-history",
} as const;

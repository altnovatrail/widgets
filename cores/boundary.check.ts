// Type-checked by ci-lint with the program of the layer, and never built: the layer runs alike in
// Node at a module's build and in the learner's browser, so its program sees neither the DOM nor
// Node, and the types below must each be an error. Were the program to see either, the directive
// over a line would go unused, and that would be the error instead.

// @ts-expect-error The layer has no DOM.
export type NoDocument = typeof document;
// @ts-expect-error The layer has no DOM.
export type NoWindow = typeof window;
// @ts-expect-error The layer has no timers: a state never depends on when it is computed.
export type NoTimeout = typeof setTimeout;
// @ts-expect-error The layer has no timers.
export type NoInterval = typeof setInterval;
// @ts-expect-error The layer has no timers.
export type NoMicrotask = typeof queueMicrotask;
// @ts-expect-error The layer has no clock.
export type NoPerformance = typeof performance;
// @ts-expect-error The layer draws nothing at random but from the seed.
export type NoCrypto = typeof crypto;
// @ts-expect-error The layer has no Node.
export type NoProcess = typeof process;

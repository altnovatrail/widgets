---
paths:
  - "cores/**"
  - "kinds/**"
---

# The shared cores: what a kind computes on

A kind's rules and solver take from the shared cores of `cores/` what they already do, never a search or an arithmetic of their own; the layer's purity, its schemas and its scene vectors hold here as everywhere in it. How each core works is in [docs/architecture.md](../../docs/architecture.md).

- **Numbers that are not whole.** A kind's rules compute in safe integers, and a number that is not whole, or a place counted round a ring, by the core of exact arithmetic, `cores/arith.ts`, never in floating point; in a scene and a state such a number is the core's text, an integer bare or `p/q` in lowest terms, read by `readFraction` or `parseFraction` and written by `fractionText`, with `fractionSchema` its part of the kind's schema.
- **Answers from clues.** A kind whose answer follows from clues — names on places, who has what, a square of numbers — finds it on the core of constraints, `cores/constraints.ts`, never by a search of its own: its variables in a fixed order, a clue a constraint of its own, the core's one limit of work, `constraintsLimit`, given to `solve`, `tell` and `derive` — a kind sets none of its own, and a change of it or of the core's count proves every scene again, after `just constraints`; a told answer is its key `value` or `parts`, an open one `untold`, with `untoldKeySchema` under `$defs/key`; a constraint the core lacks comes into the core with its tests, never into the kind. The one exception is counts told by sums alone, as the parts of the circles of `cards`: their least and their most come from the sums' corners, `kinds/cards/corners.ts`, as the core would try each count of a school of 1000.
- **Games against an adversary.** A kind whose move an adversary answers — a bag that gives the ball the child least wants — finds the value, the adversary's answer and the line on the core of games, `cores/games.ts`, never by a search of its own: it gives the core the child's moves of the game, each move's answers in its own fixed order, by which a tie is broken, and whether a state meets the goal; a move by which the child picks the outcome itself is none of the game's; its goal hands the game's key to the scene's proof as the key `game`, by `gameKey`, never a search core's key of its own; the core's one pair of limits, `gameLimits`, given to `gameGraph` — a kind sets none of its own, and a change of them or of the core's count proves every scene again, after `just games`; a random outcome comes into the core with its tests, never into the kind.

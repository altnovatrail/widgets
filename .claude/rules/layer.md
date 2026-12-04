---
paths:
  - "cores/**"
  - "kinds/**"
  - "tsconfig.layer.json"
  - "biome/**"
---

# The layer: its purity, a kind's schema and its scene vectors

The layer is the cores of solvers in `cores/` and each kind's rules and solver in `kinds/<kind>/`, with its scene vectors in `kinds/<kind>/vectors/`; it is the npm package's program, and its checks, its package and its tests are the TypeScript code's rule. How it is built is in [docs/architecture.md](../../docs/architecture.md).

- **The purity of the layer.** The layer's sources give the same output for the same input, in Node at a module's build and in the learner's browser, with no dependency at run time. Three things hold it, and a change to one keeps the others: the program `tsconfig.layer.json` has the ES library alone, no DOM and no types of Node, and `cores/boundary.check.ts` fails `tsc` if it ever sees either, and the program is composite, so `tsc` refuses a file the layer imports from outside `cores/` and `kinds/`; Biome's `noRestrictedGlobals` in the override of `biome.json` refuses the clock, timers, `crypto`, `globalThis`, the DOM's and Node's globals, `Intl`, `Function` and the collector's `WeakRef` and `FinalizationRegistry`; the plugin `biome/layer.grit` refuses `Math.random`, `Math` by any other way, the members of `Math` that each engine approximates and the operators `**` and `**=`, `import.meta`, members that read the locale, an import that is not `./` or `../` or that reaches `node_modules`, a test or a type check, and `import()`. A pattern of the plugin is a node of Biome's syntax tree, a snippet at most inside it, so that it matches `?.` too. The tests and `*.check.ts` are outside them. `scripts/purity.test.ts` holds each refusal and each allowance, the program's among them: a new rule comes with its samples there. A program with the DOM is never this one widened.
- **A kind's schema** is assembled from its registry of operations and goals — for `cells`, `kinds/cells/schema.ts` — and kept as `kinds/<kind>/<kind>.schema.json`, which Biome leaves as written: `just schemas` writes it anew after a change of an operation, a goal or the sheet, and `ci-test` fails while it differs. The kind reads a scene by code of its own, with no validator at run time; the tests hold that code to the schema with Ajv, and the schema to the conventions of the module format's schemas.
- **Scene vectors** are files of JSON in `kinds/<kind>/vectors/`, by the schema `cores/vector.schema.json`; `kinds/vectors.test.ts` passes every kind's in `ci-test`, by its rules, its solver and its schema, and a new kind enters its table with its vectors. A new operation or goal comes with vectors of its cases; `just schemas` leaves them out, and `just ci` runs them on the written schema.

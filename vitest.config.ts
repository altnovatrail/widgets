// The tests run in Node: the layer has no DOM, the tests of the layer and of the repository's tools
// need none, and the shell's stand in for the window and its port by objects of their own. Each
// test names its own folder: the spec submodule beside them has tests of its own, which are not
// this repository's.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "cores/**/*.test.ts",
      "kinds/**/*.test.ts",
      "scripts/**/*.test.ts",
      "shell/**/*.test.ts",
      "drawing/**/*.test.ts",
      "template/**/*.test.ts",
    ],
    environment: "node",
    // A hook of the tests in the engines opens or closes a browser, and Firefox on a busy host
    // takes longer over closing than the ten seconds a hook has by default.
    hookTimeout: 60_000,
    // The coverage of the code, which ci-test asks for by --coverage and .github's TypeScript
    // wrapper sends to Codecov from coverage/lcov.info: the layer's sources, the shell's and the
    // repository's tools. Every module counts, those no test loads too, at zero; the type checks
    // are never run.
    coverage: {
      provider: "v8",
      include: [
        "cores/**/*.ts",
        "kinds/**/*.ts",
        "scripts/**/*.ts",
        "shell/**/*.ts",
        "drawing/**/*.ts",
        "template/**/*.ts",
      ],
      // A drawing's modules of the document, and the test kind's, run in the engines alone, by
      // the tests there, which V8's coverage in Node does not see: what they lay is worked out in modules
      // of their own, which the coverage counts. So does the entry of the test host's reading of
      // messages, whose reading the tests in Node cover. So do the scripts a person runs by hand that drive
      // the browsers — just look, just compare-prototype, just frame-time —: what they shoot,
      // compare and sum up is worked out in modules of their own, which the tests cover.
      exclude: [
        "**/*.test.ts",
        "**/*.fixture.ts",
        "**/*.engines.ts",
        "**/*.check.ts",
        "scripts/look.ts",
        "scripts/compare-prototype.ts",
        "scripts/frame-time.ts",
        "drawing/*Drawing.ts",
        "drawing/*/*Drawing.ts",
        "drawing/*/bar.ts",
        "drawing/*/main.ts",
        "template/dice/drawing.ts",
        "template/dice/main.ts",
        "template/page.ts",
      ],
      reporter: ["lcovonly", "text-summary"],
    },
  },
});

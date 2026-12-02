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
      "protocol/**/*.test.ts",
      "scripts/**/*.test.ts",
      "shell/**/*.test.ts",
    ],
    environment: "node",
    // The coverage of the code, which ci-test asks for by --coverage and .github's TypeScript
    // wrapper sends to Codecov from coverage/lcov.info: the layer's sources, the shell's and the
    // repository's tools. Every module counts, those no test loads too, at zero; the type checks
    // are never run.
    coverage: {
      provider: "v8",
      include: ["cores/**/*.ts", "kinds/**/*.ts", "scripts/**/*.ts", "shell/**/*.ts"],
      exclude: ["**/*.test.ts", "**/*.check.ts"],
      reporter: ["lcovonly", "text-summary"],
    },
  },
});

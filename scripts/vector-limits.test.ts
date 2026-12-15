// The check of the limits of the tests over every scene vector of a kind: the repository's tests
// pass it, and samples of each way a test reads every vector, or only seems to, are read as they are.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, onTestFinished, test } from "vitest";
import { LIMIT, type Reading, testFiles, testsOf, tokens, unlimited } from "./vector-limits.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const none = (): Reading | undefined => undefined;

// The tests of a sample module, each by its name: whether it goes over every vector, and its limit.
const read = (source: string, load: (from: string) => Reading | undefined = none) =>
  Object.fromEntries(testsOf(source, load).map((t) => [t.name, [t.overEvery, t.timeout]]));

// It reads every file of tests, their number growing as the kinds do, and gets a limit as they do.
test("every test of the repository over every vector of a kind has a limit of a minute or more", {
  timeout: LIMIT,
}, () => {
  expect(LIMIT).toBe(60_000);
  // Each test it names sets { timeout: 60_000 } before its body.
  expect(unlimited(root)).toEqual([]);
});

test("the files read are the tests and their fixtures in every folder of tests", () => {
  const files = testFiles(root);
  expect(files).toContain(path.join("drawing", "sample.fixture.ts"));
  expect(files).toContain(path.join("drawing", "dots", "handles.test.ts"));
  expect(files).toContain(path.join("kinds", "vectors.test.ts"));
  expect(files).toContain(path.join("scripts", "vector-limits.test.ts"));
  expect(files.some((file) => file.startsWith("spec"))).toBe(false);
  expect(files.some((file) => file.endsWith("handles.fixture.ts"))).toBe(true);
});

test("the repository's test that plays every vector of dots is found, with its limit", () => {
  const handles = readFileSync(path.join(root, "drawing", "dots", "handles.test.ts"), "utf8");
  expect(testsOf(handles, none)).toContainEqual({
    name: "play every scene vector as the rules do, in grown-up mode",
    line: expect.any(Number),
    overEvery: true,
    timeout: LIMIT,
  });
});

describe("the tokens", () => {
  test("leave out comments, and keep strings, templates and regular expressions whole", () => {
    const source = [
      "// vectorsWithStart(folder) in a comment",
      "/* playEveryVector(all) */",
      'const a = "vectorsWithStart(x)";',
      `const b = \`at \${\`\${n}\`} {\`;`,
      "const c = /[/]\\/{\"'`/g.test(s) ? 1 / 2 : x;",
      "return /a/;",
    ].join("\n");
    const texts = tokens(source).map((t) => t.text);
    expect(texts).not.toContain("playEveryVector");
    expect(texts).toContain('"vectorsWithStart(x)"');
    expect(texts).toContain(`\`at \${\`\${n}\`} {\``);
    expect(texts).toContain("/[/]\\/{\"'`/g");
    expect(texts).toContain("/a/");
    expect(texts.filter((t) => t === "/")).toHaveLength(1);
  });

  test("keep the punctuation of several characters and numbers whole", () => {
    const texts = tokens("a => b === c ?? d?.e ... 60_000 0x1f 1.5").map((t) => t.text);
    expect(texts).toEqual([
      "a",
      "=>",
      "b",
      "===",
      "c",
      "??",
      "d",
      "?.",
      "e",
      "...",
      "60_000",
      "0x1f",
      "1.5",
    ]);
  });

  test("end an unclosed comment, string or template at the end of the source", () => {
    expect(tokens("a /* b").map((t) => t.text)).toEqual(["a"]);
    expect(tokens("a // b").map((t) => t.text)).toEqual(["a"]);
    expect(tokens('a "b').at(-1)?.kind).toBe("string");
    expect(tokens("a `b ${c").at(-1)?.kind).toBe("string");
  });
});

describe("a test", () => {
  test("goes over every vector by a helper that reads or plays them, its type arguments given", () => {
    const tests = read(`
      const folder = new URL("../../kinds/dots/vectors/", import.meta.url);
      test("with start", () => { vectorsWithStart<A, B>(folder); });
      test("of", () => { vectorsOf(folder, dots); });
      it("played", async () => { await playEveryVector(all, widget, handleOf); });
      test("compared", () => { expect(a < b).toBe(c > d); });
    `);
    expect(tests).toEqual({
      "with start": [true, undefined],
      of: [true, undefined],
      played: [true, undefined],
      compared: [false, undefined],
    });
  });

  test("goes over every vector by reading a folder of vectors, and not another", () => {
    const tests = read(`
      const folder = new URL("../../kinds/dots/vectors/", import.meta.url);
      const other = new URL("./schemas/", import.meta.url);
      function filesOf(dir: URL) { return readdirSync(dir); }
      test("a path", () => { readdirSync(new URL(\`./\${name}/vectors/\`, root)); });
      test("a name", () => { readdirSync(folder); });
      test("another folder", () => { readdirSync(other); });
      test("a helper of a caller's folder", () => { filesOf(other); });
    `);
    expect(tests).toEqual({
      "a path": [true, undefined],
      "a name": [true, undefined],
      "another folder": [false, undefined],
      "a helper of a caller's folder": [true, undefined],
    });
  });

  test("goes over a collection of every vector, and not when it counts or looks one up", () => {
    const tests = read(`
      const vectors = vectorsOf(folder, kind);
      const named = (file: string) => vectorsWithStart(folder).find((v) => v.name === file);
      const missed = (of: string[]): string[] => vectors.filter((v) => !of.includes(v.file));
      function widest(): { width: number } { return { width: Math.max(...vectors.map((v) => v.width)) }; }
      test("for of", () => { for (const v of vectors) expect(v).toBeDefined(); });
      test("a method", () => { expect(vectors.every((v) => v.ok)).toBe(true); });
      test("spread", () => { expect([...vectors]).toHaveLength(3); });
      test("a function over them", () => { expect(missed([])).toEqual([]); });
      test("a function with an object's type", () => { expect(widest().width).toBe(1); });
      test("counted", () => { expect(vectors.length).toBeGreaterThan(3); });
      test("looked up", () => { expect(named("a")).toBeDefined(); expect(vectors.at(0)).toBeDefined(); });
    `);
    expect(tests).toEqual({
      "for of": [true, undefined],
      "a method": [true, undefined],
      spread: [true, undefined],
      "a function over them": [true, undefined],
      "a function with an object's type": [true, undefined],
      counted: [false, undefined],
      "looked up": [false, undefined],
    });
  });

  test("goes over the collection its own scope sees", () => {
    const tests = read(`
      describe("read", () => {
        const vectors = vectorsWithStart(folder);
        test("there", () => { for (const v of vectors) expect(v).toBeDefined(); });
      });
      describe("of its own", () => {
        const vectors = [1, 2];
        test("here", () => { for (const v of vectors) expect(v).toBeDefined(); });
      });
    `);
    expect(tests).toEqual({ there: [true, undefined], here: [false, undefined] });
  });

  test("goes over a collection by a parameter that hides it, or by the head of a for, only as it does", () => {
    const tests = read(`
      const vectors = vectorsOf(folder, kind);
      test("hidden", () => { [[1]].forEach((vectors) => { for (const v of vectors) expect(v).toBe(1); }); });
      test("hidden by a function", () => { function f(vectors: number[]) { return vectors.map((v) => v); } f([1]); });
      test("a head of a for", () => {
        for (const v of [1]) expect(v).toBe(1);
        const rows = vectors.length;
        for (const p of v.parts) expect(p).toBeDefined();
      });
    `);
    expect(tests).toEqual({
      hidden: [false, undefined],
      "hidden by a function": [false, undefined],
      "a head of a for": [false, undefined],
    });
  });

  test("goes over a collection given to a function that goes over what it is given", () => {
    const tests = read(`
      const vectors = vectorsOf(folder, kind);
      const { all, first } = split(vectorsOf(folder, kind));
      const [, rest] = [0, vectorsOf(folder, kind)];
      function check(xs: readonly V[]) { for (const v of xs) expect(v).toBeDefined(); }
      const each = <T,>(xs: readonly T[], f: (x: T) => void): void => { xs.forEach(f); };
      const count = async (xs) => xs.length;
      test("by a function", () => { check(vectors); });
      test("by an arrow", () => { each(vectors, (v) => expect(v).toBeDefined()); });
      test("by a function given another", () => { check([1]); });
      test("counted by a function", async () => { await count(vectors); });
      test("by an index", () => { for (let i = 0; i < vectors.length; i += 1) expect(i).toBe(i); });
      test("by an optional method", () => { expect(vectors?.map((v) => v)).toBeDefined(); });
      test("by Array.from", () => { expect(Array.from(vectors, (v) => v)).toBeDefined(); });
      test("by a pattern's name", () => { for (const v of all) expect(v).toBeDefined(); });
      test("by an array pattern's", () => { expect([...rest]).toBeDefined(); });
    `);
    expect(tests).toEqual({
      "by a function": [true, undefined],
      "by an arrow": [true, undefined],
      "by a function given another": [false, undefined],
      "counted by a function": [false, undefined],
      "by an index": [true, undefined],
      "by an optional method": [true, undefined],
      "by Array.from": [true, undefined],
      "by a pattern's name": [true, undefined],
      "by an array pattern's": [true, undefined],
    });
  });

  test("reads every vector by a function with type parameters, an object's among them", () => {
    const tests = read(`
      function filesOf<T extends { a: number } = { a: 1 }>(dir: URL): { files: string[] } { return { files: readdirSync(dir) }; }
      const named = function (dir) { return readdirSync(dir); };
      test("by its name", () => { filesOf(folder); });
    `);
    expect(tests).toEqual({ "by its name": [true, undefined] });
  });

  test("goes over what a module of the repository's gives, by the name it imports it as", () => {
    const given: Reading = {
      every: new Set(["allVectors"]),
      walkers: new Set(["missedBy"]),
      overArguments: new Set(["checkAll"]),
      folders: new Set(["folder"]),
    };
    const loaded: string[] = [];
    const load = (from: string) => {
      loaded.push(from);
      return from === "./vectors.fixture.ts" ? given : undefined;
    };
    const tests = read(
      `
      import { readdirSync } from "node:fs";
      import { type Scene, allVectors as all, checkAll, folder, missedBy } from "./vectors.fixture.ts";
      import { PANEL } from "../panel.ts";
      import "./side-effect.ts";
      test("every one", () => { for (const v of all) expect(v).toBeDefined(); });
      test("a walker", () => { missedBy([]); });
      test("its folder", () => { readdirSync(folder); });
      test("the panel", () => { expect(PANEL).toBe(298); });
      test("given to a function", () => { checkAll(all); });
    `,
      load,
    );
    expect(tests).toEqual({
      "every one": [true, undefined],
      "a walker": [true, undefined],
      "its folder": [true, undefined],
      "the panel": [false, undefined],
      "given to a function": [true, undefined],
    });
    expect(loaded).toEqual(["./vectors.fixture.ts", "../panel.ts"]);
  });

  test("has its limit by its options, by a name of them, or by a number after its body", () => {
    const tests = read(`
      import { LIMIT } from "./vector-limits.ts";
      const slow = { timeout: 90_000 };
      const minute = 60_000;
      const timeout = 120_000;
      test("a name", { timeout: minute }, () => vectorsWithStart(folder));
      test("shorthand", { timeout }, () => vectorsWithStart(folder));
      test("imported", { timeout: LIMIT }, () => vectorsWithStart(folder));
      test("a quotient", { timeout: 60_000 / 2 }, () => vectorsWithStart(folder));
      test("a product", () => vectorsWithStart(folder), 2 * 60_000);
      test("a string", { timeout: "long" }, () => vectorsWithStart(folder));
      test("options", { timeout: 60_000 }, () => vectorsWithStart(folder));
      test("named", slow, () => vectorsWithStart(folder));
      test("after", () => vectorsWithStart(folder), 30_000);
      test("options after", () => vectorsWithStart(folder), { timeout: 45_000 });
      test("unknown options", options, () => vectorsWithStart(folder));
      test.skip("skipped", { retry: 2 }, async function () { vectorsWithStart(folder); });
    `);
    expect(tests).toEqual({
      "a name": [true, 60_000],
      shorthand: [true, 120_000],
      imported: [true, undefined],
      "a quotient": [true, undefined],
      "a product": [true, undefined],
      "a string": [true, undefined],
      options: [true, 60_000],
      named: [true, 90_000],
      after: [true, 30_000],
      "options after": [true, 45_000],
      "unknown options": [true, undefined],
      skipped: [true, undefined],
    });
  });

  test("is a table's, a test on a condition, or one whose body is named", () => {
    const tests = read(`
      function playAll() { for (const v of vectorsWithStart(folder)) expect(v).toBeDefined(); }
      const playNone = () => 1;
      test.each(files)("%s", { timeout: 60_000 }, (file) => vectorsWithStart(folder));
      it.for(WIDTHS).concurrent("at %d", (width) => vectorsOf(folder, kind));
      test.skipIf(ci)("not on CI", () => vectorsWithStart(folder));
      test.runIf(ci).only("on CI", playAll);
      test("named none", playNone);
    `);
    expect(tests).toEqual({
      "%s": [true, 60_000],
      "at %d": [true, undefined],
      "not on CI": [true, undefined],
      "on CI": [true, undefined],
      "named none": [false, undefined],
    });
  });

  test("is none of a method so named, a function so named or a call without a body", () => {
    const tests = read(`
      const ok = /x/.test(s);
      function test(a: string) { return a; }
      test("bare");
      test("given a value", 1);
      it(name, () => vectorsWithStart(folder));
    `);
    expect(tests).toEqual({ name: [true, undefined] });
  });
});

describe("the check of a repository", () => {
  test("names each test over every vector without a minute, by its file, line and name", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "vector-limits-"));
    onTestFinished(() => {
      rmSync(dir, { recursive: true, force: true });
    });
    mkdirSync(path.join(dir, "drawing", "dots"), { recursive: true });
    mkdirSync(path.join(dir, "kinds"), { recursive: true });
    for (const folder of ["cores", "scripts", "shell", "template"])
      mkdirSync(path.join(dir, folder));
    writeFileSync(
      path.join(dir, "drawing", "vectors.fixture.ts"),
      `import { back } from "./dots/vectors.fixture.ts";
export const vectorsBy = (folder: URL) => readdirSync(folder);
export const again = back;
`,
    );
    writeFileSync(
      path.join(dir, "drawing", "dots", "vectors.fixture.ts"),
      `import { vectorsBy } from "../vectors.fixture.ts";
import data from "./data.json";
export const all = vectorsBy(new URL("../../kinds/dots/vectors/", import.meta.url));
export const back = 1;
`,
    );
    writeFileSync(
      path.join(dir, "drawing", "dots", "layout.test.ts"),
      `import { all } from "./vectors.fixture.ts";
test("unlimited", () => {
  for (const v of all) expect(v).toBeDefined();
});
test("short", () => all.map((v) => v), 30_000);
test("a minute", { timeout: 60_000 }, () => all.map((v) => v));
test("one", () => expect(1).toBe(1));
`,
    );
    writeFileSync(path.join(dir, "kinds", "kind.ts"), "export const vectors = readdirSync(dir);\n");
    expect(unlimited(dir)).toEqual([
      {
        file: path.join("drawing", "dots", "layout.test.ts"),
        line: 2,
        name: "unlimited",
        timeout: undefined,
      },
      {
        file: path.join("drawing", "dots", "layout.test.ts"),
        line: 5,
        name: "short",
        timeout: 30_000,
      },
    ]);
  });
});

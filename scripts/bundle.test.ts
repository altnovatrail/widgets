// A kind's bundle and the author's page, but for the browsers: the bundle is one document that
// loads nothing and holds one script and one look, which its CSP names by their digests; the
// server for a person answers the test host's page and the bundle.
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { registry } from "../kinds/cells/registry.ts";
import { registry as lineRegistry } from "../kinds/line/registry.ts";
import {
  type Bundle,
  bundle,
  bundleFile,
  documentOf,
  kinds,
  kindVersion,
  lookOf,
  outputFolder,
  policy,
} from "./bundle.ts";
import { serve } from "./look.ts";

let built: Bundle | undefined;
const cells = async () => {
  built ??= await bundle("cells");
  return built;
};

describe("a kind's bundle", () => {
  test("is built for each folder of drawing/ with its entry", () => {
    expect(kinds()).toEqual([
      "balance",
      "bars",
      "boxes",
      "cards",
      "cells",
      "cipher",
      "cycle",
      "dots",
      "expr",
      "games",
      "line",
      "logic",
      "moves",
      "solids",
      "sums",
      "tree",
    ]);
  });

  test("is one document that loads nothing: one script and one look, inline", async () => {
    const { html, script, style } = await cells();
    expect(html.match(/<script\b/gi)).toHaveLength(1);
    expect(html.match(/<style\b/gi)).toHaveLength(1);
    expect(html).toContain(`<script>${script}</script>`);
    expect(html).toContain(`<style>${style}</style>`);
    expect(html).not.toMatch(/\s(src|href)=|@import|url\(/);
    expect(script).not.toMatch(/\bimport\(|\bfetch\(|XMLHttpRequest|WebSocket|importScripts/);
    expect(html).toContain('class="skeleton"');
  });

  test("lets the host's page show through, the document and its body, until init gives the theme", () => {
    for (const kind of kinds()) {
      const css = readFileSync(new URL(`../drawing/${kind}/style.css`, import.meta.url), "utf8");
      const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, , body]) =>
        /\bbackground:\s*transparent\s*;/.test(body ?? ""),
      );
      const selectors = rules.flatMap(([, selector]) =>
        (selector ?? "")
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .split(",")
          .map((one) => one.trim()),
      );
      expect(selectors, kind).toContain(":root:not([data-theme])");
      expect(selectors, kind).toContain(":root:not([data-theme]) body");
    }
  });

  // A token a shared look paints with and the kind's look leaves undefined paints nothing, with no
  // error in any engine: an empty slot's dashed ring would vanish.
  test("defines every token its look and the shared looks it imports paint with", () => {
    for (const kind of kinds()) {
      const look = lookOf(fileURLToPath(new URL(`../drawing/${kind}/`, import.meta.url)));
      const defined = new Set([...look.matchAll(/(--[a-z0-9-]+)\s*:/g)].map(([, name]) => name));
      const used = new Set([...look.matchAll(/var\((--[a-z0-9-]+)/g)].map(([, name]) => name));
      expect(
        [...used].filter((name) => !defined.has(name)),
        kind,
      ).toEqual([]);
    }
  });

  test("of line is one document that loads nothing too, its file naming line's version", async () => {
    const b = await bundle("line");
    expect(b.html.match(/<script\b/gi)).toHaveLength(1);
    expect(b.html.match(/<style\b/gi)).toHaveLength(1);
    expect(b.html).not.toMatch(/\s(src|href)=|@import|url\(/);
    expect(b.script).not.toMatch(/\bimport\(|\bfetch\(|XMLHttpRequest|WebSocket|importScripts/);
    expect(b.html).toContain('class="skeleton"');
    expect(bundleFile(b, kindVersion("line"))).toMatchObject({
      kind: "line",
      kind_version: lineRegistry.version,
    });
  });

  test("runs under a CSP that names its script and look by their digests and loads nothing", async () => {
    const b = await cells();
    const digest = (text: string) => createHash("sha256").update(text).digest("base64");
    const csp = policy(b);
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain(`script-src 'sha256-${digest(b.script)}'`);
    expect(csp).toContain(`style-src 'sha256-${digest(b.style)}'`);
  });

  test("has its file, whose hash sources are those its CSP names for the document's own script and look", async () => {
    const b = await cells();
    const file = bundleFile(b, kindVersion("cells"));
    const element = (name: string) =>
      new RegExp(`<${name}>([\\s\\S]*)</${name}>`).exec(b.html)?.[1] ?? "";
    const base64 = (text: string) => createHash("sha256").update(text).digest("base64");
    expect(file.script).toBe(`sha256-${base64(element("script"))}`);
    expect(file.style).toBe(`sha256-${base64(element("style"))}`);
    const csp = policy(b);
    expect(csp).toContain(`script-src '${file.script}';`);
    expect(csp).toContain(`style-src '${file.style}';`);
    expect(file).toMatchObject({
      kind: "cells",
      kind_version: registry.version,
      protocol: readFileSync(new URL("../widget-protocol/VERSION", import.meta.url), "utf8").trim(),
      digest: `sha256:${createHash("sha256").update(b.html).digest("hex")}`,
    });
  });

  test("names the version of the kind's scene schema that its $id names, or none at all", () => {
    const repository = mkdtempSync(join(tmpdir(), "widgets-kind-version-"));
    try {
      mkdirSync(join(repository, "kinds", "dice"), { recursive: true });
      const schema = (id: unknown) =>
        writeFileSync(
          join(repository, "kinds", "dice", "dice.schema.json"),
          JSON.stringify({ $id: id }),
        );
      schema("https://example.org/widgets/kinds/dice/12.0/dice.schema.json");
      expect(kindVersion("dice", repository)).toBe("12.0");
      for (const wrong of [
        "https://example.org/widgets/kinds/cells/1.0/dice.schema.json",
        "https://example.org/widgets/kinds/dice/1/dice.schema.json",
        "https://example.org/widgets/kinds/dice/01.0/dice.schema.json",
        "https://example.org/widgets/kinds/dice/1.0/cells.schema.json",
        7,
        undefined,
      ]) {
        schema(wrong);
        expect(() => kindVersion("dice", repository)).toThrow(/its \$id names no version/);
      }
      expect(() => kindVersion("coins", repository)).toThrow(
        /coins has a bundle and no .*coins\.schema\.json/,
      );
      for (const name of ["d.ce", "Dice", "../dice", ""]) {
        expect(() => kindVersion(name, repository)).toThrow(/is no kind's name/);
      }
    } finally {
      rmSync(repository, { recursive: true, force: true });
    }
  });

  test("hashes its look with every line's end as LF, as the browser reads the document", async () => {
    const folder = mkdtempSync(join(tmpdir(), "widgets-crlf-"));
    try {
      writeFileSync(join(folder, "main.ts"), "console.log(1);\n");
      writeFileSync(join(folder, "style.css"), "a{color:red}\r\nb{color:blue}\rp{}\r\n");
      const b = await bundle("dice", undefined, folder);
      expect(b.style).toBe("a{color:red}\nb{color:blue}\np{}");
      expect(b.html).not.toContain("\r");
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  test("lays a shared look it imports in its place, and refuses an import of another form", () => {
    const repository = mkdtempSync(join(tmpdir(), "widgets-look-"));
    try {
      const folder = join(repository, "dice");
      mkdirSync(folder);
      writeFileSync(join(repository, "things.css"), "/* shared */\r\n.thing{fill:red}\r\n");
      writeFileSync(
        join(folder, "style.css"),
        '/* own */\n@import "../things.css";\na{color:red}\n',
      );
      expect(lookOf(folder)).toBe("/* own */\n/* shared */\n.thing{fill:red}\na{color:red}");
      for (const other of ['@import url("../things.css");', '@import "./things.css";']) {
        writeFileSync(join(folder, "style.css"), `${other}\na{}\n`);
        expect(() => lookOf(folder), other).toThrow(/imports by a form it may not/);
      }
    } finally {
      rmSync(repository, { recursive: true, force: true });
    }
  });

  test("of line and of balance hold the shared look of a thing", async () => {
    const shared = readFileSync(new URL("../drawing/things.css", import.meta.url), "utf8").trim();
    for (const kind of ["line", "balance"]) {
      expect(
        lookOf(fileURLToPath(new URL(`../drawing/${kind}/`, import.meta.url))),
        kind,
      ).toContain(shared);
    }
  });

  test("of cards holds the shared look of a creature after that of a thing, and no import", async () => {
    const look = lookOf(fileURLToPath(new URL("../drawing/cards/", import.meta.url)));
    const shared = (name: string) =>
      readFileSync(new URL(`../drawing/${name}.css`, import.meta.url), "utf8").trim();
    expect(look).toContain(shared("creatures"));
    expect(look.indexOf(shared("creatures"))).toBeGreaterThan(look.indexOf(shared("things")));
    expect(look).not.toContain("@import");
  });

  test("goes to a folder inside the repository alone", () => {
    expect(outputFolder("dist", "/r")).toBe("/r/dist");
    expect(outputFolder("/r/out/a", "/r")).toBe("/r/out/a");
    expect(() => outputFolder("../elsewhere", "/r")).toThrow(/inside the repository/);
    expect(() => outputFolder("/tmp/x", "/r")).toThrow(/inside the repository/);
    expect(() => outputFolder(".", "/r")).toThrow(/inside the repository/);
  });

  test("refuses a script or a look that would end its element", () => {
    expect(() => documentOf("k", 'a="</script>"', "")).toThrow(/script of k/);
    expect(() => documentOf("k", "<!-- a", "")).toThrow(/script of k/);
    expect(() => documentOf("k", "", "a{content:'</style>'}")).toThrow(/look of k/);
  });
});

describe("the author's page", () => {
  test("is served to a person on the loopback interface, the iframe from its own origin", async () => {
    const server = await serve(0);
    try {
      const { port } = server.address() as AddressInfo;
      const page = await fetch(`http://127.0.0.1:${port}/`);
      expect(await page.text()).toContain('<form id="form">');
      expect(page.headers.get("content-security-policy")).toContain("frame-src 'self'");
      const widget = await fetch(`http://127.0.0.1:${port}/cells.html`);
      expect(widget.headers.get("content-security-policy")).toContain("default-src 'none'");
      expect((await fetch(`http://127.0.0.1:${port}/other`)).status).toBe(404);
      // The page that measures a card's characters, under the policy of its own.
      const type = await fetch(`http://127.0.0.1:${port}/type`);
      expect(await type.text()).toContain("<title>Card type widths</title>");
      expect(type.headers.get("content-security-policy")).toMatch(
        /^default-src 'none'; script-src/,
      );
      // The misbehaving widgets are the tests', never a person's.
      for (const path of ["/conformance/silent.html", "/rogue/neighbour.html"]) {
        expect((await fetch(`http://127.0.0.1:${port}${path}`)).status).toBe(404);
      }
    } finally {
      server.close();
    }
  });

  test("serves the kind it is given, with its scene vectors in the form", async () => {
    const server = await serve(0, "line");
    try {
      const { port } = server.address() as AddressInfo;
      expect(await (await fetch(`http://127.0.0.1:${port}/`)).text()).toContain("ring-jump");
      expect((await fetch(`http://127.0.0.1:${port}/line.html`)).status).toBe(200);
      expect((await fetch(`http://127.0.0.1:${port}/cells.html`)).status).toBe(404);
    } finally {
      server.close();
    }
  });
});

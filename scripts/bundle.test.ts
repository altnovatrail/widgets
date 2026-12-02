// A kind's bundle and the author's page, but for the browsers: the bundle is one document that
// loads nothing and holds one script and one look, which its CSP names by their digests; the page
// and the bundle are what the two origins answer, and the server for a person answers the same.
import { createHash } from "node:crypto";
import type { AddressInfo } from "node:net";
import { describe, expect, test } from "vitest";
import { type Bundle, bundle, documentOf, kinds, outputFolder, policy } from "./bundle.ts";
import { answer, HOST, hostPage, serve, vectorScenes, WIDGETS } from "./look.ts";

let built: Bundle | undefined;
const cells = async () => {
  built ??= await bundle("cells");
  return built;
};

describe("a kind's bundle", () => {
  test("is built for each folder of drawing/ with its entry", () => {
    expect(kinds()).toEqual(["cells"]);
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

  test("runs under a CSP that names its script and look by their digests and loads nothing", async () => {
    const b = await cells();
    const digest = (text: string) => createHash("sha256").update(text).digest("base64");
    const csp = policy(b);
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain(`script-src 'sha256-${digest(b.script)}'`);
    expect(csp).toContain(`style-src 'sha256-${digest(b.style)}'`);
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
  test("opens each scene vector the kind takes", () => {
    const scenes = vectorScenes("cells");
    expect(scenes.map((s) => s.name)).toContain("fold-4x4-a1");
    expect(scenes.map((s) => s.name)).not.toContain("invalid");
  });

  test("lays its form where a person opens it, and none for the tests", () => {
    const scenes = [{ name: "a</script>", scene: {} }];
    const person = hostPage({ kind: "cells", widgets: "", scenes, form: true });
    expect(person).toContain('<form id="form">');
    expect(person).toContain("a\\u003c/script>");
    expect(hostPage({ kind: "cells", widgets: WIDGETS, scenes, form: false })).not.toContain(
      "<form",
    );
  });

  test("is answered at the host's origin, the bundle under its CSP at the widgets'", async () => {
    const b = await cells();
    expect(answer(HOST, "/", "page", b)).toMatchObject({ status: 200, body: "page" });
    const widget = answer(WIDGETS, "/cells.html", "page", b);
    expect(widget.headers["content-security-policy"]).toBe(policy(b));
    expect(widget.body).toBe(b.html);
    expect(answer(WIDGETS, "/", "page", b).status).toBe(404);
    expect(answer(HOST, "/cells.html", "page", b).status).toBe(404);
  });

  test("is served to a person on the loopback interface", async () => {
    const server = await serve(0);
    try {
      const { port } = server.address() as AddressInfo;
      const page = await fetch(`http://127.0.0.1:${port}/`);
      expect(await page.text()).toContain('<form id="form">');
      const widget = await fetch(`http://127.0.0.1:${port}/cells.html`);
      expect(widget.headers.get("content-security-policy")).toContain("default-src 'none'");
      expect((await fetch(`http://127.0.0.1:${port}/other`)).status).toBe(404);
    } finally {
      server.close();
    }
  });
});

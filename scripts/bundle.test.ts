// A kind's bundle and the author's page, but for the browsers: the bundle is one document that
// loads nothing and holds one script and one look, which its CSP names by their digests; the
// server for a person answers the test host's page and the bundle.
import { createHash } from "node:crypto";
import type { AddressInfo } from "node:net";
import { describe, expect, test } from "vitest";
import { type Bundle, bundle, documentOf, kinds, outputFolder, policy } from "./bundle.ts";
import { serve } from "./look.ts";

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
      // The misbehaving widgets are the tests', never a person's.
      for (const path of ["/conformance/silent.html", "/rogue/neighbour.html"]) {
        expect((await fetch(`http://127.0.0.1:${port}${path}`)).status).toBe(404);
      }
    } finally {
      server.close();
    }
  });
});

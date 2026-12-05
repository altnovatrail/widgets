// The page that measures a card's characters, in the engines under its own CSP: it measures every
// class, and in the container's system faces each class stays within the width the drawing
// reckons it at, laid in the document as a card's lines are and drawn by a canvas alike; a class
// reckoned too narrow is named.
import { describe, expect, test } from "vitest";
import { TYPE_CLASSES } from "../drawing/cards/picture.ts";
import { engines } from "../template/harness.ts";
import { HOST, routeOrigins } from "../template/origins.ts";
import { type Measured, typePage } from "./type-page.ts";

// The page with a class reckoned narrower than any face draws it.
const TIGHT = [{ name: "tight", characters: "Ш", reckoned: 0.1 }];

describe.each(engines())("the page of a card's characters in %s", (engine) => {
  test("measures each class within its reckoning", { timeout: 60_000 }, async () => {
    const playwright = await import("playwright");
    const browser = await playwright[engine].launch();
    try {
      const context = await browser.newContext();
      const pages: Record<string, ReturnType<typeof typePage>> = {
        "/type": typePage(),
        "/tight": typePage(undefined, TIGHT),
      };
      await routeOrigins(context, (origin, path) => {
        const page = origin === HOST ? pages[path] : undefined;
        return page === undefined
          ? undefined
          : {
              status: 200,
              headers: { "content-type": "text/html", "content-security-policy": page.policy },
              body: page.html,
            };
      });
      const tab = await context.newPage();
      const refused: string[] = [];
      tab.on("console", (message) => {
        // Firefox's own request of a favicon, which the policy refuses too, is not the page's.
        if (/script-src|style-src/.test(message.text())) refused.push(message.text());
      });
      const open = async (path: string) => {
        await tab.goto(`${HOST}${path}`);
        await tab.waitForSelector('html[data-done="1"]', { state: "attached" });
        return (await tab.evaluate(
          () => (globalThis as unknown as { measured: unknown }).measured,
        )) as Measured[];
      };
      const measured = await open("/type");
      expect(refused).toEqual([]);
      expect(measured.map((m) => m.name)).toEqual(TYPE_CLASSES.map((c) => c.name));
      for (const m of measured) {
        expect(m.laid, m.name).toBeGreaterThan(0);
        expect(m.drawn, m.name).toBeGreaterThan(0);
        expect(Math.max(m.laid, m.drawn), m.name).toBeLessThanOrEqual(m.reckoned);
      }
      expect(await tab.locator("tbody tr").count()).toBe(TYPE_CLASSES.length);
      expect(await tab.locator("tr.wider").count()).toBe(0);
      expect(await tab.locator("#verdict").textContent()).toBe(
        "Every class is within its reckoning.",
      );
      expect(await tab.locator("#copy").textContent()).toContain("| Class | Widest |");

      expect((await open("/tight"))[0]?.widest).toBe("Ш");
      expect(await tab.locator("tr.wider").count()).toBe(1);
      expect(await tab.locator("#verdict").textContent()).toBe("Wider than reckoned: tight.");
      expect(refused).toEqual([]);
    } finally {
      await browser.close();
    }
  });
});

// The test host but for the browsers: its page and what each origin answers, under which CSP; the
// routes that refuse everything else; the engines a run takes; and the check of a widget's messages
// against the protocol.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import { type Bundle, bundle, kinds, policy } from "../scripts/bundle.ts";
import { conform } from "./conform.ts";
import { ENGINES, engines, reply, TEST_KIND, testKind } from "./harness.ts";
import {
  answer,
  digest,
  HOST,
  hostPage,
  hostPolicy,
  type Kept,
  OUTSIDE,
  route,
  routeOrigins,
  vectorScenes,
  WIDGETS,
} from "./host.ts";
import { INSIDE_TARGET, OUTSIDE_TARGET, rogues } from "./rogues.ts";

let built: Bundle | undefined;
const cells = async () => {
  built ??= await bundle("cells");
  return built;
};

// spec's first valid example of a message the host receives, by its definition in kebab-case.
const example = (name: string): Kept =>
  parse(
    readFileSync(
      new URL(`../widget-protocol/examples/to-host/valid/${name}-1.yaml`, import.meta.url),
      "utf8",
    ),
  );

describe("the host's page", () => {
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

  test("runs its own script and look alone, and lets an iframe load from the widgets' origin alone", () => {
    const page = hostPage({ kind: "cells", widgets: WIDGETS, scenes: [], form: false });
    const csp = hostPolicy(WIDGETS);
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain(`frame-src ${WIDGETS};`);
    expect(hostPolicy("")).toContain("frame-src 'self';");
    // The page's own markup, cut by its exact tags: one script that runs and one look.
    const inner = (open: string, close: string) =>
      page
        .split(open)
        .slice(1)
        .map((s) => s.split(close)[0] ?? "");
    const scripts = inner("<script>", "</script>");
    const styles = inner("<style>", "</style>");
    expect(scripts).toHaveLength(1);
    expect(styles).toHaveLength(1);
    expect(csp).toContain(`script-src ${digest(scripts[0] ?? "")};`);
    expect(csp).toContain(`style-src ${digest(styles[0] ?? "")};`);
  });
});

describe("the origins", () => {
  test("answer the host's page, the bundle and the misbehaving widgets, each under its CSP", async () => {
    const b = await cells();
    expect(answer(HOST, "/", "page", b)).toMatchObject({ status: 200, body: "page" });
    expect(answer(HOST, "/", "page", b).headers["content-security-policy"]).toBe(
      hostPolicy(WIDGETS),
    );
    const widget = answer(WIDGETS, "/cells.html", "page", b);
    expect(widget.headers["content-security-policy"]).toBe(policy(b));
    expect(widget.body).toBe(b.html);
    for (const [path, rogue] of rogues) {
      const given = answer(WIDGETS, path, "page", b);
      expect(given.body).toBe(rogue.html);
      expect(given.body).toContain(`<script>${rogue.script}</script>`);
      if (path.includes("side")) {
        expect(rogue.script).toContain(
          path === "/rogue/inside.html" ? INSIDE_TARGET : OUTSIDE_TARGET,
        );
      }
      expect(given.headers["content-security-policy"]).toBe(
        `default-src 'none'; script-src ${digest(rogue.script)}`,
      );
    }
    expect(answer(WIDGETS, "/", "page", b).status).toBe(404);
    expect(answer(HOST, "/cells.html", "page", b).status).toBe(404);
    expect(answer(OUTSIDE, "/rogue/silent.html", "page", b).status).toBe(404);
  });

  test("are answered by routes that refuse every other request, after the delay of a path", async () => {
    type Handler = (request: unknown) => Promise<void>;
    let handler: Handler | undefined;
    const context = {
      route: async (_: string, given: Handler) => {
        handler = given;
      },
    } as unknown as import("playwright").BrowserContext;
    const requested: string[] = [];
    await route(context, "page", await cells(), {
      requested,
      delay: (path) => (path === "/cells.html" ? 5 : 0),
    });
    const done: string[] = [];
    const request = (url: string) => ({
      request: () => ({ url: () => url }),
      fulfill: async ({ status }: { status: number }) => {
        done.push(`${status} ${url}`);
      },
      abort: async () => {
        done.push(`abort ${url}`);
      },
    });
    await handler?.(request(`${HOST}/`));
    await handler?.(request(`${WIDGETS}/cells.html`));
    await handler?.(request(`${WIDGETS}/nothing`));
    await handler?.(request(`${OUTSIDE}/?carried=moves`));
    expect(done).toEqual([
      `200 ${HOST}/`,
      `200 ${WIDGETS}/cells.html`,
      `404 ${WIDGETS}/nothing`,
      `abort ${OUTSIDE}/?carried=moves`,
    ]);
    expect(requested).toHaveLength(4);
    expect(routeOrigins).toBeTypeOf("function");
  });
});

describe("the engines of a run", () => {
  test("are all three without ENGINES, and those it names in its order", () => {
    expect(engines({})).toEqual([...ENGINES]);
    expect(engines({ ENGINES: " " })).toEqual([...ENGINES]);
    expect(engines({ ENGINES: "chromium" })).toEqual(["chromium"]);
    expect(engines({ ENGINES: "firefox, webkit" })).toEqual(["webkit", "firefox"]);
    expect(() => engines({ ENGINES: "chromium,safari" })).toThrow(/safari/);
  });
});

describe("the test host's own kind", () => {
  test("is bundled from template/ as a kind's bundle is, and is no kind of the release", async () => {
    const own = await testKind();
    expect(own.kind).toBe(TEST_KIND);
    expect(own.html).toContain(`<script>${own.script}</script>`);
    expect(answer(WIDGETS, `/${TEST_KIND}.html`, "page", own).body).toBe(own.html);
    expect(kinds()).not.toContain(TEST_KIND);
  });
});

describe("a tutor's reply", () => {
  // A tab whose host answers each call by the outcome the test gives, in order.
  const tab = (outcomes: readonly string[]) => {
    const asked: unknown[] = [];
    return {
      asked,
      evaluate: (async (_: unknown, params: unknown) => {
        asked.push(params);
        return {
          jsonrpc: "2.0",
          id: asked.length,
          result: { outcome: outcomes[asked.length - 1] },
        };
      }) as unknown as import("playwright").Page["evaluate"],
    };
  };
  const calls = [
    { handle: "highlight", arguments: { parts: ["A1"] } },
    { handle: "undo" },
    { handle: "reset" },
  ];

  test("sends its calls in order, with the version it answers and its batch", async () => {
    const host = tab(["done", "done", "done"]);
    const answers = await reply(host, { version: 4, batch: 2 }, calls);
    expect(answers.map((a) => a.result?.outcome)).toEqual(["done", "done", "done"]);
    expect(host.asked).toEqual([
      { handle: "highlight", arguments: { parts: ["A1"] }, version: 4, batch: 2 },
      { handle: "undo", arguments: {}, version: 4, batch: 2 },
      { handle: "reset", arguments: {}, version: 4, batch: 2 },
    ]);
  });

  test("stops at the first call that is not done", async () => {
    for (const outcome of ["stale", "refused"]) {
      const host = tab(["done", outcome, "done"]);
      const answers = await reply(host, { version: 0, batch: 1 }, calls);
      expect(answers.map((a) => a.result?.outcome)).toEqual(["done", outcome]);
      expect(host.asked).toHaveLength(2);
    }
  });
});

describe("the conformance of a widget's messages", () => {
  const init = { jsonrpc: "2.0", id: 1, method: "init", params: {} };
  const call = { jsonrpc: "2.0", id: 2, method: "call", params: {} };
  const ready = { ...example("ready-response"), id: 1 };
  const state = (version: number): Kept => ({
    ...example("state-notification"),
    params: { ...example("state-notification").params, version },
  });
  const parts = (version: number, changed: number): Kept => ({
    jsonrpc: "2.0",
    method: "parts",
    params: {
      version,
      parts: [{ id: "A1", label: "A1", box: { x: 0, y: 0, width: 1, height: 1 }, changed }],
    },
  });

  test("takes a widget that keeps the protocol", () => {
    const done = { ...example("done-response"), id: 2, result: { outcome: "done", version: 2 } };
    expect(
      conform({
        document: "cells.html",
        sent: [init, call],
        received: [ready, state(1), parts(1, 1), state(2), parts(2, 0), done],
      }),
    ).toEqual([]);
  });

  test("names a message the schemas refuse, an answer to nothing, and a wrong answer", () => {
    expect(
      conform({
        document: "cells.html",
        sent: [init, call],
        received: [
          { jsonrpc: "2.0", method: "state", params: {} },
          { ...ready, id: 9 },
          { ...ready, id: 2 },
        ],
      }),
    ).toEqual([
      expect.stringMatching(/^message 0 \(state\) fails the schema: required at #\/params/),
      "message 1 (answer to 9) answers no request the host sent",
      "message 2 (answer to 2) is no answer to call",
      "init 1 is never answered",
    ]);
  });

  test("names a version that skips, one that is not the version now, and a part changed later", () => {
    expect(
      conform({
        document: "cells.html",
        sent: [init],
        received: [ready, state(2), parts(1, 1), parts(2, 3)],
      }),
    ).toEqual([
      "message 1 (state) is version 2 after version 0",
      "message 2 (parts) says version 1 at version 2",
      "message 3 (parts): part A1 changed at 3",
    ]);
  });

  test("names a message before ready, and a request never answered while the host kept the widget", () => {
    expect(
      conform({ document: "cells.html", sent: [init, call], received: [state(1), ready] }),
    ).toEqual(["message 0 (state) comes before ready", "call 2 is never answered"]);
    expect(
      conform({ document: "cells.html", ended: "closed", sent: [init, call], received: [ready] }),
    ).toEqual([]);
  });

  test("names a show handle refused for changing the state, the kind's failure", () => {
    const peek = { ...call, params: { handle: "peek", arguments: {}, version: 0, batch: 0 } };
    const refused = (reason: string) => ({
      jsonrpc: "2.0",
      id: 2,
      result: { outcome: "refused", version: 0, reason },
    });
    expect(
      conform({
        document: "dice.html",
        sent: [init, peek],
        received: [ready, refused("changed-state")],
      }),
    ).toEqual(["message 1 (answer to 2): the handle peek was refused for changing the state"]);
    expect(
      conform({
        document: "dice.html",
        sent: [init, peek],
        received: [ready, refused("not-allowed")],
      }),
    ).toEqual([]);
  });

  test("takes an error of JSON-RPC as the answer to any request", () => {
    const error = {
      jsonrpc: "2.0",
      id: 1,
      error: { code: -32001, message: "no", data: { protocol: "1.0" } },
    };
    expect(conform({ document: "cells.html", sent: [init], received: [error] })).toEqual([]);
  });
});

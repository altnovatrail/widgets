// The test host but for the browsers: its page and what each origin answers, under which CSP; the
// routes that refuse everything else; the engines a run takes; and the check of a widget's messages
// against the protocol.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import { type Bundle, bundle, kinds, policy } from "../scripts/bundle.ts";
import { protocolVersion } from "../shell/messages.ts";
import { Conformance, conform, type Session } from "./conform.ts";
import {
  answersOf,
  cases,
  ENGINES,
  engines,
  pointIn,
  reply,
  spokenIn,
  TEST_KIND,
  testKind,
} from "./harness.ts";
import {
  answer,
  digest,
  firstScene,
  HOST,
  hostPage,
  hostPolicy,
  type Kept,
  OUTSIDE,
  PAGE_WIDTH,
  PHONE_WIDTH,
  READY_AT_LEAST,
  READY_WITHIN,
  roguePolicy,
  route,
  routeOrigins,
  vectorScenes,
  WIDGETS,
} from "./host.ts";
import { FAILING, INSIDE_TARGET, NEIGHBOUR, rogues, scriptIn, specDocuments } from "./rogues.ts";
import { caseErrors, check } from "./schemas.ts";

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

  test("opens the first scene vector with a start that plays a move, and names a kind that has none", () => {
    // The scenarios and spec's cases play the bishop's board: a vector named before it that plays a
    // move would take its place unseen.
    expect(firstScene("cells")).toEqual(
      vectorScenes("cells").find((s) => s.name === "bishop-grid-56-d1-1")?.scene,
    );
    const repository = mkdtempSync(join(tmpdir(), "host-"));
    try {
      const folder = join(repository, "kinds", "bare", "vectors");
      mkdirSync(folder, { recursive: true });
      writeFileSync(join(folder, "no-start.json"), JSON.stringify({ scene: { rows: 1 } }));
      const start = { state: {} };
      writeFileSync(
        join(folder, "b-still.json"),
        JSON.stringify({ scene: { rows: 2 }, start, sequences: [[{ move: {}, refused: "no" }]] }),
      );
      expect(firstScene("bare", repository)).toEqual({ rows: 2 });
      writeFileSync(
        join(folder, "c-moves.json"),
        JSON.stringify({ scene: { rows: 3 }, start, sequences: [[{ move: {}, state: {} }]] }),
      );
      expect(firstScene("bare", repository)).toEqual({ rows: 3 });
      // The vector of the kind's cases opens before the tasks' vectors named before it.
      writeFileSync(
        join(folder, "cases.json"),
        JSON.stringify({ scene: { rows: 4 }, start, sequences: [[{ move: {}, state: {} }]] }),
      );
      expect(firstScene("bare", repository)).toEqual({ rows: 4 });
      expect(firstScene("line")).toEqual(
        vectorScenes("line").find((s) => s.name === "cases")?.scene,
      );
      rmSync(join(folder, "cases.json"));
      rmSync(join(folder, "b-still.json"));
      rmSync(join(folder, "c-moves.json"));
      expect(() => firstScene("bare", repository)).toThrow(
        "the kind bare has no scene vector with a start in kinds/bare/vectors/",
      );
    } finally {
      rmSync(repository, { recursive: true, force: true });
    }
  });

  test("lays its form where a person opens it, and none for the tests", () => {
    const scenes = [{ name: "a</script>", scene: {} }];
    const person = hostPage({ kind: "cells", widgets: "", scenes, form: true });
    expect(person).toContain('<form id="form">');
    expect(person).toContain("a\\u003c/script>");
    // The page's width first, a phone's as the other choice.
    expect(person).toContain(
      `<select name="width"><option value="${PAGE_WIDTH}">${PAGE_WIDTH} px</option><option value="${PHONE_WIDTH}">${PHONE_WIDTH} px, a phone</option></select>`,
    );
    // A page as narrow as a phone offers its width once.
    expect(
      hostPage({ kind: "cells", widgets: "", scenes, form: true, width: PHONE_WIDTH }),
    ).toContain(
      `<select name="width"><option value="${PHONE_WIDTH}">${PHONE_WIDTH} px, a phone</option></select>`,
    );
    expect(hostPage({ kind: "cells", widgets: WIDGETS, scenes, form: false })).not.toContain(
      "<form",
    );
  });

  test("runs its own two scripts and look alone, and lets an iframe load from the widgets' origin alone", () => {
    const page = hostPage({ kind: "cells", widgets: WIDGETS, scenes: [], form: false });
    const csp = hostPolicy(WIDGETS);
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain(`frame-src ${WIDGETS};`);
    expect(hostPolicy("")).toContain("frame-src 'self';");
    // The page's own markup, cut by its exact tags: the reading of the messages and the host's
    // script, which run, and one look.
    const inner = (open: string, close: string) =>
      page
        .split(open)
        .slice(1)
        .map((s) => s.split(close)[0] ?? "");
    const scripts = inner("<script>", "</script>");
    const styles = inner("<style>", "</style>");
    expect(scripts).toHaveLength(2);
    expect(styles).toHaveLength(1);
    expect(scripts[0]).toContain("conformance");
    expect(csp).toContain(`script-src ${digest(scripts[0] ?? "")} ${digest(scripts[1] ?? "")};`);
    expect(csp).toContain(`style-src ${digest(styles[0] ?? "")};`);
  });

  test("waits for ready at least as long as the protocol lets a host", () => {
    expect(READY_AT_LEAST).toBe(5_000);
    expect(READY_WITHIN).toBeGreaterThanOrEqual(READY_AT_LEAST);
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
      expect(given.headers["content-security-policy"]).toBe(roguePolicy(rogue));
      expect(roguePolicy(rogue)).toBe(
        `default-src 'none'; script-src ${digest(rogue.script)}; base-uri 'none'; form-action 'none'`,
      );
    }
    expect(answer(WIDGETS, "/", "page", b).status).toBe(404);
    expect(answer(HOST, "/cells.html", "page", b).status).toBe(404);
    expect(answer(OUTSIDE, "/conformance/silent.html", "page", b).status).toBe(404);
  });

  test("serve spec's documents beside one another, and the neighbour of the tests' own", () => {
    const names = readdirSync(
      new URL("../widget-protocol/conformance/documents/", import.meta.url),
    );
    expect([...specDocuments.keys()]).toEqual(names.sort().map((name) => `/conformance/${name}`));
    expect([...rogues.keys()]).toEqual([...specDocuments.keys(), NEIGHBOUR, FAILING]);
    // Where spec's documents navigate: beside them, and outside the widgets' domain.
    expect(INSIDE_TARGET).toBe(`${WIDGETS}/conformance/landing.html?carried=moves`);
    expect(specDocuments.get("/conformance/inside.html")?.script).toContain(
      '"landing.html?carried=moves"',
    );
    expect(specDocuments.get("/conformance/outside.html")?.script).toContain(`"${OUTSIDE}/`);
    // Every case of the host's side opens one of them.
    for (const c of cases("host")) {
      expect(specDocuments.has(`/conformance/${c.document}.html`)).toBe(true);
    }
  });

  test("take the one script of a document, and refuse a document of another number", () => {
    expect(scriptIn("<p></p><script>a()</script>")).toBe("a()");
    expect(scriptIn("<script></script>")).toBe("");
    expect(scriptIn("<SCRIPT>a()</SCRIPT >")).toBe("a()");
    expect(() => scriptIn("<script>a()</script><Script>b()</Script>")).toThrow(/one script/);
    expect(() => scriptIn("<p></p>")).toThrow(/one script/);
    expect(() => scriptIn("<script>a()</script><script>b()</script>")).toThrow(/one script/);
    expect(() => scriptIn('<script>a()</script><script src="b.js"></script>')).toThrow(
      /one script/,
    );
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

describe("a touch on a part", () => {
  test("lands on the centre of its box, or within the largest polygon of its outline", () => {
    const box = { x: 10, y: 20, width: 40, height: 30 };
    expect(pointIn(box)).toEqual({ x: 30, y: 35 });
    const top = [
      { x: 10, y: 20 },
      { x: 30, y: 20 },
      { x: 20, y: 30 },
    ];
    const front = [
      { x: 10, y: 30 },
      { x: 40, y: 30 },
      { x: 40, y: 50 },
      { x: 10, y: 50 },
    ];
    const at = pointIn({ ...box, outline: [top, front] });
    expect(at.x).toBeCloseTo(25);
    expect(at.y).toBeCloseTo(40);
    expect(pointIn({ ...box, outline: [] })).toEqual({ x: 30, y: 35 });
    expect(() => pointIn(undefined)).toThrow("the widget reports no such part");
  });

  test("lands within a polygon not convex, whose centroid lies outside it", () => {
    // A C open to the right: its centroid lies in the opening, left of which its back stands.
    const c = [
      { x: 0, y: 0 },
      { x: 30, y: 0 },
      { x: 30, y: 10 },
      { x: 10, y: 10 },
      { x: 10, y: 20 },
      { x: 30, y: 20 },
      { x: 30, y: 30 },
      { x: 0, y: 30 },
    ];
    const at = pointIn({ x: 0, y: 0, width: 30, height: 30, outline: [c] });
    expect(at.y).toBeCloseTo(15);
    expect(at.x).toBeCloseTo(5);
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
  const conformed = (session: Session) => conform(session, check);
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
      conformed({
        document: "cells.html",
        sent: [init, call],
        received: [ready, state(1), parts(1, 1), state(2), parts(2, 0), done],
      }),
    ).toEqual([]);
  });

  test("names a message the schemas refuse, an answer to nothing, and a wrong answer", () => {
    expect(
      conformed({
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
      conformed({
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

  test("takes a part's outline the protocol takes, and names one its schema refuses or that leaves its box", () => {
    const outlined = (outline: unknown): Kept => ({
      jsonrpc: "2.0",
      method: "parts",
      params: {
        version: 0,
        parts: [
          {
            id: "A1",
            label: "A1",
            box: { x: 0, y: 0, width: 10, height: 10 },
            outline,
            changed: 0,
          },
        ],
      },
    });
    const spec = (name: string): Kept =>
      parse(
        readFileSync(
          new URL(`../widget-protocol/examples/to-host/${name}.yaml`, import.meta.url),
          "utf8",
        ),
      );
    const corners = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 0, y: 10 },
    ];
    expect(
      conformed({
        document: "cells.html",
        sent: [init],
        received: [ready, spec("valid/parts-notification-3"), outlined([corners])],
      }),
    ).toEqual([]);
    expect(
      conformed({
        document: "cells.html",
        sent: [init],
        received: [
          ready,
          spec("invalid/parts-notification-4"),
          spec("invalid/parts-notification-5"),
          outlined([corners.map(({ x, y }) => ({ x: x + 1, y }))]),
        ],
      }),
    ).toEqual([
      expect.stringMatching(
        /^message 1 \(parts\) fails the schema: .*minItems at #\/params\/parts\/0\/outline\/0/,
      ),
      expect.stringMatching(
        /^message 2 \(parts\) fails the schema: .*unevaluatedProperties at #\/params\/parts\/0\/outline\/0\/2/,
      ),
      "message 3 (parts): part A1: polygon 0 of its outline leaves its box",
    ]);
  });

  test("names a message before ready, and a request never answered while the host kept the widget", () => {
    expect(
      conformed({ document: "cells.html", sent: [init, call], received: [state(1), ready] }),
    ).toEqual(["message 0 (state) comes before ready", "call 2 is never answered"]);
    expect(
      conformed({ document: "cells.html", ended: "closed", sent: [init, call], received: [ready] }),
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
      conformed({
        document: "dice.html",
        sent: [init, peek],
        received: [ready, refused("changed-state")],
      }),
    ).toEqual(["message 1 (answer to 2): the handle peek was refused for changing the state"]);
    expect(
      conformed({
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
      error: { code: -32001, message: "no", data: { protocol: "1.1" } },
    };
    expect(conformed({ document: "cells.html", sent: [init], received: [error] })).toEqual([]);
  });

  test("takes an answer to each request of an ID the host sent twice, in the order sent", () => {
    const again = { ...call, id: 1 };
    const done = { ...example("done-response"), id: 1, result: { outcome: "done", version: 0 } };
    expect(
      conformed({ document: "cells.html", sent: [init, again], received: [ready, done] }),
    ).toEqual([]);
    expect(conformed({ document: "cells.html", sent: [init, again], received: [ready] })).toEqual([
      "call 1 is never answered",
    ]);
    expect(
      conformed({ document: "cells.html", sent: [init, again], received: [ready, done, done] }),
    ).toEqual(["message 2 (answer to 1) answers no request the host sent"]);
  });
});

describe("the reading of a widget's messages as they come", () => {
  const init = { jsonrpc: "2.0", id: 1, method: "init", params: {} };
  const ready = { ...example("ready-response"), id: 1 };

  test("fails the widget at a message its schema or its order refuses, and at nothing else", () => {
    const reading = new Conformance(check);
    reading.sent(init);
    expect(reading.received({ jsonrpc: "2.0", method: "size", params: { version: 0 } })).toEqual([
      { text: expect.stringMatching(/^message 0 \(size\) fails the schema/), fails: true },
    ]);
    expect(reading.received({ ...example("size-notification") })).toEqual([
      { text: "message 1 (size) comes before ready", fails: true },
    ]);
    expect(reading.received({ ...ready, id: 3 })).toEqual([
      { text: "message 2 (answer to 3) answers no request the host sent", fails: true },
    ]);
    expect(reading.received(ready)).toEqual([]);
    // A version the runner holds the widget to, which the host does not fail it at.
    const state = example("state-notification");
    expect(reading.received({ ...state, params: { ...state.params, version: 5 } })).toEqual([
      { text: "message 4 (state) is version 5 after version 0", fails: false },
    ]);
    expect(reading.received("no object")).toEqual([
      {
        text: expect.stringMatching(/^message 5 \(answer to undefined\) fails the schema/),
        fails: true,
      },
    ]);
  });

  test("takes an error with an ID of null for the answer to a request whose ID cannot be read", () => {
    const unreadable = { jsonrpc: "2.0", id: { of: 8 }, method: "init" };
    const error = (id: unknown) => ({
      jsonrpc: "2.0",
      id,
      error: { code: -32600, message: "unreadable" },
    });
    expect(
      conform(
        {
          document: "cells.html",
          sent: [{ jsonrpc: "1.0", id: 7, method: "init" }, unreadable, "not an object"],
          received: [error(7), error(null)],
        },
        check,
      ),
    ).toEqual([]);
    expect(conform({ document: "cells.html", sent: [], received: [error(null)] }, check)).toEqual([
      "message 0 (answer to null) answers no request the host sent",
    ]);
    expect(conform({ document: "cells.html", sent: [unreadable], received: [] }, check)).toEqual([
      "init of an unreadable ID is never answered",
    ]);
  });
});

describe("spec's conformance tests", () => {
  test("are cases its schema takes, the host's each naming a document", () => {
    expect(cases("host").length).toBeGreaterThan(0);
    expect(cases("widget").length).toBeGreaterThan(0);
    for (const { name, ...given } of [...cases("host"), ...cases("widget")]) {
      expect(caseErrors(given), name).toEqual([]);
    }
    expect(caseErrors({ side: "host", title: "No document.", must: ["Nothing."] })).not.toEqual([]);
  });

  test("speak to a bundle in its own version a case's init marked scene of its major one, and run no case of a later minor one", () => {
    const init = (protocol: unknown, scene = true) => ({
      over: "port" as const,
      from: "parent" as const,
      scene,
      message: { jsonrpc: "2.0", id: 1, method: "init", params: { protocol, seed: "1" } },
    });
    const connect = { over: "window" as const, from: "parent" as const, message: {} };
    const unreadable = { over: "port" as const, from: "parent" as const, message: "init" };
    const steps = [
      connect,
      init("1.0"),
      init("1.1"),
      init("1.0", false),
      init("2.0"),
      init("0.3"),
      init(1),
      unreadable,
    ];
    expect(spokenIn(steps, "1.1")).toEqual([
      connect,
      init("1.1"),
      init("1.1"),
      init("1.0", false),
      init("2.0"),
      init("0.3"),
      init(1),
      unreadable,
    ]);
    expect(spokenIn([init("10.0"), init("1.x"), init("0.1")], "1.1")).toEqual([
      init("10.0"),
      init("1.x"),
      init("0.1"),
    ]);
    expect(spokenIn([init("2.3")], "2.10")).toEqual([init("2.10")]);
    expect(spokenIn([init("1.0"), init("1.2")], "1.1")).toBeUndefined();
    expect(spokenIn([init("2.10")], "2.9")).toBeUndefined();
    expect(spokenIn([init("1.2", false)], "1.1")).toEqual([init("1.2", false)]);
    // Every widget case of the copy that runs is then one a widget of this version answers as
    // written; one of a later minor version is skipped by the engines' file.
    for (const { name, steps: written = [] } of cases("widget")) {
      const versions = (spokenIn(written, protocolVersion) ?? [])
        .map((step) => (step.message as { params?: { protocol?: unknown } }).params?.protocol)
        .filter(
          (named) =>
            typeof named === "string" && named.startsWith(`${protocolVersion.split(".")[0]}.`),
        );
      expect(new Set(versions), name).toEqual(
        new Set(versions.length > 0 ? [protocolVersion] : []),
      );
    }
  });

  test("read the widget's answers as a case lists them", () => {
    expect(
      answersOf([
        { jsonrpc: "2.0", id: 1, result: { protocol: "1.1" } },
        { jsonrpc: "2.0", method: "parts", params: {} },
        { jsonrpc: "2.0", id: 2, result: { outcome: "stale", version: 0 } },
        { jsonrpc: "2.0", id: null, error: { code: -32600, message: "no" } },
      ]),
    ).toEqual([
      { id: 1, outcome: "ready" },
      { id: 2, outcome: "stale" },
      { id: null, error: -32600 },
    ]);
  });
});

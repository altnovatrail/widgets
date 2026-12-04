// The widget's end of the channel: connect taken only from the parent and only once, its first
// port alone; and the shell over a real MessageChannel, as a host opens it.
import { describe, expect, test } from "vitest";
import type { Kind } from "../cores/kind.ts";
import { listen, type Port, type WidgetWindow, type WindowMessage } from "./channel.ts";
import { startWidget } from "./index.ts";
import { protocolVersion } from "./protocol.ts";

// A window whose listeners the test calls, as the browser calls them with a posted message.
function frame() {
  const parent = { name: "parent" };
  const listeners = new Set<(event: WindowMessage) => void>();
  const window: WidgetWindow = {
    parent,
    addEventListener: (_, listener) => listeners.add(listener),
    removeEventListener: (_, listener) => listeners.delete(listener),
  };
  const post = (source: unknown, data: unknown, ports: readonly Port[] = []) => {
    for (const listener of [...listeners]) listener({ source, data, ports });
  };
  return { window, parent, listeners, post };
}

const port = (name: string): Port & { name: string } => ({
  name,
  postMessage() {},
  addEventListener() {},
  start() {},
  close() {},
});

const connect = { jsonrpc: "2.0", method: "connect" };

describe("connect", () => {
  test("from another window is not taken, nor anything from the parent but connect with a port", () => {
    const { window, parent, listeners, post } = frame();
    const taken: Port[] = [];
    listen(window, (p) => taken.push(p));
    post({ name: "another widget" }, connect, [port("another's")]);
    post(window, connect, [port("its own")]);
    post(parent, { jsonrpc: "2.0", method: "init" }, [port("init")]);
    post(parent, { ...connect, params: {} }, [port("with params")]);
    post(parent, connect, []);
    post(parent, "connect", [port("text")]);
    expect(taken).toEqual([]);
    expect(listeners.size).toBe(1);
  });

  test("from the parent is taken once, its first port alone, and the window is no longer heard", () => {
    const { window, parent, listeners, post } = frame();
    const taken: Port[] = [];
    listen(window, (p) => taken.push(p));
    post(parent, connect, [port("first"), port("second")]);
    post(parent, connect, [port("again")]);
    expect(taken.map((p) => (p as Port & { name: string }).name)).toEqual(["first"]);
    expect(listeners.size).toBe(0);
  });
});

describe("a widget started in its window", () => {
  test("answers init over the port its parent passed", async () => {
    const { window, parent, post } = frame();
    const counter: Kind<null, { n: number }, { add: number }> = {
      limit: 1,
      workLimit: 1,
      read: () => ({ ok: true, scene: null }),
      start: () => ({ n: 0 }),
      play: () => ({ ok: false, reason: "no" }),
      moves: () => [],
      hasGoal: () => false,
      meets: () => false,
    };
    startWidget(window, {
      name: "counter",
      version: "1.0",
      rules: counter,
      drawing: () => ({
        start() {},
        show() {},
        settings() {},
        parts: () => [],
        size: () => ({ width: 300, height: 200 }),
        highlight() {},
        clear() {},
      }),
    });
    const channel = new MessageChannel();
    // Node types its ports apart from the DOM's, which the shell's program holds to Port.
    post(parent, connect, [channel.port2 as unknown as Port]);
    const answer = new Promise<unknown>((resolve) => {
      channel.port1.addEventListener("message", (event) => resolve((event as MessageEvent).data), {
        once: true,
      });
    });
    channel.port1.start();
    channel.port1.postMessage({
      jsonrpc: "2.0",
      id: 1,
      method: "init",
      params: {
        protocol: protocolVersion,
        scene: {},
        mode: "child",
        seed: "0",
        language: "en",
        theme: "dark",
        reduced_motion: true,
      },
    });
    await expect(answer).resolves.toEqual({
      jsonrpc: "2.0",
      id: 1,
      result: {
        protocol: protocolVersion,
        kind: "counter",
        kind_version: "1.0",
        version: 0,
        parts: [],
        size: { width: 300, height: 200 },
      },
    });
    channel.port1.close();
  });
});

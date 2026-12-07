// What the test host holds every widget's messages to: each by the protocol's schemas — the
// answer to a request by the definitions of that request's answers —, and the versions as the
// protocol has them. A message the widget sends carries the state's version: ready its first,
// each state the one after the last, and every other message the version now; a part never
// changed at a version the widget has not reached, and its outline's polygons within its box, each
// of an area above 0 and overlapping no other. A show handle refused for changing the state
// keeps the protocol, since the shell put the state back, but it is the kind's failure: its class
// promised that it would leave the state. The reason is the shell's: a kind that refused with it
// by its own code would break the promise of the shell's words, and is named the same.
//
// The same reading runs twice: in the host's page as each message comes, by the shell's reader of
// the schemas, where a message that fails its schema or its order fails the widget; and in Node
// after each test, by Ajv, over every message of every opening. It imports nothing that needs
// Node, since the page carries it.

import type { Part } from "../shell/messages.ts";
import { refusals } from "../shell/refusals.ts";
import { outlineProblems } from "./outline.ts";

/** A message as the host keeps it. */
export interface Kept {
  readonly jsonrpc?: string;
  readonly method?: string;
  readonly id?: unknown;
  readonly params?: { readonly moving?: boolean } & Record<string, unknown>;
  readonly result?: Record<string, unknown>;
  readonly error?: { readonly code: number; readonly message: string; readonly data?: unknown };
}

/** One opening of a widget: the document, what the host sent and what it received. */
export interface Session {
  readonly document: string;
  /** Why the host gave the widget up — failed or closed —, absent while it keeps it. */
  readonly ended?: string;
  readonly sent: readonly unknown[];
  readonly received: readonly unknown[];
}

/**
 * The errors of a value against a schema of the protocol, the envelope or the messages the host
 * receives, at a definition of it or at its root, each `<keyword> at #<JSON Pointer>`; none where
 * it passes. A place is closed: it takes no member it does not evaluate.
 */
export type Check = (
  schema: "envelope" | "to-host",
  definition: string | undefined,
  value: unknown,
) => readonly string[];

/** What breaks a message: `fails` where the host fails the widget at it, as the protocol has it. */
export interface Problem {
  readonly text: string;
  readonly fails: boolean;
}

// The answers each request of the host may get, besides an error of JSON-RPC.
const answers: Readonly<Record<string, readonly string[]>> = {
  init: ["ready_response"],
  call: ["done_response", "refused_response", "stale_response"],
};

// The notifications the widget sends, each read by its own definition, so that a problem is named
// by the member that breaks it rather than by every branch of the root.
const notifications = new Set(["state", "parts", "size", "failed"]);

const record = (value: unknown): Kept =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Kept) : {};

/**
 * The reading of one opening, a message at a time: each request the host sends, then each message
 * the widget sends, with what breaks it.
 */
export class Conformance {
  readonly #check: Check;
  // The requests not yet answered, by their IDs, and those whose ID cannot be read, which the
  // widget answers with an ID of null, in the order they were sent. The host chooses its IDs and
  // the protocol does not make them unique, so the requests of one ID wait in the order they were
  // sent, which is the order the widget answers them in.
  readonly #asked = new Map<unknown, Kept[]>();
  readonly #unreadable: Kept[] = [];
  #version: number | undefined;
  #index = 0;

  constructor(check: Check) {
    this.#check = check;
  }

  /** A message the host sent over the widget's port. */
  sent(message: unknown): void {
    const kept = record(message);
    if (!("id" in kept)) return;
    if (this.#check("envelope", "rpc_id", kept.id).length > 0) this.#unreadable.push(kept);
    else this.#asked.set(kept.id, [...(this.#asked.get(kept.id) ?? []), kept]);
  }

  /** A message the widget sent over its port, and what breaks it. */
  received(message: unknown): Problem[] {
    const kept = record(message);
    const at = `message ${this.#index} (${kept.method ?? `answer to ${String(kept.id)}`})`;
    this.#index += 1;
    const fail = (text: string): Problem[] => [{ text: `${at} ${text}`, fails: true }];
    const definition =
      kept.method !== undefined && notifications.has(kept.method)
        ? `${kept.method}_notification`
        : undefined;
    const errors = this.#check("to-host", definition, message);
    if (errors.length > 0) return fail(`fails the schema: ${[...new Set(errors)].join(", ")}`);
    if (this.#version === undefined && kept.method !== undefined) return fail("comes before ready");
    const problems: Problem[] = [];
    let answering: string | undefined;
    if (kept.method === undefined) {
      const request = this.#answered(kept);
      if (request === undefined) return fail("answers no request the host sent");
      const method = request.method ?? "";
      const fits = [
        this.#check("envelope", "rpc_error", message),
        ...(answers[method] ?? []).map((answer) => this.#check("to-host", answer, message)),
      ].some((found) => found.length === 0);
      if (!fits) return fail(`is no answer to ${method}`);
      answering = method;
      if (kept.result?.outcome === "refused" && kept.result.reason === refusals.changedState) {
        const handle = String(request.params?.handle);
        problems.push({
          text: `${at}: the handle ${handle} was refused for changing the state`,
          fails: false,
        });
      }
    }
    const said = (kept.params ?? kept.result)?.version;
    if (typeof said !== "number") return problems;
    const runner = (text: string) => problems.push({ text, fails: false });
    if (kept.method === "state") {
      if (this.#version !== undefined && said !== this.#version + 1) {
        runner(`${at} is version ${said} after version ${this.#version}`);
      }
      this.#version = said;
    } else if (answering === "init") {
      this.#version = said;
    } else if (said !== this.#version) {
      runner(`${at} says version ${said} at version ${this.#version}`);
    }
    const parts = (kept.params?.parts ?? kept.result?.parts) as readonly Part[] | undefined;
    for (const part of parts ?? []) {
      if (part.changed > said) runner(`${at}: part ${part.id} changed at ${part.changed}`);
      for (const problem of outlineProblems(part.id, part.box, part.outline ?? [])) {
        runner(`${at}: ${problem}`);
      }
    }
    return problems;
  }

  /** The requests the widget has not answered. */
  unanswered(): string[] {
    return [
      ...[...this.#asked].flatMap(([id, requests]) =>
        requests.map((request) => `${request.method ?? ""} ${String(id)}`),
      ),
      ...this.#unreadable.map((request) => `${request.method ?? ""} of an unreadable ID`),
    ].map((request) => `${request} is never answered`);
  }

  // The request an answer answers, taken off those that wait: by its ID, or, an error with an ID
  // of null, the first request whose ID could not be read.
  #answered(answer: Kept): Kept | undefined {
    if (answer.id === null && answer.error !== undefined) return this.#unreadable.shift();
    const waiting = this.#asked.get(answer.id);
    const request = waiting?.shift();
    if (waiting?.length === 0) this.#asked.delete(answer.id);
    return request;
  }
}

/** What breaks the protocol in what a widget sent in one opening; nothing where it keeps it. */
export function conform(session: Session, check: Check): string[] {
  const reading = new Conformance(check);
  for (const message of session.sent) reading.sent(message);
  const problems = session.received.flatMap((message) =>
    reading.received(message).map((problem) => problem.text),
  );
  // A widget answers every request while the host keeps it; one the host gave up is no longer asked.
  if (session.ended === undefined) problems.push(...reading.unanswered());
  return problems;
}

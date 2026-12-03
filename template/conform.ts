// What the test host holds every widget's messages to: each by the protocol's schemas — the
// answer to a request by the definitions of that request's answers —, and the versions as the
// protocol has them. A message the widget sends carries the state's version: ready its first,
// each state the one after the last, and every other message the version now; a part never
// changed at a version the widget has not reached. A show handle refused for changing the state
// keeps the protocol, since the shell put the state back, but it is the kind's failure: its class
// promised that it would leave the state. The reason is the shell's: a kind that refused with it
// by its own code would break the promise of the shell's words, and is named the same.

import { readFileSync } from "node:fs";
import { Ajv2020, type ValidateFunction } from "ajv/dist/2020.js";
import { refusals } from "../shell/refusals.ts";
import type { Kept, Session } from "./host.ts";

const read = (stem: string): { $id: string } =>
  JSON.parse(
    readFileSync(
      new URL(`../widget-protocol/schemas/${stem}.schema.json`, import.meta.url),
      "utf8",
    ),
  );

const schemas = ["envelope", "common", "to-widget", "to-host"].map(read);
const toHost = schemas[3]?.$id as string;
const envelope = schemas[0]?.$id as string;

// The schemas are spec's, which spec's own checks hold strictly; here they only read the messages.
const ajv = new Ajv2020({ strict: false, allErrors: true });
for (const schema of schemas) ajv.addSchema(schema);

const by = (ref: string): ValidateFunction => ajv.compile({ $ref: ref });
const anyMessage = by(toHost);
const error = by(`${envelope}#/$defs/rpc_error`);
// The answers each request of the host may get, besides an error of JSON-RPC.
const answers: Readonly<Record<string, readonly ValidateFunction[]>> = {
  init: [by(`${toHost}#/$defs/ready_response`)],
  call: ["done", "refused", "stale"].map((outcome) => by(`${toHost}#/$defs/${outcome}_response`)),
};

// The notifications the widget sends, each by its own definition, so that a problem is named by
// the member that breaks it rather than by every branch of the root.
const notifications: Readonly<Record<string, ValidateFunction>> = Object.fromEntries(
  ["state", "parts", "size", "failed"].map((method) => [
    method,
    by(`${toHost}#/$defs/${method}_notification`),
  ]),
);

const errorsOf = (validate: ValidateFunction): string =>
  [...new Set((validate.errors ?? []).map((e) => `${e.keyword} at #${e.instancePath}`))].join(", ");

/** What breaks the protocol in what a widget sent in one opening; nothing where it keeps it. */
export function conform(session: Session): string[] {
  const problems: string[] = [];
  const asked = new Map(
    session.sent.filter((m) => m.id !== undefined).map((m) => [m.id, m] as const),
  );
  let version: number | undefined;
  session.received.forEach((message: Kept, index) => {
    const at = `message ${index} (${message.method ?? `answer to ${String(message.id)}`})`;
    const notification = message.method === undefined ? undefined : notifications[message.method];
    const valid = notification ?? anyMessage;
    if (!valid(message)) {
      problems.push(`${at} fails the schema: ${errorsOf(valid)}`);
      return;
    }
    if (version === undefined && message.method !== undefined) {
      problems.push(`${at} comes before ready`);
      return;
    }
    let answering: string | undefined;
    if (message.method === undefined) {
      const request = asked.get(message.id ?? null);
      if (request === undefined) {
        problems.push(`${at} answers no request the host sent`);
        return;
      }
      asked.delete(message.id ?? null);
      const method = request.method ?? "";
      const fits = [error, ...(answers[method] ?? [])].some((validate) => validate(message));
      if (!fits) {
        problems.push(`${at} is no answer to ${method}`);
        return;
      }
      answering = method;
      if (
        message.result?.outcome === "refused" &&
        message.result.reason === refusals.changedState
      ) {
        problems.push(
          `${at}: the handle ${String(request.params?.handle)} was refused for changing the state`,
        );
      }
    }
    const said = (message.params ?? message.result)?.version;
    if (typeof said !== "number") return;
    if (message.method === "state") {
      if (version !== undefined && said !== version + 1) {
        problems.push(`${at} is version ${said} after version ${version}`);
      }
      version = said;
    } else if (answering === "init") {
      version = said;
    } else if (said !== version) {
      problems.push(`${at} says version ${said} at version ${version}`);
    }
    const parts = (message.params?.parts ?? message.result?.parts) as
      | readonly { readonly id: string; readonly changed: number }[]
      | undefined;
    for (const part of parts ?? []) {
      if (part.changed > said) problems.push(`${at}: part ${part.id} changed at ${part.changed}`);
    }
  });
  // A widget answers every request while the host keeps it; one the host gave up is no longer asked.
  if (session.ended === undefined) {
    for (const [id, request] of asked) {
      problems.push(`${request.method ?? ""} ${String(id)} is never answered`);
    }
  }
  return problems;
}

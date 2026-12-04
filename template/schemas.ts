// The protocol's schemas as the test host reads them in Node, by Ajv: a validator other than the
// shell's own reader, which the host's page runs, so that a fault of that reader in what it lets
// through is not the fault of the check after each test too.

import { readFileSync } from "node:fs";
import { Ajv2020, type ValidateFunction } from "ajv/dist/2020.js";
import type { Check } from "./conform.ts";

const read = (stem: string): { $id: string } =>
  JSON.parse(
    readFileSync(
      new URL(`../widget-protocol/schemas/${stem}.schema.json`, import.meta.url),
      "utf8",
    ),
  );

const schemas = ["envelope", "common", "to-widget", "to-host", "conformance-case"].map(read);
const ids: Readonly<Record<string, string>> = Object.fromEntries(
  schemas.map((schema) => [
    schema.$id.slice(schema.$id.lastIndexOf("/") + 1).replace(/\.schema\.json$/, ""),
    schema.$id,
  ]),
);

// The schemas are spec's, which spec's own checks hold strictly; here they only read the messages.
const ajv = new Ajv2020({ strict: false, allErrors: true });
for (const schema of schemas) ajv.addSchema(schema);

const compiled = new Map<string, ValidateFunction>();

/** The place a schema of the protocol names: its root, or a definition of it, closed. */
function validator(schema: string, definition: string | undefined): ValidateFunction {
  const ref = `${ids[schema]}${definition === undefined ? "" : `#/$defs/${definition}`}`;
  let validate = compiled.get(ref);
  if (validate === undefined) {
    validate = ajv.compile({ $ref: ref, unevaluatedProperties: false });
    compiled.set(ref, validate);
  }
  return validate;
}

/** The errors of a value against a place of the protocol's schemas, by Ajv. */
export const check: Check = (schema, definition, value) => {
  const validate = validator(schema, definition);
  if (validate(value)) return [];
  return (validate.errors ?? []).map((e) => `${e.keyword} at #${e.instancePath}`);
};

/** The errors of a case of spec's conformance tests against its schema. */
export function caseErrors(value: unknown): readonly string[] {
  const validate = validator("conformance-case", undefined);
  if (validate(value)) return [];
  return (validate.errors ?? []).map((e) => `${e.keyword} at #${e.instancePath}`);
}

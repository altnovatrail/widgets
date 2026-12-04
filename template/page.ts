// The second script of the test host's page: the reading of a widget's messages, by the shell's
// own reader of the protocol's schemas, the one that runs under a CSP that compiles no code from
// text. The page's own script, plain JavaScript, starts a reading for each opening.

import { envelopeRef, schemas, toHostRef } from "../shell/protocol.ts";
import { type Check, Conformance } from "./conform.ts";

const check: Check = (schema, definition, value) => {
  const root = schema === "envelope" ? envelopeRef : toHostRef("").slice(0, -"#/$defs/".length);
  const ref = definition === undefined ? root : `${root}#/$defs/${definition}`;
  return schemas.errors(ref, value, true);
};

(globalThis as { conformance?: () => Conformance }).conformance = () => new Conformance(check);

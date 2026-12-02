// The protocol's schemas as the shell reads them on the device, and the rule of its versions.

import { protocolVersion } from "../protocol/messages.js";
import common from "../protocol/schemas/common.schema.json" with { type: "json" };
import envelope from "../protocol/schemas/envelope.schema.json" with { type: "json" };
import toHost from "../protocol/schemas/to-host.schema.json" with { type: "json" };
import toWidget from "../protocol/schemas/to-widget.schema.json" with { type: "json" };
import { Schemas } from "./schema.js";

export { protocolVersion };

/** The draft's four schemas, read by their $id. */
export const schemas = new Schemas([envelope, common, toWidget, toHost]);

/** The place of the envelope of every message, which the shell checks first. */
export const envelopeRef = envelope.$id;

/** The place of a message the widget receives, by its definition's name. */
export function toWidgetRef(definition: string): string {
  return `${toWidget.$id}#/$defs/${definition}`;
}

/** The place of a message the widget sends, by its definition's name. */
export function toHostRef(definition: string): string {
  return `${toHost.$id}#/$defs/${definition}`;
}

/**
 * Whether a side of protocol version `own` takes one of version `theirs`, both MAJOR.MINOR: the
 * same major version, and while that is 0, a draft, the same minor version too.
 */
export function takes(own: string, theirs: string): boolean {
  const [ownMajor] = own.split(".");
  const [theirMajor] = theirs.split(".");
  return ownMajor === "0" ? own === theirs : ownMajor === theirMajor;
}

// The protocol's schemas as the shell reads them on the device, and the rule of its versions.

import common from "../widget-protocol/schemas/common.schema.json" with { type: "json" };
import envelope from "../widget-protocol/schemas/envelope.schema.json" with { type: "json" };
import toHost from "../widget-protocol/schemas/to-host.schema.json" with { type: "json" };
import toWidget from "../widget-protocol/schemas/to-widget.schema.json" with { type: "json" };
import { protocolVersion } from "./messages.js";
import { Schemas } from "./schema.js";

export { protocolVersion };

/** The four schemas of spec's messages, read by their $id. */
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
 * Whether the widget, of protocol version `own`, takes an init of version `theirs`, both
 * MAJOR.MINOR: its own version alone. A host speaks to a bundle in the bundle's version, so another
 * minor version is a host that misread the bundle's file as surely as another major one.
 */
export function takes(own: string, theirs: string): boolean {
  return own === theirs;
}

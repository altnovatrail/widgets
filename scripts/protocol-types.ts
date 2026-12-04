// The TypeScript types of the widget protocol, written from spec's JSON Schemas of its messages in
// widget-protocol/schemas/: a type for each definition under $defs, named by it in PascalCase, and
// one for each schema whose root is a message. It reads only the keywords those schemas use, and
// refuses any other, so that a schema it cannot type fails the test that writes shell/messages.ts
// instead of typing it
// wrongly. The keywords that narrow a value but not its shape — a pattern, a bound, a count — narrow
// no type: the schemas still check them.

type Node = { readonly [keyword: string]: unknown };

/** A schema file of the protocol: its file name, `<stem>.schema.json`, and its JSON. */
export type SchemaFile = { readonly file: string; readonly schema: Node };

const shapeless = new Set([
  ...["$schema", "$id", "$defs", "$comment", "title", "description", "examples", "default"],
  ...["pattern", "minLength", "maxLength", "minimum", "maximum", "exclusiveMinimum"],
  ...["exclusiveMaximum", "minItems", "maxItems", "uniqueItems", "minProperties"],
  ...["maxProperties", "propertyNames", "unevaluatedProperties", "dependentRequired"],
]);
const shaping = new Set([
  ...["$ref", "const", "enum", "type", "oneOf", "not", "properties", "required"],
  ...["additionalProperties", "items"],
]);
const primitives: Record<string, string> = {
  string: "string",
  integer: "number",
  number: "number",
  boolean: "boolean",
  null: "null",
};

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const pascal = (name: string): string =>
  name
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
const doc = (s: Node, indent: string): string =>
  typeof s.description === "string"
    ? `${indent}/** ${s.description.replaceAll("*/", "*\\/")} */\n`
    : "";
const requiredOf = (s: Node): string[] => (Array.isArray(s.required) ? s.required : []);
// A subschema that holds only `required`: a branch of oneOf or a `not` that says which members an
// object has, not what they are.
const onlyRequired = (s: unknown): s is Node =>
  isNode(s) && Array.isArray(s.required) && Object.keys(s).length === 1;

// Where a reference is read: the definitions of every schema by its file name, and the file the
// reference stands in.
type Context = { readonly defs: ReadonlyMap<string, Node>; readonly file: string };
let context: Context = { defs: new Map(), file: "" };

function typeOf(s: Node, path: string, indent: string): string {
  for (const key of Object.keys(s)) {
    if (!shapeless.has(key) && !shaping.has(key)) {
      throw new Error(`${path}: the keyword ${key} has no type here`);
    }
  }
  if (typeof s.$ref === "string") {
    if (Object.keys(s).some((key) => shaping.has(key) && key !== "$ref")) {
      throw new Error(`${path}: $ref beside a keyword that shapes`);
    }
    const ref = /^([a-z-]+\.schema\.json)?#\/\$defs\/([a-z0-9_]+)$/.exec(s.$ref);
    const defs = context.defs.get(ref?.[1] ?? context.file);
    if (ref?.[2] === undefined || defs?.[ref[2]] === undefined) {
      throw new Error(`${path}: $ref to no definition, ${s.$ref}`);
    }
    return pascal(ref[2]);
  }
  if ("const" in s) {
    return JSON.stringify(s.const);
  }
  if (Array.isArray(s.enum) && s.enum.length > 0) {
    return s.enum.map((value) => JSON.stringify(value)).join(" | ");
  }
  const branches = Array.isArray(s.oneOf) ? (s.oneOf as unknown[]) : [];
  if (branches.length > 0 && !branches.every(onlyRequired)) {
    if ("properties" in s || "required" in s || "not" in s || "additionalProperties" in s) {
      throw new Error(`${path}: members beside oneOf of whole branches`);
    }
    return branches
      .map((branch, i) => typeOf(branch as Node, `${path}/oneOf/${i}`, indent))
      .join(" | ");
  }
  if (s.type === "object") {
    return objectOf(s, path, indent);
  }
  if ("not" in s || "properties" in s || "required" in s || "oneOf" in s) {
    throw new Error(`${path}: a keyword of an object outside one`);
  }
  if (s.type === "array" && isNode(s.items)) {
    const item = typeOf(s.items, `${path}/items`, indent);
    return /^[A-Za-z]+$/.test(item) ? `${item}[]` : `(${item})[]`;
  }
  const types = Array.isArray(s.type) ? s.type : [s.type];
  if (s.type !== undefined && types.every((t) => typeof t === "string" && t in primitives)) {
    return types.map((t) => primitives[t as string]).join(" | ");
  }
  if (Object.keys(s).every((key) => shapeless.has(key))) {
    return "Json";
  }
  throw new Error(`${path}: a shape with no type here`);
}

function objectOf(s: Node, path: string, indent: string): string {
  const properties = isNode(s.properties) ? s.properties : undefined;
  if (isNode(s.additionalProperties)) {
    if (properties !== undefined || "required" in s || "oneOf" in s || "not" in s) {
      throw new Error(`${path}: members beside additionalProperties`);
    }
    const value = typeOf(s.additionalProperties, `${path}/additionalProperties`, indent);
    return `{ [key: string]: ${value} }`;
  }
  if (properties === undefined) {
    if ("required" in s || "oneOf" in s || "not" in s) {
      throw new Error(`${path}: members named with none declared`);
    }
    return "{ [key: string]: Json }";
  }
  const required = new Set(requiredOf(s));
  const named = [
    ...required,
    ...[s.not, ...((s.oneOf ?? []) as unknown[])].flatMap((sub) =>
      isNode(sub) ? requiredOf(sub) : [],
    ),
  ];
  for (const name of named) {
    if (!(name in properties)) {
      throw new Error(`${path}: ${name} is required and not declared`);
    }
  }
  const inner = `${indent}  `;
  const members = Object.entries(properties).map(([name, child]) => {
    const optional = required.has(name) ? "" : "?";
    const type = typeOf(child as Node, `${path}/properties/${name}`, inner);
    return `${doc(child as Node, inner)}${inner}${name}${optional}: ${type};\n`;
  });
  let type = `{\n${members.join("")}${indent}}`;
  // Which members an object has, by oneOf of branches that only require: each branch requires its
  // own and has none of the members the other branches require. That holds only where a member of a
  // branch of several brings the others by dependentRequired, so that a branch is all its members or
  // none of them; otherwise an object with part of a branch passes oneOf, and the type would refuse it.
  const branches = Array.isArray(s.oneOf) ? (s.oneOf as Node[]) : [];
  if (branches.length > 0) {
    const tied = (s.dependentRequired ?? {}) as Record<string, string[]>;
    for (const branch of branches) {
      const own = requiredOf(branch);
      if (own.some((name) => own.some((other) => other !== name && !tied[name]?.includes(other)))) {
        throw new Error(`${path}: a branch of oneOf of members not tied by dependentRequired`);
      }
    }
    const all = new Set(branches.flatMap(requiredOf));
    const union = branches.map((branch) => {
      const own = new Set(requiredOf(branch));
      const never = [...all].filter((name) => !own.has(name)).map((name) => `${name}?: never`);
      return `{ ${[...[...own].map((name) => `${name}: unknown`), ...never].join("; ")} }`;
    });
    type = `${type} & (${union.join(" | ")})`;
  }
  if (s.not !== undefined) {
    if (!onlyRequired(s.not) || requiredOf(s.not).length !== 1) {
      throw new Error(`${path}: not of anything but one required member`);
    }
    type = `${type} & { ${requiredOf(s.not)
      .map((name) => `${name}?: never`)
      .join("; ")} }`;
  }
  return type;
}

const header = `// The types of the widget protocol's messages, written by scripts/protocol-types.ts from spec's
// schemas in widget-protocol/schemas/ — run \`just protocol-types\` after \`just widget-protocol\`;
// never edit this file by hand.

/** Any value of JSON: a kind's scene, move, state or event, by the kind's own schema. */
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
`;

/** The types of the protocol's schemas, as the text of a module of TypeScript. */
export function protocolTypes(files: readonly SchemaFile[]): string {
  const names = new Map<string, string>();
  const defs = new Map(files.map(({ file, schema }) => [file, (schema.$defs ?? {}) as Node]));
  const versions = new Set<string>();
  const out: string[] = [header];
  for (const { file, schema } of files) {
    const match = /\/widget-protocol\/([0-9]+\.[0-9]+)\/([a-z-]+)\.schema\.json$/.exec(
      String(schema.$id),
    );
    if (match?.[2] === undefined || `${match[2]}.schema.json` !== file) {
      throw new Error(`${file}: an $id that does not name the file, ${String(schema.$id)}`);
    }
    versions.add(match[1] as string);
    context = { defs, file };
    const own = Object.entries((schema.$defs ?? {}) as Record<string, Node>);
    const roots: [string, Node][] =
      schema.type === undefined && schema.oneOf === undefined ? [] : [[match[2], schema]];
    for (const [name, def] of [...roots, ...own]) {
      const type = pascal(name);
      const other = names.get(type);
      if (other !== undefined) {
        throw new Error(`${file}: the type ${type} is ${other}'s too`);
      }
      names.set(type, file);
      const at = def === schema ? file : `${file}#/$defs/${name}`;
      out.push(`\n${doc(def, "")}export type ${type} = ${typeOf(def, at, "")};\n`);
    }
  }
  if (versions.size !== 1) {
    throw new Error(`the schemas name ${versions.size} versions of the protocol, not one`);
  }
  out.splice(
    1,
    0,
    `\n/** The protocol version of these types, as their schemas' $id names it. */\nexport const protocolVersion = "${[...versions][0]}";\n`,
  );
  return out.join("");
}

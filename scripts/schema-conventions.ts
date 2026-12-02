// The conventions of the module format's schemas, which a kind's schema and the schema of scene
// vectors keep so that a validator in Go reads them as one in JavaScript does: the keywords a
// schema may use, a description for each member, and every object closed at its place by
// unevaluatedProperties: false, and only there, never by additionalProperties: false, and no $ref
// beside oneOf or anyOf, which Ajv reads otherwise.

const keywords = new Set([
  ...["$schema", "$id", "$ref", "$defs", "$comment", "allOf", "anyOf", "oneOf", "not", "if"],
  ...["then", "else", "prefixItems", "items", "contains", "properties", "patternProperties"],
  ...["additionalProperties", "propertyNames", "unevaluatedProperties", "type", "enum"],
  ...["const", "multipleOf", "maximum", "exclusiveMaximum", "minimum", "exclusiveMinimum"],
  ...["maxLength", "minLength", "pattern", "maxItems", "minItems", "uniqueItems"],
  ...["maxProperties", "minProperties", "required", "dependentRequired", "title"],
  ...["description", "default", "deprecated", "readOnly", "writeOnly", "examples", "format"],
]);
type Node = { readonly [keyword: string]: unknown };
const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// A reference to another schema, `<file>.schema.json#/$defs/<name>`, is followed into the schemas
// `others` gives by their file names; a reference inside one resolves against its own definitions.
export function conventions(root: Node, others: Readonly<Record<string, Node>> = {}): string[] {
  const problems: string[] = [];
  const defsOf = (schema: Node): Record<string, Node> =>
    (schema.$defs ?? {}) as Record<string, Node>;
  type Found = { readonly node: Node; readonly schema: Node };
  const target = (s: Node, schema: Node): Found | undefined => {
    const ref =
      typeof s.$ref === "string" ? /^([a-z-]*\.schema\.json)?#\/\$defs\/(.+)$/.exec(s.$ref) : null;
    const home = ref?.[1] === undefined ? schema : others[ref[1]];
    const node = home === undefined || ref?.[2] === undefined ? undefined : defsOf(home)[ref[2]];
    return node === undefined || home === undefined ? undefined : { node, schema: home };
  };
  const isMap = (s: Node, schema: Node = root): boolean => {
    const found = target(s, schema);
    return (
      isNode(s.additionalProperties) || (found !== undefined && isMap(found.node, found.schema))
    );
  };
  const isObjectSchema = (s: Node, schema: Node = root): boolean => {
    const found = target(s, schema);
    return (
      s.type === "object" ||
      isNode(s.properties) ||
      (found !== undefined && isObjectSchema(found.node, found.schema))
    );
  };
  const walk = (s: Node, path: string, place: boolean, described: boolean): void => {
    for (const key of Object.keys(s)) {
      if (!keywords.has(key)) {
        problems.push(`${path}: the keyword ${key}`);
      }
    }
    if (described && typeof s.description !== "string") {
      problems.push(`${path}: no description`);
    }
    if (typeof s.$ref === "string" && target(s, root) === undefined) {
      problems.push(`${path}: $ref to no definition, ${s.$ref}`);
    }
    if (typeof s.$ref === "string" && ("oneOf" in s || "anyOf" in s)) {
      problems.push(`${path}: $ref beside oneOf or anyOf`);
    }
    if (s.additionalProperties === false) {
      problems.push(`${path}: additionalProperties as false`);
    }
    if ("unevaluatedProperties" in s && (!place || s.unevaluatedProperties !== false)) {
      problems.push(`${path}: unevaluatedProperties stands only at a place, only as false`);
    }
    if (place && isObjectSchema(s) && !isMap(s) && s.unevaluatedProperties !== false) {
      problems.push(`${path}: an object not closed at its place`);
    }
    for (const key of ["properties", "patternProperties", "$defs"]) {
      for (const [name, child] of Object.entries((s[key] ?? {}) as Record<string, Node>)) {
        walk(child, `${path}/${key}/${name}`, key !== "$defs", key !== "$defs");
      }
    }
    if (isNode(s.additionalProperties)) {
      walk(s.additionalProperties, `${path}/additionalProperties`, true, true);
    }
    for (const key of ["items", "contains"]) {
      if (isNode(s[key])) {
        walk(s[key] as Node, `${path}/${key}`, true, false);
      }
    }
    for (const key of ["prefixItems", "allOf", "anyOf", "oneOf"]) {
      ((s[key] ?? []) as Node[]).forEach((child, i) => {
        walk(child, `${path}/${key}/${i}`, key === "prefixItems", false);
      });
    }
    for (const key of ["not", "if", "then", "else", "propertyNames"]) {
      if (isNode(s[key])) {
        walk(s[key] as Node, `${path}/${key}`, false, false);
      }
    }
  };
  walk(root, "", true, true);
  return problems;
}

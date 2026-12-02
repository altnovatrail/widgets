// The conventions of the module format's schemas, which a kind's schema and the schema of scene
// vectors keep so that a validator in Go reads them as one in JavaScript does: the keywords a
// schema may use, a description for each member, and every object closed at its place by
// unevaluatedProperties: false, and only there.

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

export function conventions(root: Node): string[] {
  const problems: string[] = [];
  const defs = (root.$defs ?? {}) as Record<string, Node>;
  const target = (s: Node): Node | undefined =>
    typeof s.$ref === "string" && s.$ref.startsWith("#/$defs/")
      ? defs[s.$ref.slice("#/$defs/".length)]
      : undefined;
  const isMap = (s: Node): boolean =>
    isNode(s.additionalProperties) || (target(s) !== undefined && isMap(target(s) as Node));
  const isObjectSchema = (s: Node): boolean =>
    s.type === "object" ||
    isNode(s.properties) ||
    (target(s) !== undefined && isObjectSchema(target(s) as Node));
  const walk = (s: Node, path: string, place: boolean, described: boolean): void => {
    for (const key of Object.keys(s)) {
      if (!keywords.has(key)) {
        problems.push(`${path}: the keyword ${key}`);
      }
    }
    if (described && typeof s.description !== "string") {
      problems.push(`${path}: no description`);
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

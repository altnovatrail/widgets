// The check that a test over every scene vector of a kind sets a limit of time of its own: its time
// grows with the kind's vectors, and on a busy host it passes Vitest's default of five seconds long
// before it would on a quiet one. The check reads the sources of the tests, not their runs: it is
// cheap and fails at once, where a measure of each test against its limit would be slow and as
// noisy as the host.
//
// It reads the code by its tokens, as the tests are written: a test is a call of `test` or `it`, a
// table's too, the last function among its arguments its body, or a function it names; its limit
// the `timeout` of the options before the body or a number after it, a number or a name the module
// gives one, and nothing it would have to compute. A test goes over every vector when its body reads
// a folder of vectors, calls a helper that reads or plays every vector, or goes over a collection
// read so — by a name the module declares, in the scope the body sees, or imports from a module of
// the repository's —, itself or by a function it gives the collection to; a lookup of one vector
// among them is none. It takes for one a test that goes over the vectors only cheaply, by their
// names; a limit of its own costs that test nothing.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/** The least limit of time, in ms, of a test over every scene vector of a kind. */
export const LIMIT = 60_000;

/** The helpers that read or play every vector of a kind's folder, by their names. */
export const READERS = new Set(["vectorsWithStart", "vectorsOf", "playEveryVector"]);

// The methods by which code goes over a collection's members.
const OVER = new Set([
  "filter",
  "map",
  "flatMap",
  "forEach",
  "every",
  "some",
  "reduce",
  "sort",
  "toSorted",
  "entries",
  "values",
  "keys",
]);

// The methods by which code looks a collection's member up.
const LOOKUPS = new Set(["find", "findLast", "at"]);

// The folders of the tests: the spec submodule and the outputs hold none of this repository's.
const FOLDERS = ["cores", "kinds", "scripts", "shell", "drawing", "template"];

interface Token {
  readonly kind: "name" | "string" | "number" | "punct";
  readonly text: string;
  readonly at: number;
}

// The tokens after which a slash opens a regular expression, not a division.
const BEFORE_REGEX = new Set([
  ...["(", ",", "=", ":", "[", "!", "&", "|", "?", "{", "}", ";", "=>", "&&", "||", "??"],
  ...["return", "typeof", "case", "of", "in", "yield", "await"],
]);

// The punctuation of more than one character, longest first.
const LONG = [
  ...["...", "===", "!==", "**="],
  ...["=>", "==", "!=", "<=", ">=", "&&", "||", "??", "?.", "++", "--", "+=", "-=", "*=", "/="],
];

// The index past a template literal that starts at `start`, its expressions taken in.
function pastTemplate(source: string, start: number): number {
  let i = start + 1;
  while (i < source.length && source[i] !== "`") {
    if (source[i] === "\\") i += 2;
    else if (source.startsWith("${", i)) {
      let depth = 1;
      i += 2;
      while (i < source.length && depth > 0) {
        if (source[i] === "`") i = pastTemplate(source, i);
        else {
          if (source[i] === "{") depth += 1;
          else if (source[i] === "}") depth -= 1;
          i += 1;
        }
      }
    } else i += 1;
  }
  return i + 1;
}

// The index past a quoted string, or past a regular expression and its flags, that starts at `start`.
function pastQuoted(source: string, start: number): number {
  const quote = source[start];
  let i = start + 1;
  let inClass = false;
  while (i < source.length && (inClass || source[i] !== quote)) {
    if (source[i] === "\\") i += 1;
    else if (quote === "/" && source[i] === "[") inClass = true;
    else if (quote === "/" && source[i] === "]") inClass = false;
    i += 1;
  }
  i += 1;
  while (quote === "/" && /[a-z]/.test(source[i] ?? "")) i += 1;
  return i;
}

// The characters of a name, and of a number, its separators, base and exponent among them.
const NAME = /[\w$]+/y;
const NUMBER = /[\w.]+/y;

// The index past the run of the characters `run` matches from `start`, which holds one of them.
function pastRun(source: string, start: number, run: RegExp): number {
  run.lastIndex = start;
  return run.exec(source) === null ? start : run.lastIndex;
}

/** A TypeScript source's tokens without its comments: names, strings, numbers and punctuation. */
export function tokens(source: string): Token[] {
  const found: Token[] = [];
  let i = 0;
  const push = (kind: Token["kind"], to: number) => {
    found.push({ kind, text: source.slice(i, to), at: i });
    i = to;
  };
  while (i < source.length) {
    const c = source[i] ?? "";
    const last = found.at(-1);
    const rest = source.slice(i, i + 3);
    if (/\s/.test(c)) i += 1;
    else if (rest.startsWith("//")) {
      const end = source.indexOf("\n", i);
      i = end === -1 ? source.length : end;
    } else if (rest.startsWith("/*")) {
      const end = source.indexOf("*/", i + 2);
      i = end === -1 ? source.length : end + 2;
    } else if (c === '"' || c === "'") push("string", pastQuoted(source, i));
    else if (c === "`") push("string", pastTemplate(source, i));
    else if (
      c === "/" &&
      (last === undefined || (last.kind !== "string" && BEFORE_REGEX.has(last.text)))
    ) {
      push("string", pastQuoted(source, i));
    } else if (/[A-Za-z_$]/.test(c)) push("name", pastRun(source, i, NAME));
    else if (/\d/.test(c)) push("number", pastRun(source, i, NUMBER));
    else push("punct", i + (LONG.find((p) => source.startsWith(p, i))?.length ?? 1));
  }
  return found;
}

/** What a module gives of every vector, by the names it declares at its top. */
export interface Reading {
  /** The collections of every vector of a kind. */
  readonly every: ReadonlySet<string>;
  /** The functions that read or go over every vector of a kind. */
  readonly walkers: ReadonlySet<string>;
  /** The functions that go over a collection they are given. */
  readonly overArguments: ReadonlySet<string>;
  /** The folders of a kind's vectors. */
  readonly folders: ReadonlySet<string>;
}

type Taint = "every" | "walker" | "folder" | "param";

/** A name a module declares, imports or takes as a parameter. */
interface Declaration {
  readonly name: string;
  // The tokens of its value or its body, from and to; none for an import or a parameter.
  readonly from: number;
  readonly to: number;
  readonly isFunction: boolean;
  // The tokens it is seen in, from and to.
  readonly scope: readonly [number, number];
  // A function's parameters.
  params?: readonly Declaration[];
  // Whether a function goes over a collection it is given.
  overArguments?: boolean;
  taint?: Taint;
}

const OPEN = new Set(["(", "[", "{"]);
const CLOSE = new Set([")", "]", "}"]);
// The tokens after which a brace opens an object's type, not a block.
const TYPE_BEFORE = new Set([":", "|", "&", "<", ",", "=>", "extends", "="]);
// The modifiers of a test that leave it one test.
const MODIFIERS = new Set(["only", "skip", "concurrent", "sequential", "fails"]);
// The modifiers of a test called first with a table or a condition, then as a test.
const CALLED_FIRST = new Set(["each", "for", "skipIf", "runIf"]);

/** A module read by its tokens, its brackets matched and its names declared. */
class Module {
  readonly all: Token[];
  // The index of the token that closes each bracket, by the index of the one that opens it, and
  // the other way round.
  private readonly closes = new Map<number, number>();
  private readonly opens = new Map<number, number>();
  // The brace of the innermost block each token is in, -1 for the module's top.
  private readonly blocks: number[] = [];
  readonly declarations: Declaration[] = [];
  /** The names imported from another module, each with the name it has there. */
  readonly imports: { from: string; names: Map<string, Declaration> }[] = [];
  // The parameters of each arrow, by the index of its arrow.
  private readonly arrows = new Map<number, Declaration[]>();
  private byName = new Map<string, Declaration[]>();

  constructor(source: string) {
    this.all = tokens(source);
    const open: number[] = [];
    const braces: number[] = [];
    this.all.forEach((t, i) => {
      this.blocks.push(braces.at(-1) ?? -1);
      if (t.kind !== "punct") return;
      if (OPEN.has(t.text)) {
        open.push(i);
        if (t.text === "{") braces.push(i);
      } else if (CLOSE.has(t.text)) {
        const from = open.pop();
        if (from !== undefined) {
          this.closes.set(from, i);
          this.opens.set(i, from);
        }
        if (t.text === "}") braces.pop();
      }
    });
    this.findDeclarations();
    for (const d of this.declarations)
      this.byName.set(d.name, [...(this.byName.get(d.name) ?? []), d]);
  }

  text(i: number): string {
    return this.all[i]?.text ?? "";
  }

  closing(i: number): number {
    return this.closes.get(i) ?? this.all.length;
  }

  // The index past a bracketed group at `i`, the type arguments of a call or the type parameters
  // of an arrow among them, or past the token there.
  private past(i: number): number {
    if (this.closes.has(i)) return this.closing(i) + 1;
    if (this.text(i) === "<") {
      const past = this.pastAngles(i);
      if (past !== -1 && this.text(past) === "(") return past;
    }
    return i + 1;
  }

  // The tokens between the brackets opened at `open`, split at their commas, each from and to.
  parts(open: number): [number, number][] {
    const end = this.closing(open);
    const found: [number, number][] = [];
    let from = open + 1;
    let i = open + 1;
    while (i <= end) {
      if (i === end || this.text(i) === ",") {
        if (i > from) found.push([from, i]);
        from = i + 1;
        i += 1;
      } else i = this.past(i);
    }
    return found;
  }

  // The index of the arrow at the top of the tokens from and to, or -1.
  private arrowIn(from: number, to: number): number {
    for (let i = from; i < to; i = this.past(i)) if (this.text(i) === "=>") return i;
    return -1;
  }

  // Whether the tokens from and to are a function: the keyword, or an arrow at their top.
  isFunction(from: number, to: number): boolean {
    if (this.text(from) === "function" || this.text(from + 1) === "function") return true;
    return this.arrowIn(from, to) !== -1;
  }

  // The scope of a name declared at `i`: the block round it, or the module.
  private blockScope(i: number): [number, number] {
    const block = this.blocks[i] ?? -1;
    return block === -1 ? [0, this.all.length] : [block, this.closing(block)];
  }

  // The index past the > that closes type parameters or arguments opened at `i`, or -1.
  private pastAngles(i: number): number {
    let depth = 0;
    for (let j = i; j < this.all.length; j = this.closes.has(j) ? this.closing(j) + 1 : j + 1) {
      const word = this.text(j);
      if (word === "<") depth += 1;
      else if (word === ">") depth -= 1;
      else if ([";", "{", "}", "=>"].includes(word) && !this.closes.has(j)) return -1;
      if (depth === 0) return j + 1;
    }
    return -1;
  }

  // The names of a pattern, or of a single name, at `i`, each with its index.
  private namesOf(i: number): number[] {
    const t = this.all[i];
    if (t?.kind === "name") return [i];
    if (this.text(i) !== "{" && this.text(i) !== "[") return [];
    return this.parts(i).flatMap(([from, to]) => {
      if (this.text(from) === "...") return this.namesOf(from + 1);
      let at = from;
      for (let j = from; j < to; j = this.past(j)) {
        if (this.text(j) === ":" && this.text(i) === "{") at = j + 1;
        if (this.text(j) === "=") break;
      }
      return this.namesOf(at);
    });
  }

  // Declares the parameters in the brackets at `open`, or the single one there, seen within `scope`.
  private parameters(open: number, scope: [number, number]): Declaration[] {
    const groups: [number, number][] =
      this.text(open) === "(" ? this.parts(open) : [[open, open + 1]];
    const found = groups.flatMap(([from]) =>
      this.namesOf(this.text(from) === "..." ? from + 1 : from).map((at) => ({
        name: this.text(at),
        from: at,
        to: at,
        isFunction: false,
        scope,
        taint: "param" as const,
      })),
    );
    this.declarations.push(...found);
    return found;
  }

  // The parameters of the arrow at `arrow`: its brackets before it, past a type it returns, or the
  // single name before it.
  private arrowParameters(arrow: number): Declaration[] {
    const body =
      this.text(arrow + 1) === "{" ? this.closing(arrow + 1) : this.expressionEnd(arrow + 1);
    let j = arrow - 1;
    if (this.all[j]?.kind === "name" && ![":", ".", ">"].includes(this.text(j - 1))) {
      return this.parameters(j, [j, body]);
    }
    for (let steps = 0; j >= 0 && steps < 64; steps += 1) {
      if (this.text(j) === ")" && [":", "=>"].includes(this.text(j + 1))) {
        const open = this.opens.get(j) ?? j;
        return this.parameters(open, [open, body]);
      }
      if ([";", "="].includes(this.text(j))) break;
      j = (this.opens.get(j) ?? j) - 1;
    }
    return [];
  }

  // The index where an expression that starts at `i` ends: a comma, a semicolon or a closing
  // bracket at its top.
  private expressionEnd(i: number): number {
    let j = i;
    while (j < this.all.length && ![",", ";"].includes(this.text(j)) && !CLOSE.has(this.text(j))) {
      j = this.past(j);
    }
    return j;
  }

  private findDeclarations(): void {
    const { all } = this;
    for (let i = 0; i < all.length; i += 1) {
      const word = this.text(i);
      if (all[i]?.kind === "string" || this.text(i - 1) === ".") continue;
      if (word === "import" && this.text(i + 1) !== "(") this.imported(i);
      else if (word === "=>") this.arrows.set(i, this.arrowParameters(i));
      else if (word === "function") this.declareFunction(i);
      else if (word === "const" || word === "let" || word === "var") this.declareValue(i);
    }
  }

  // A function by the keyword at `i`, named or not: its parameters, and its name if it has one.
  private declareFunction(i: number): void {
    const named = this.all[i + 1]?.kind === "name";
    let open = named ? i + 2 : i + 1;
    if (this.text(open) === "<") open = this.pastAngles(open);
    if (this.text(open) !== "(") return;
    // The body is the first brace after the parameters that no type leads to: a return type may
    // be an object's.
    let body = this.past(open);
    while (
      body < this.all.length &&
      (this.text(body) !== "{" || TYPE_BEFORE.has(this.text(body - 1)))
    ) {
      body = this.past(body);
    }
    const to = this.closing(body) + 1;
    const params = this.parameters(open, [open, to]);
    if (!named) return;
    const name = this.text(i + 1);
    this.declarations.push({
      name,
      from: body,
      to,
      isFunction: true,
      scope: this.blockScope(i),
      params,
    });
  }

  // A const, let or var at `i`, a name or the names of a pattern, by the value it is given.
  private declareValue(i: number): void {
    const names = this.namesOf(i + 1);
    let eq = this.past(i + 1);
    while (eq < this.all.length && !["=", ";", "of", "in"].includes(this.text(eq)))
      eq = this.past(eq);
    if (this.text(eq) !== "=") return;
    const to = this.expressionEnd(eq + 1);
    const isFunction =
      names.length === 1 && this.all[i + 1]?.kind === "name" && this.isFunction(eq + 1, to);
    for (const at of names) {
      this.declarations.push({
        name: this.text(at),
        from: eq + 1,
        to,
        isFunction,
        scope: this.blockScope(i),
      });
    }
  }

  // The names imported at `i`, each with the name it has in its module.
  private imported(i: number): void {
    let j = i + 1;
    const names = new Map<string, Declaration>();
    if (this.text(j) === "type") j += 1;
    if (this.text(j) === "{") {
      for (const [from, to] of this.parts(j)) {
        const words = this.all
          .slice(from, to)
          .map((t) => t.text)
          .filter((w) => w !== "type");
        const own = words[0] ?? "";
        const local = words[2] ?? own;
        const declaration = {
          name: local,
          from: i,
          to: i,
          isFunction: false,
          scope: [0, this.all.length] as const,
        };
        names.set(own, declaration);
        this.declarations.push(declaration);
      }
      j = this.closing(j) + 1;
    }
    while (j < this.all.length && this.text(j) !== "from" && this.text(j) !== ";") j += 1;
    const source = this.all[j + 1];
    if (this.text(j) === "from" && source?.kind === "string") {
      this.imports.push({ from: source.text.slice(1, -1), names });
    }
  }

  // A function's parameters: its own, or those of the arrow that is its value.
  private paramsOf(d: Declaration): readonly Declaration[] {
    if (d.params !== undefined) return d.params;
    const arrow = this.arrowIn(d.from, d.to);
    return this.arrows.get(arrow) ?? [];
  }

  /** The declaration a name at `i` means: the innermost of the scopes round it that declares it. */
  resolve(name: string, i: number): Declaration | undefined {
    let found: Declaration | undefined;
    for (const d of this.byName.get(name) ?? []) {
      const within = d.scope[0] <= i && i <= d.scope[1];
      if (within && (found === undefined || d.scope[0] >= found.scope[0])) found = d;
    }
    return found;
  }

  // Whether the name at `i` is gone over: by for of, by a spread, by a method over its members, by
  // an index that runs to its length, or by Array.from.
  private isGoneOver(i: number): boolean {
    const before = this.text(i - 1);
    if (before === "of" || before === "...") return true;
    if ((this.text(i + 1) === "." || this.text(i + 1) === "?.") && OVER.has(this.text(i + 2)))
      return true;
    if (
      (before === "<" || before === "<=") &&
      this.text(i + 1) === "." &&
      this.text(i + 2) === "length"
    )
      return true;
    return before === "(" && this.text(i - 2) === "from" && this.text(i - 4) === "Array";
  }

  /** Whether the tokens from and to read every vector, or go over a collection of them. */
  walks(from: number, to: number): boolean {
    for (let i = from; i < to; i += 1) {
      const t = this.all[i] as Token;
      if (t.kind !== "name" || this.text(i - 1) === "." || this.text(i - 1) === "function")
        continue;
      const open = this.callAt(i + 1);
      const d = this.resolve(t.text, i);
      if (open !== undefined && t.text === "readdirSync") {
        const [arg] = this.parts(open);
        if (arg !== undefined && this.isFolder(arg[0], arg[1])) return true;
      } else if (open !== undefined && (READERS.has(t.text) || d?.taint === "walker")) {
        if (!this.isLookup(this.closing(open) + 1)) return true;
      } else if (open !== undefined && d?.overArguments === true && this.givesEvery(open))
        return true;
      else if (d?.taint === "every" && this.isGoneOver(i)) return true;
    }
    return false;
  }

  // Whether a call at `open` is given a collection of every vector, by its name.
  private givesEvery(open: number): boolean {
    return this.parts(open).some(
      ([from, to]) => to === from + 1 && this.resolve(this.text(from), from)?.taint === "every",
    );
  }

  // Whether a function goes over one of its parameters.
  private goesOverArguments(d: Declaration): boolean {
    const params = new Set(this.paramsOf(d));
    for (let i = d.from; i < d.to; i += 1) {
      const p = this.resolve(this.text(i), i);
      if (p !== undefined && params.has(p) && this.text(i - 1) !== "." && this.isGoneOver(i))
        return true;
    }
    return false;
  }

  // Whether what a call gives is looked up at `i` for one member, which is no going over all of them.
  private isLookup(i: number): boolean {
    return this.text(i) === "." && LOOKUPS.has(this.text(i + 1));
  }

  // The index of the parenthesis that opens a call at `i`, past its type arguments, if one does.
  private callAt(i: number): number | undefined {
    if (this.text(i) === "(") return i;
    if (this.text(i) !== "<") return undefined;
    const past = this.pastAngles(i);
    return past !== -1 && this.text(past) === "(" ? past : undefined;
  }

  // Whether the tokens from and to are a folder of vectors: a path that ends in vectors/, a name
  // that is one, or a parameter or a name the module neither declares nor imports, which a caller
  // gives it.
  isFolder(from: number, to: number): boolean {
    for (let i = from; i < to; i += 1) {
      const t = this.all[i] as Token;
      if (t.kind === "string" && /vectors\/["'`]$/.test(t.text)) return true;
      if (
        t.kind === "name" &&
        this.text(i - 1) !== "." &&
        this.resolve(t.text, i)?.taint === "folder"
      )
        return true;
    }
    if (to !== from + 1 || this.all[from]?.kind !== "name") return false;
    const d = this.resolve(this.text(from), from);
    return d === undefined || d.taint === "param";
  }

  /** Taints the declarations by what they read and what the modules they import give. */
  taint(load: (from: string) => Reading | undefined): Reading {
    for (const { from, names } of this.imports) {
      const reading = from.startsWith(".") ? load(from) : undefined;
      for (const [own, d] of names) {
        if (reading?.every.has(own)) d.taint = "every";
        else if (reading?.walkers.has(own)) d.taint = "walker";
        else if (reading?.folders.has(own)) d.taint = "folder";
        if (reading?.overArguments.has(own)) d.overArguments = true;
      }
    }
    for (const d of this.declarations) {
      if (d.isFunction && d.overArguments === undefined)
        d.overArguments = this.goesOverArguments(d);
    }
    // A declaration tainted by those it reaches, until no more is.
    for (let grown = true; grown; ) {
      grown = false;
      for (const d of this.declarations) {
        if (d.taint !== undefined || d.to === d.from) continue;
        if (this.walks(d.from, d.to)) d.taint = d.isFunction ? "walker" : "every";
        else if (!d.isFunction && this.isFolderValue(d)) d.taint = "folder";
        else continue;
        grown = true;
      }
    }
    const top = (has: (d: Declaration) => boolean) =>
      new Set(
        this.declarations
          .filter((d) => d.scope[0] === 0 && d.taint !== "param" && has(d))
          .map((d) => d.name),
      );
    return {
      every: top((d) => d.taint === "every"),
      walkers: top((d) => d.taint === "walker"),
      overArguments: top((d) => d.overArguments === true),
      folders: top((d) => d.taint === "folder"),
    };
  }

  // Whether a declaration's value is a path that ends in vectors/.
  private isFolderValue(d: Declaration): boolean {
    return this.all
      .slice(d.from, d.to)
      .some((t) => t.kind === "string" && /vectors\/["'`]$/.test(t.text));
  }

  /**
   * The limit of time the tokens from and to give: a number alone, the `timeout` of an object of
   * options, or a name declared as either. Anything else, a sum or a name of another module, is
   * none the check can read.
   */
  limitIn(from: number, to: number): number | undefined {
    const t = this.all[from];
    if (to === from + 1 && t?.kind === "number") return Number(t.text.replaceAll("_", ""));
    if (to === from + 1 && t?.kind === "name") {
      const d = this.resolve(t.text, from);
      return d === undefined || d.to === d.from ? undefined : this.limitIn(d.from, d.to);
    }
    if (this.text(from) !== "{") return undefined;
    for (const [start, end] of this.parts(from)) {
      if (this.text(start) !== "timeout") continue;
      if (end === start + 1) return this.limitIn(start, end);
      if (this.text(start + 1) === ":") return this.limitIn(start + 2, end);
    }
    return undefined;
  }

  line(i: number, source: string): number {
    return source.slice(0, this.all[i]?.at ?? 0).split("\n").length;
  }

  /** The parentheses of the call that names a test at `i`, past its modifiers and its table, if it is one. */
  testCall(i: number): number | undefined {
    const word = this.text(i);
    if ((word !== "test" && word !== "it") || this.all[i]?.kind !== "name") return undefined;
    // A method named so, as a regular expression's, or a function declared so, is no test.
    if (this.text(i - 1) === "." || this.text(i - 1) === "function") return undefined;
    let j = i + 1;
    for (;;) {
      if (this.text(j) === "." && MODIFIERS.has(this.text(j + 1))) j += 2;
      else if (
        this.text(j) === "." &&
        CALLED_FIRST.has(this.text(j + 1)) &&
        this.text(j + 2) === "("
      ) {
        j = this.closing(j + 2) + 1;
      } else break;
    }
    return this.text(j) === "(" ? j : undefined;
  }

  /** The body of a test, among its arguments: the last function, or a function named last. */
  bodyOf(args: readonly [number, number][]): { at: number; from: number; to: number } | undefined {
    for (let at = args.length - 1; at > 0; at -= 1) {
      const [from, to] = args[at] as [number, number];
      if (this.isFunction(from, to)) return { at, from, to };
    }
    for (let at = args.length - 1; at > 0; at -= 1) {
      const [from, to] = args[at] as [number, number];
      const d = to === from + 1 ? this.resolve(this.text(from), from) : undefined;
      if (d?.isFunction === true) return { at, from: d.from, to: d.to };
    }
    return undefined;
  }
}

/** What a module gives of every vector, the modules of the repository's it imports read by `load`. */
export function reading(source: string, load: (from: string) => Reading | undefined): Reading {
  return new Module(source).taint(load);
}

/** A test of a module: its name, its line, whether it goes over every vector, and its limit. */
export interface Test {
  readonly name: string;
  readonly line: number;
  readonly overEvery: boolean;
  readonly timeout: number | undefined;
}

/** Every test of a module, with whether it goes over every vector and its limit of time. */
export function testsOf(source: string, load: (from: string) => Reading | undefined): Test[] {
  const m = new Module(source);
  m.taint(load);
  const found: Test[] = [];
  for (let i = 0; i < m.all.length; i += 1) {
    const open = m.testCall(i);
    if (open === undefined) continue;
    const args = m.parts(open);
    const body = m.bodyOf(args);
    if (body === undefined) continue;
    let timeout: number | undefined;
    for (const [from, to] of args.slice(1, body.at)) timeout = m.limitIn(from, to) ?? timeout;
    const after = args[body.at + 1];
    if (after !== undefined) timeout = m.limitIn(after[0], after[1]);
    const name = m.all[args[0]?.[0] ?? i];
    found.push({
      name: name?.kind === "string" ? name.text.slice(1, -1) : (name?.text ?? ""),
      line: m.line(i, source),
      overEvery: m.walks(body.from, body.to),
      timeout,
    });
  }
  return found;
}

/** Every file of tests and of their fixtures under the root's folders of tests, from the root, in order. */
export function testFiles(root: string): string[] {
  const found: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const at = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(at);
      else if (entry.isFile() && /\.(test|fixture)\.ts$/.test(entry.name)) found.push(at);
    }
  };
  for (const folder of FOLDERS) walk(folder);
  // By UTF-16 code units, the same on every machine.
  return found.sort((a, b) => Number(a > b) - Number(a < b));
}

/** A test over every vector of a kind whose limit of time is none or under a minute. */
export interface Unlimited {
  readonly file: string;
  readonly line: number;
  readonly name: string;
  readonly timeout: number | undefined;
}

/** Every test over every vector of a kind under the root whose limit is none or under a minute. */
export function unlimited(root: string): Unlimited[] {
  const read = new Map<string, Reading>();
  const load = (file: string): Reading => {
    const known = read.get(file);
    if (known !== undefined) return known;
    // A module that imports itself back gives nothing until it is read.
    read.set(file, {
      every: new Set(),
      walkers: new Set(),
      overArguments: new Set(),
      folders: new Set(),
    });
    const found = reading(readFileSync(file, "utf8"), loadFrom(file));
    read.set(file, found);
    return found;
  };
  const loadFrom =
    (file: string) =>
    (from: string): Reading | undefined => {
      const target = path.resolve(path.dirname(file), from);
      return target.endsWith(".ts") ? load(target) : undefined;
    };
  return testFiles(root).flatMap((file) => {
    const full = path.join(root, file);
    return testsOf(readFileSync(full, "utf8"), loadFrom(full))
      .filter((t) => t.overEvery && (t.timeout === undefined || t.timeout < LIMIT))
      .map(({ line, name, timeout }) => ({ file, line, name, timeout }));
  });
}

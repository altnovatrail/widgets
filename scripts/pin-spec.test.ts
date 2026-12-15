// The recipe pin-spec, which spec's xrepo ship runs by .github/pins.json once it has moved spec/ to
// a release: run by just in a temporary folder that holds a copy of the justfile, a made-up spec/ at
// a tag, and stand-ins for the three recipes it runs, which write down that they ran, so that
// nothing reaches the network.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const RECIPES = ["widget-protocol", "random-vectors", "protocol-types"];
let folder = "";
const ran = () => path.join(folder, "ran.txt");

beforeAll(() => {
  folder = mkdtempSync(path.join(tmpdir(), "pin-spec-"));
  const justfile = readFileSync(path.join(root, "justfile"), "utf8");
  const standIns = RECIPES.map((r) => `${r}:\n    echo ${r} >> ran.txt\n`).join("\n");
  writeFileSync(
    path.join(folder, "justfile"),
    `set allow-duplicate-recipes := true\n${justfile}\n${standIns}`,
  );
  const spec = path.join(folder, "spec");
  mkdirSync(spec);
  const git = (...args: string[]) =>
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], {
      cwd: spec,
    });
  git("init", "--quiet");
  git("commit", "--quiet", "--allow-empty", "-m", "spec");
  git("tag", "v0.40.0");
});

afterAll(() => rmSync(folder, { recursive: true, force: true }));

beforeEach(() => rmSync(ran(), { force: true }));

const pin = (tag: string) =>
  spawnSync("just", ["pin-spec", tag, folder], { cwd: folder, encoding: "utf8" });

describe("pin-spec", () => {
  test("runs the copies of the protocol and of the vectors, then the types, at spec/'s tag", () => {
    const run = pin("v0.40.0");
    expect(run.status, run.stderr).toBe(0);
    expect(readFileSync(ran(), "utf8").split("\n").filter(Boolean)).toEqual(RECIPES);
  });

  test("refuses a tag spec/ is not on, and runs nothing", () => {
    const run = pin("v0.41.0");
    expect(run.status).toBe(1);
    expect(run.stderr).toContain("pin-spec: spec/ is at v0.40.0, not v0.41.0");
    expect(existsSync(ran())).toBe(false);
  });
});

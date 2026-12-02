// The scripts the justfile's recipes run, under Node itself rather than Vitest: Vitest resolves an
// import written with ".js" to its TypeScript source, and Node does not, so a script that reaches
// such a module passes every other test and fails the recipe that runs it.
import { execFile, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { describe, expect, test } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));
const run = promisify(execFile);

/** The scripts the justfile runs by `node scripts/<name>.ts`, in the order it names them. */
function recipeScripts(justfile: string): string[] {
  const named = [...justfile.matchAll(/^\s*node (scripts\/[\w-]+\.ts)\b/gm)].map((m) => m[1] ?? "");
  return [...new Set(named)];
}

const scripts = recipeScripts(readFileSync(`${root}justfile`, "utf8"));

describe("the scripts of the justfile's recipes", () => {
  test("are found in the justfile", () => {
    expect(
      recipeScripts("a:\n    node scripts/a.ts x\n    node scripts/a.ts y\nnode x.ts\n"),
    ).toEqual(["scripts/a.ts"]);
    expect(scripts).toEqual(
      expect.arrayContaining(["scripts/bundle.ts", "scripts/look.ts", "scripts/release.ts"]),
    );
  });

  test.each(scripts)("%s loads under Node, every module it imports resolved", async (script) => {
    const load = `import(${JSON.stringify(`./${script}`)}).catch((e) => { console.error(e); process.exit(1); })`;
    await expect(run(process.execPath, ["-e", load], { cwd: root })).resolves.toBeDefined();
  });

  test("look.ts serves the author's page and the bundle under Node, at a free port", async () => {
    const child = spawn(process.execPath, ["scripts/look.ts", "serve", "0"], {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
    });
    try {
      const url = await new Promise<string>((resolve, reject) => {
        let out = "";
        let err = "";
        child.stdout.on("data", (chunk: Buffer) => {
          out += chunk.toString();
          const found = /http:\/\/localhost:(\d+)\//.exec(out);
          if (found !== null) resolve(`http://127.0.0.1:${found[1]}/`);
        });
        child.stderr.on("data", (chunk: Buffer) => {
          err += chunk.toString();
        });
        child.on("exit", (code) => reject(new Error(`look.ts serve exited ${code}: ${err}`)));
      });
      expect(url).not.toMatch(/:0\/$/);
      const page = await fetch(url);
      expect(page.status).toBe(200);
      expect(await page.text()).toContain('<form id="form">');
      const widget = await fetch(`${url}cells.html`);
      expect(widget.status).toBe(200);
      expect(await widget.text()).toContain("<script>");
    } finally {
      child.kill();
    }
  }, 60_000);
});

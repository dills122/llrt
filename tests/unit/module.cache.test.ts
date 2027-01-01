import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { spawnCapture } from "./test-utils";

const _require = require; //used to preserve require during bundling/minification
const FIXTURES = `${process.cwd()}/fixtures/esm-cache`;

const run = (script: string, ...args: string[]) =>
  spawnCapture(process.argv0, [script, ...args]);

// Runs the script on a copy of the fixtures, which it may add files to
const runCopy = async (name: string) => {
  const dir = mkdtempSync(`${tmpdir()}/llrt-esm-cache-`);
  try {
    for (const file of readdirSync(`${FIXTURES}/${name}`)) {
      const source = readFileSync(`${FIXTURES}/${name}/${file}`);
      writeFileSync(`${dir}/${file}`, source);
    }
    return await run(`${dir}/run.cjs`, dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

describe("ES module cache", () => {
  it("should load a module again after it failed to resolve", async () => {
    const { code, stdout } = await runCopy("unresolved");

    expect(stdout).toBe(
      "require threw\nimport 1 threw\nimport 2 threw\nimport 3 threw\na = 1\n"
    );
    expect(code).toBe(0);
  });

  it("should not reuse a module that a later failure freed", async () => {
    const { code, stdout } = await runCopy("freed-later");

    expect(stdout).toBe("root threw\nback threw\ninner threw\n");
    expect(code).toBe(0);
  });

  it("should import a required cycle that failed to link", async () => {
    // Linking the required instance a second time would abort
    const { code, stdout } = await run(`${FIXTURES}/link-cycle/run.cjs`);

    expect(stdout).toBe(
      "require threw SyntaxError\nimport threw SyntaxError\n"
    );
    expect(code).toBe(0);
  });

  it("should import the module that was required", async () => {
    const required = _require(`${FIXTURES}/require-first.mjs`);
    const imported = await import(`${FIXTURES}/require-first.mjs`);

    expect(imported.instance).toBe(required.instance);
  });

  it("should require the module that was imported", async () => {
    const imported = await import(`${FIXTURES}/import-first.mjs`);
    const required = _require(`${FIXTURES}/import-first.mjs`);

    expect(required.instance).toBe(imported.instance);
  });
});

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { platform, tmpdir } from "node:os";
import { join } from "node:path";

const CWD = process.cwd();

describe("import", () => {
  it("should import a js file (absolute path)", async () => {
    const mod = await import(`${CWD}/fixtures/hello.js`);

    expect(mod.hello).toEqual("hello world!");
  });

  it("should import a json file (absolute path)", async () => {
    async function importThatAvoidsTranspilation(path: string) {
      const fn = new Function(
        "path",
        'return import(path, {with: { type: "json" }});'
      );
      return fn(path);
    }

    const mod = await importThatAvoidsTranspilation(`${CWD}/package.json`);

    expect(mod.default.private).toEqual(true);
  });

  it("should import a js file (relative path)", async () => {
    const mod = await import("../../fixtures/hello.js");

    expect(mod.hello).toEqual("hello world!");
  });

  it("should import a json file (relative path)", async () => {
    const mod = await import("../../fixtures/package.json", {
      with: { type: "json" },
    });

    expect(mod.default.private).toEqual(true);
  });

  it("should import a json file (path unspecified)", async () => {
    const mod = await import("package.json", { with: { type: "json" } });

    expect(mod.default.private).toEqual(true);
  });

  it("should have import.meta.url", async () => {
    const url = import.meta.url;
    // Verify import.meta.url structure without depending on CWD
    // (test can be run from any directory)
    expect(url.startsWith("file://")).toEqual(true);
    // Normalize path separators for cross-platform compatibility
    const normalizedUrl = url.replaceAll("\\", "/");
    expect(
      normalizedUrl.endsWith("/llrt_core/bundle/js/__tests__/unit/import.test.js")
    ).toEqual(true);
  });

  it("should import a cjs module with export names that are not identifiers", async () => {
    const { default: exported, ...named } = await import(
      `${CWD}/fixtures/cjs-exports/names.cjs`
    );

    expect(named).toEqual(exported);
  });

  it("should skip indexes and invalid unicode in export names of a cjs module", async () => {
    const mod = await import(`${CWD}/fixtures/cjs-exports/skipped-names.cjs`);

    expect(Object.keys(mod)).toEqual(["default", "named"]);
    expect(mod.default[1]).toBe("b");
  });

  it("should import a cjs module that exports null", async () => {
    const mod = await import(`${CWD}/fixtures/cjs-exports/null.cjs`);

    expect(mod.default).toBeNull();
  });

  it("should import a CommonJS module from a path that needs escaping", async () => {
    // Windows does not allow these characters in file names
    if (platform() === "win32") return;

    const root = await mkdtemp(join(tmpdir(), "llrt-cjs-path-"));
    for (const name of ['with"quote', "with\nnewline"]) {
      await mkdir(join(root, name));
      await writeFile(join(root, name, "dep.cjs"), "exports.answer = 42;");

      const mod = await import(join(root, name, "dep.cjs"));

      expect(mod.answer).toEqual(42);
    }
    await rm(root, { recursive: true });
  });

  it("regression testing for issue #1492", async () => {
    await import(`${CWD}/fixtures/test1492/index.js`);
  });
});

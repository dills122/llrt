import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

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

  it("should import a cjs module with nullish exports", async () => {
    const nullModule = await import(`${CWD}/fixtures/cjs-exports/null.cjs`);
    const undefinedModule = await import(
      `${CWD}/fixtures/cjs-exports/undefined.cjs`
    );

    expect(nullModule.default).toBeNull();
    expect(undefinedModule.default).toBeUndefined();
    expect("default" in undefinedModule).toBe(true);
  });

  it("should import a cjs module with export names that are not identifiers", async () => {
    const { default: exported, ...named } = await import(
      `${CWD}/fixtures/cjs-exports/non-identifier-names.cjs`
    );

    expect(named).toEqual(exported);
  });

  it("should skip export names of a cjs module that are not valid unicode", async () => {
    const mod = await import(`${CWD}/fixtures/cjs-exports/surrogate-name.cjs`);

    expect(mod.named).toBe(2);
    expect(mod.default["\ud800"]).toBe(1);
  });

  it("should read the exports of a cjs module once and in order", async () => {
    const mod = await import(`${CWD}/fixtures/cjs-exports/getter-order.cjs`);

    expect([...mod.calls]).toEqual(["second", "first"]);
    expect([mod.second, mod.first]).toEqual([1, 2]);
  });

  it("should import a cjs module with export names used by the cjs wrapper", async () => {
    const mod = await import(`${CWD}/fixtures/cjs-exports/wrapper-names.cjs`);

    expect(mod.value).toBe(1);
    expect(mod.e0).toBe(2);
    expect(mod.require).toBe(3);
  });

  it("should import the whole cjs module when its default property is falsy", async () => {
    const mod = await import(`${CWD}/fixtures/cjs-exports/falsy-default.cjs`);

    expect(mod.default).toEqual({ default: 0, named: 1 });
    expect(mod.named).toBe(1);
  });

  it("should import the default property of a cjs module when it is truthy", async () => {
    const mod = await import(`${CWD}/fixtures/cjs-exports/default.cjs`);

    expect(mod.default).toBe("default");
    expect(mod.named).toBe(1);
  });

  it("should not import the indexes of a cjs array as named exports", async () => {
    const mod = await import(`${CWD}/fixtures/cjs-exports/array.cjs`);

    expect(Object.keys(mod)).toEqual(["default", "named"]);
    expect(mod.default[1]).toBe("b");
  });

  it("regression testing for issue #1492", async () => {
    await import(`${CWD}/fixtures/test1492/index.js`);
  });
});

describe("package entry points", () => {
  let root: string;
  // Not bundled, so bare specifiers are resolved by LLRT
  let load: {
    importPackage: (name: string) => Promise<any>;
    requirePackage: (name: string) => any;
  };

  const writePackage = async (
    name: string,
    packageJson: object,
    files: Record<string, string>
  ) => {
    const dir = path.join(root, "node_modules", name);
    for (const [file, source] of Object.entries({
      "package.json": JSON.stringify({ name, ...packageJson }),
      ...files,
    })) {
      await fs.mkdir(path.dirname(path.join(dir, file)), { recursive: true });
      await fs.writeFile(path.join(dir, file), source);
    }
  };

  beforeAll(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "llrt-packages-"));
    const filename = path.join(root, "load.mjs");
    await fs.writeFile(
      filename,
      `export const importPackage = (name) => import(name);
       export const requirePackage = (name) => require(name);`
    );
    load = await import(filename);
  });

  afterAll(async () => {
    await fs.rm(root, { recursive: true, force: true });
  });

  for (const [name, exports] of [
    ["string", "./lib.js"],
    ["subpath-string", { ".": "./lib.js" }],
    ["default-condition", { types: "./lib.d.ts", default: "./lib.js" }],
    ["array", [{ unknown: "./unknown.js" }, "./lib.js"]],
    [
      "nested-conditions",
      { ".": { default: { types: "./lib.d.ts", default: "./lib.js" } } },
    ],
  ] as const) {
    it(`should resolve exports of a package (${name})`, async () => {
      await writePackage(
        `esm-${name}`,
        { type: "module", exports },
        { "lib.js": `export const format = "esm";` }
      );
      await writePackage(
        `cjs-${name}`,
        { exports },
        { "lib.js": `exports.format = "cjs";` }
      );

      const esm = await load.importPackage(`esm-${name}`);
      expect(Object.keys(esm)).toEqual(["format"]);
      expect(esm.format).toEqual("esm");
      expect((await load.importPackage(`cjs-${name}`)).format).toEqual("cjs");
      expect(load.requirePackage(`cjs-${name}`).format).toEqual("cjs");
    });
  }

  it("should resolve string targets of subpaths", async () => {
    await writePackage(
      "subpaths",
      {
        type: "module",
        exports: {
          ".": "./lib.js",
          "./feature": "./src/feature.js",
          "./utils/*": "./src/utils/*.js",
        },
      },
      {
        "lib.js": `export const name = "lib";`,
        "src/feature.js": `export const name = "feature";`,
        "src/utils/a.js": `export const name = "a";`,
      }
    );

    expect((await load.importPackage("subpaths")).name).toEqual("lib");
    expect((await load.importPackage("subpaths/feature")).name).toEqual(
      "feature"
    );
    expect((await load.importPackage("subpaths/utils/a")).name).toEqual("a");
  });

  it("should resolve string targets of subpaths to .mjs files as ESM", async () => {
    await writePackage(
      "subpath-mjs",
      { exports: { "./feature": "./src/feature.mjs" } },
      { "src/feature.mjs": `export default Object.freeze({ format: "esm" });` }
    );

    const { default: value } = await load.importPackage("subpath-mjs/feature");
    expect(Object.isFrozen(value)).toEqual(true);
  });

  it("should only use nested exports if the entry does not exist", async () => {
    const files = {
      "lib.js": `exports.name = "main";`,
      "other.js": `exports.name = "other";`,
    };
    const exports = {
      ".": { default: { require: "./other.js", import: "./other.js" } },
      "./feature": "./other.js",
    };
    await writePackage("entry", { main: "./lib", exports }, files);
    await writePackage("no-entry", { main: "./missing.js", exports }, files);

    for (const subpath of ["", "/feature"]) {
      expect(load.requirePackage(`entry${subpath}`).name).toEqual("main");
      expect((await load.importPackage(`entry${subpath}`)).name).toEqual(
        "main"
      );
      expect(load.requirePackage(`no-entry${subpath}`).name).toEqual("other");
    }
  });

  it("should prefer nested exports of the platform", async () => {
    const platform = process.env.LLRT_PLATFORM || "browser";
    await writePackage(
      "platform",
      {
        exports: {
          ".": {
            default: { default: "./lib.js" },
            [platform]: { default: "./platform.js" },
          },
        },
      },
      {
        "lib.js": `exports.name = "lib";`,
        "platform.js": `exports.name = "platform";`,
      }
    );

    expect(load.requirePackage("platform").name).toEqual("platform");
  });

  it("should resolve string targets of the own package", async () => {
    await writePackage(
      "self",
      { exports: { ".": "./lib.js", "./feature": "./src/feature.js" } },
      {
        "lib.js": `exports.name = "lib";`,
        "src/feature.js": `exports.name = require("self").name;`,
      }
    );

    expect(load.requirePackage("self/feature").name).toEqual("lib");
  });

  it("should load .cjs targets of the import condition as CommonJS", async () => {
    await writePackage(
      "cjs-import",
      { type: "module", exports: { import: "./lib.cjs" } },
      { "lib.cjs": `module.exports = { format: "cjs" };` }
    );

    expect((await load.importPackage("cjs-import")).default).toEqual({
      format: "cjs",
    });
  });
});

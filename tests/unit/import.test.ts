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

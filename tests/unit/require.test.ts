const _require = require; //used to preserve require during bundling/minification
const CWD = process.cwd();
import { spawn } from "node:child_process";
import { spawnCapture } from "./test-utils";

import { platform } from "node:os";
const IS_WINDOWS = platform() === "win32";

it("should require a file (absolute path)", () => {
  const { hello } = _require(`${CWD}/fixtures/hello.js`);

  expect(hello).toEqual("hello world!");
});

it("should require a json file (absolute path)", () => {
  const a = _require(`${CWD}/package.json`);

  expect(a.private).toEqual(true);
});

it("should require a js file (relative path)", () => {
  const { hello } = _require("../../../../../fixtures/hello.js");

  expect(hello).toEqual("hello world!");
});

it("should require a json file (relative path)", () => {
  const a = _require("../../../../../fixtures/package.json");

  expect(a.private).toEqual(true);
});

it("should require a json file (path unspecified)", () => {
  const a = _require("package.json");

  expect(a.private).toEqual(true);
});

it("should require a file (file schema)", () => {
  const { hello } = _require(`file://${CWD}/fixtures/hello.js`);

  expect(hello).toEqual("hello world!");
});

it("should require a json file (file schema)", () => {
  const a = _require(`file://${CWD}/package.json`);

  expect(a.private).toEqual(true);
});

it("should return same module when require multiple files", () => {
  const { hello: hello1 } = _require(`${CWD}/fixtures/hello.js`);
  const { hello: hello2 } = _require(`${CWD}/fixtures/hello.js`);
  const { hello: hello3 } = _require(`${CWD}/fixtures/hello.js`);

  expect(hello1).toEqual(hello2);
  expect(hello1).toEqual(hello3);
});

it("should handle cyclic requires", () => {
  const a = _require(`${CWD}/fixtures/a.js`);
  const b = _require(`${CWD}/fixtures/b.js`);

  expect(a.done).toEqual(b.done);
});

it("should handle cjs requires", () => {
  const a = _require(`${CWD}/fixtures/import.cjs`);

  expect(a.c).toEqual("c");
});

it("should handle cjs requires", () => {
  const a = _require(`${CWD}/fixtures/prop-export.cjs`);

  expect(a.prop).toEqual("a");
});

it("should not evaluate exported getters during require", () => {
  const mod = _require(`${CWD}/fixtures/lazy-export.cjs`);

  expect(mod.wasInitialized()).toBe(false);
  expect(mod.lazy).toBe(42);
  expect(mod.wasInitialized()).toBe(true);
});

it("should be able to use node module with prefix `node:` with require", () => {
  let { Console } = require("node:console");
  const consoleObj = new Console({
    stdout: process.stdout,
    stderr: process.stderr,
  });

  // we check if the log does not throw an exception when called
  consoleObj.log("log");
  consoleObj.debug("debug");
  consoleObj.info("info");
  consoleObj.assert(false, "text for assertion should display");
  consoleObj.assert(true, "This text should not be seen");

  consoleObj.warn("warn");
  consoleObj.error("error");
  consoleObj.trace("trace");
});

it("should be able to import exported functions", () => {
  const importedFunction = _require(`${CWD}/fixtures/export-function.cjs`);
  expect(importedFunction()).toBe("hello world!");
});

it("should return same value for multiple require statements", () => {
  const filename = `${CWD}/fixtures/prop-export.cjs`;
  const a = _require(filename);
  const b = _require(filename);
  expect(a).toStrictEqual(b);
});

it("should return all props", () => {
  const a = _require(`${CWD}/fixtures/define-property-export.cjs`);
  expect(a.__esModule).toBe(true);
});

it("should import cjs modules using import statement", async () => {
  const filename = `${CWD}/fixtures/prop-export.cjs`;
  const a = await import(filename);
  const b = await import(filename);
  const c = _require(filename);
  expect(a).toStrictEqual(b);
  expect(a.default).toStrictEqual(c);
  expect(b.default).toStrictEqual(c);
});

it("should handle inner referenced exports", () => {
  const a = _require(`${CWD}/fixtures/referenced-exports.cjs`);
  expect(a.cat()).toBe("str");
  expect(a.length()).toBe(1);
});

if (!IS_WINDOWS) {
  it("should handle named exports from CJS imports", (cb) => {
    spawn(process.argv0, [
      "-e",
      `import {cat} from "${CWD}/fixtures/referenced-exports.cjs"`,
    ]).on("close", (code) => {
      expect(code).toBe(0);
      cb();
    });
  });
}

it("require builtin modules", () => {
  _require("path");
});

it("require `debug` module element", () => {
  _require(`${CWD}/fixtures/test_modules/test-debug.js`);
});

it("require `lodash.merge` module element", () => {
  _require(`${CWD}/fixtures/test_modules/test-lodash.merge.js`);
});

it("require `uuid` module element", () => {
  _require(`${CWD}/fixtures/test_modules/test-uuid.js`);
});

it("require `react-dom` module element", () => {
  _require(`${CWD}/fixtures/test_modules/test-react-dom.js`);
});

it("require `@aws-lambda-powertools` module element", () => {
  _require(
    `${CWD}/fixtures/test_modules/test-aws-lambda-powertools-jmespath.js`
  );
});

it("require `hono/utils/url` module element", () => {
  _require(`${CWD}/fixtures/test_modules/test-elem-hono.js`);
});

it("regression testing for issue #903", () => {
  expect(() => _require(`${CWD}/fixtures/test903/foo.mjs`)).toThrow(
    /Error resolving module /
  );
});

it("regression testing for issue #1245", () => {
  _require(`${CWD}/fixtures/test1245/main/foo.js`);
});

//create a test that spawns a subprocess and executes require.mjs from fixtures and captures stdout
it("should handle blocking requires", async () => {
  const { code, stdout } = await spawnCapture(process.argv0, [
    `${CWD}/fixtures/require.mjs`,
  ]);
  expect(code).toBe(0);
  expect(stdout).toBe(
    ["1", "2", "3", "4", "5", "hello world!", "6", ""].join("\n")
  );
});

it("should normalize paths before resolving cyclic requires", () => {
  const request = _require(`${CWD}/fixtures/cjs-module-paths/request.js`);

  expect(request.cycle).toBe(request);
  expect(request.done).toBe(true);
});

it("should return the exports object of cjs modules", () => {
  const counter = _require(`${CWD}/fixtures/cjs-exports-object/instance.cjs`);
  counter.increment();

  expect(counter.get("count")).toBe(1);
  expect(counter.incremented).toBe(true);
});

it("should return the same exports for cyclic requires", () => {
  const dir = `${CWD}/fixtures/cjs-exports-object`;
  const func = _require(`${dir}/cycle-function.cjs`);
  const instance = _require(`${dir}/cycle-instance.cjs`);
  instance.increment();

  expect(func.self).toBe(func);
  expect(instance.count).toBe(1);
});

it("should handle exports that inherit from a cyclic require", () => {
  const mod = _require(`${CWD}/fixtures/cjs-exports-object/cycle-inherit.cjs`);

  expect(mod.name).toBe("child");
});

it("should keep the prototype that is set on a cyclic require", () => {
  const mod = _require(
    `${CWD}/fixtures/cjs-exports-object/cycle-prototype.cjs`
  );

  expect(mod.name).toBe("test");
  expect(mod.greet()).toBe("hello");
});

it("should handle exports that are replaced after a cyclic require", () => {
  const mod = _require(`${CWD}/fixtures/cjs-exports-object/cycle-replaced.cjs`);

  expect(mod.name).toBe("outer");
  expect(mod.getInnerName()).toBe("inner");
  expect(mod.getSelfName()).toBe("outer");
});

it("should return the same exports to pending jobs", () => {
  const mod = _require(`${CWD}/fixtures/cjs-exports-object/pending-job.cjs`);
  const { pendingJob } = globalThis as any;
  delete (globalThis as any).pendingJob;

  expect(mod.isReady()).toBe(true);
  expect(pendingJob).toBe(mod);
});

it("should be able to add properties to frozen exports", () => {
  const mod = _require(
    `${CWD}/fixtures/cjs-exports-object/frozen-instance.cjs`
  );
  mod.name = "test";

  expect(mod.name).toBe("test");
  expect(mod.greet()).toBe("hello");
});

it("should not add the methods of built-ins to copied exports", () => {
  const mod = _require(`${CWD}/fixtures/cjs-exports-object/frozen-map.cjs`);

  expect(mod instanceof Map).toBe(false);
});

it("should return both cjs and es module exports", () => {
  const mod = _require(`${CWD}/fixtures/cjs-exports-object/mixed.js`);

  expect(mod.a).toBe(1);
  expect(mod.b).toBe(2);
});

it("should throw every time a module that fails to load is required", () => {
  const load = () => _require(`${CWD}/fixtures/throw.js`);

  expect(load).toThrow();
  expect(load).toThrow();
});

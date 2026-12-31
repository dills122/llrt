const exported = {};
Object.defineProperty(exported, "value", {
  enumerable: true,
  get: () => value,
});
module.exports = exported;

globalThis.pendingImport = import("./pending-import.mjs");

require("./pending-import-dependency.cjs");

const value = 1;

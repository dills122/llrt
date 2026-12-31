Object.defineProperty(exports, "__esModule", { value: true });
exports.name = "inner";
require("./cycle-wrapped-b.cjs");

const inner = exports;
module.exports = {
  __esModule: true,
  name: "outer",
  getInnerName: () => inner.name,
};

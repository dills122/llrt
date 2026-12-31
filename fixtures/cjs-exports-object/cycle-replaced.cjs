Object.defineProperty(exports, "__esModule", { value: true });
exports.name = "inner";
const inner = exports;
const self = require("./cycle-replaced.cjs");

module.exports = {
  __esModule: true,
  name: "outer",
  getInnerName: () => inner.name,
  getSelfName: () => self.name,
};

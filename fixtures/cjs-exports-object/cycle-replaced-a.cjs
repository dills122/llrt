module.exports = {};
const b = require("./cycle-replaced-b.cjs");

module.exports = { name: "a", getName: b.getName };

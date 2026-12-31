module.exports = () => "a";
module.exports.b = require("./cycle-function-b.cjs");

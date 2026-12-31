const a = require("./cycle-a.cjs");

exports.a = a;
exports.keys = Object.keys(a);

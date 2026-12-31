const frozen = require("./frozen.cjs");
frozen.b = 2; // Ignored in Node.js

exports.a = frozen.a;

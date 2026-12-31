const a = require("./cycle-replaced-a.cjs");

exports.getName = () => a.name;

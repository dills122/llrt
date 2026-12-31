const self = require("./cycle-prototype.cjs");
Object.setPrototypeOf(self, { greet: () => "hello" });

exports.name = "test";

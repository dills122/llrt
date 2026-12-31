const self = require("./cycle-inherit.cjs");

module.exports = Object.create(self);
module.exports.name = "child";

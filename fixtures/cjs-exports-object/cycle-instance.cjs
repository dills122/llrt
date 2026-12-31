const self = require("./cycle-instance.cjs");

class Counter {
  count = 0;

  increment() {
    self.count++;
  }
}

module.exports = new Counter();

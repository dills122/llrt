class Counter extends Map {
  increment() {
    this.set("count", this.get("count") + 1);
    module.exports.incremented = true;
  }
}

module.exports = new Counter([["count", 0]]);

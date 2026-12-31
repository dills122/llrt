class Counter {
  count = 0;

  increment() {
    return ++this.count;
  }
}

module.exports = new Counter();
module.exports.Counter = Counter;

const calls = [];

module.exports = {
  calls,
  get second() {
    return calls.push("second");
  },
  get first() {
    return calls.push("first");
  },
};

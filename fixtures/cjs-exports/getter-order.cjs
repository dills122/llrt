const reads = [];

module.exports = {
  reads,
  get named() {
    reads.push("named");
    return 1;
  },
  get default() {
    reads.push("default");
    return this;
  },
};

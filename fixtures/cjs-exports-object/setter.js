class Exports {
  set value(value) {
    this.received = [value, typeof exports];
  }
}

module.exports = new Exports();
export const value = 1;

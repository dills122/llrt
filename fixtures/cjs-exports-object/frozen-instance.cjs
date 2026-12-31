class Greeter {
  greet() {
    return "hello";
  }
}

module.exports = Object.freeze(new Greeter());

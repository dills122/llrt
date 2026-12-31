class Base {
  set b(value) {
    throw new Error("Unexpected call");
  }
}

module.exports = new Base();
module.exports.a = 1;
export const b = 2;

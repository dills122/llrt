module.exports = {
  "": 1,
  class: 2,
  "foo-bar": 3,
  "'\"\\\r\n": 4,
  "é😀\u2028": 5,
  foo: 6,
  "foo\0bar": 7,
  "default\0": 8,
  "3d": 9,
  "-1": 10,
  1.5: 11,
  "01": 15,
  4294967295: 16, // The first number that is not an array index
  value: 12, // Names used by the generated module
  e0: 13,
  require: 14,
};

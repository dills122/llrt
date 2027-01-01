const errors = [];
for (let i = 0; i < 2; i++) {
  try {
    require("./cycle-b.mjs");
  } catch (error) {
    errors.push(error);
  }
}
console.log(errors.length, errors[0] === errors[1], errors[0]?.name);

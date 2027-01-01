const first = setTimeout(() => {
  clearTimeout(second);
  throw new Error("Timer");
}, 1);
const second = setTimeout(() => console.log("cleared timer ran"), 1);
setTimeout(() => console.log("other timer ran"), 1);
const until = Date.now() + 10;
while (Date.now() < until);

try {
  require("./wait.mjs");
} catch (error) {
  console.log("require threw", error.message);
}

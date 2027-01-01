setTimeout(() => {
  throw new Error("Timer");
}, 1);
const pending = setTimeout(() => console.log("cleared timer ran"), 1);
const until = Date.now() + 10;
while (Date.now() < until);

try {
  require("./wait.mjs");
} catch (error) {
  clearTimeout(pending);
  console.log(`require threw ${error.message}`);
}

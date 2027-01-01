setTimeout(() => {
  throw new Error("Timer");
}, 1);
setTimeout(() => console.log("second timer ran"), 1);
setTimeout(() => console.log("third timer ran"), 1);
// Make all of them due at once
const until = Date.now() + 10;
while (Date.now() < until);
setTimeout(() => console.log("later timer ran"), 60);

try {
  require("./wait.mjs");
} catch (error) {
  console.log(`require threw ${error.message}`);
}

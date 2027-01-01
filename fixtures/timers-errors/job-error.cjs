setTimeout(() => console.log("first timer ran"), 1);
setTimeout(() => console.log("second timer ran"), 1);
const until = Date.now() + 10;
while (Date.now() < until);
queueMicrotask(() => {
  throw new Error("Job");
});

try {
  require("./wait.mjs");
} catch (error) {
  console.log(`require threw ${error.message}`);
}

setImmediate(() => {});
require("./plain.cjs");
setImmediate(() => {});
require("./plain2.cjs");
setTimeout(() => {
  setImmediate(() => {
    throw new Error("Timer");
  });
  setImmediate(() => console.log("second timer ran"));
  try {
    require("./plain3.cjs");
  } catch (error) {
    console.log(`require threw ${error.message}`);
  }
}, 20);

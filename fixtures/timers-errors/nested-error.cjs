setImmediate(() => {
  throw new Error("Timer");
});
setImmediate(() => console.log("second timer ran"));
// Runs both, the first one throws out of this `require`
require("./plain.cjs");

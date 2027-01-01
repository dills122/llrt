setImmediate(() => {
  // Polls the timers before the error below is reported
  Promise.resolve().then(() => require("./plain.cjs"));
  throw new Error("Uncaught");
});
setImmediate(() => process.exit(0));
require("./plain.cjs");

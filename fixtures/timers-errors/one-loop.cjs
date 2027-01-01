setImmediate(() => {});
// Takes the only timer, which used to start a second event loop
require("./plain.cjs");
setTimeout(() => {
  setTimeout(() => console.log("later timer ran"), 10);
}, 20);

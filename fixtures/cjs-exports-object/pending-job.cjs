Promise.resolve().then(() => {
  globalThis.pendingJob = require("./pending-job.cjs");
});
require("../empty.js"); // Runs pending jobs

module.exports = {
  isReady: () => true,
};

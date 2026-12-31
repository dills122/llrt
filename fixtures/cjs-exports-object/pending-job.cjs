Promise.resolve().then(() => {
  globalThis.pendingJob = require("./pending-job.cjs");
});
require("./pending-job-dependency.cjs");

module.exports = {
  isReady: () => true,
};

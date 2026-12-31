Promise.resolve().then(() => {
  globalThis.pendingJobReplaced = require("./pending-job-replaced.cjs");
});

module.exports = {
  isReady: () => true,
};

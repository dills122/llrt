try {
  require("./nested-error.cjs");
} catch (error) {
  console.log(`require threw ${error.message}`);
}

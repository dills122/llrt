(async () => {
  try {
    require("./cycle-a.mjs");
  } catch (error) {
    console.log("require threw", error.name);
  }
  try {
    await import("./cycle-a.mjs");
  } catch (error) {
    console.log("import threw", error.name);
  }
})();

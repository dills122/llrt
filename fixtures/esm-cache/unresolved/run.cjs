// Runs in a copy of this folder, passed as the first argument
const { writeFileSync } = require("fs");

(async () => {
  try {
    require("./entry.mjs");
  } catch {
    console.log("require threw");
  }
  for (let i = 1; i <= 3; i++) {
    try {
      await import("./entry.mjs");
    } catch {
      console.log(`import ${i} threw`);
    }
  }
  writeFileSync(`${process.argv[2]}/generated.mjs`, "export default 1;\n");
  const { a } = await import("./entry.mjs");
  console.log(`a = ${a}`);
})();

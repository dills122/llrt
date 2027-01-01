const { writeFileSync } = require("fs");

const dir = process.argv[2];

const load = (name) => {
  try {
    require(`${dir}/${name}.mjs`);
    console.log(`${name} loaded`);
  } catch {
    console.log(`${name} threw`);
  }
};

load("root");
writeFileSync(`${dir}/written-later.mjs`, "export default 1;\n");
load("back");
load("inner");

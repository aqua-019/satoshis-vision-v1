// node build.mjs: puts the storm and the ribbon's changes into one page
import fs from "node:fs";
const read = (f) => fs.readFileSync(f, "utf8").trim();
fs.writeFileSync("fee-storm.html", read("page.html").replace("/*RIBBON*/", () => read("ribbon.css")).replace("/*STORM*/", () => read("storm.js")) + "\n");

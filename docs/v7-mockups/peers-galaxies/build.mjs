// node build.mjs: puts data, scene and page into one file
import fs from "node:fs";
const read = (f) => fs.readFileSync(f, "utf8").trim();
fs.writeFileSync("peers-galaxies.html", read("page.html").replace("/*DATA*/", () => read("data.js")).replace("/*SCENE*/", () => read("scene.js")).replace("/*PAGE*/", () => read("page.js")) + "\n");

// Builds index.html (and the same file as dist/WildPlanet.html): one self-contained page that runs offline.
// Edit src/template.html, style.css and src/*.js, not the built index.html.
import * as esbuild from "esbuild";
import fs from "fs";
await esbuild.build({ entryPoints: ["src/main.js"], bundle: true, format: "iife", outfile: "dist/game.js",
  minify: !process.argv.includes("--dev"), target: ["safari16", "chrome110"], logLevel: "warning" });
const css = fs.readFileSync("style.css", "utf8"), js = fs.readFileSync("dist/game.js", "utf8");
let html = fs.readFileSync("src/template.html", "utf8");
html = html.replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}\n</style>`);
html = html.replace('<script src="game.js"></script>', () => `<script>\n${js.replace(/<\/script/g, "<\\/script")}\n</script>`);
fs.writeFileSync("index.html", html);
fs.writeFileSync("dist/WildPlanet.html", html);
fs.rmSync("dist/game.js");
console.log(`dist/WildPlanet.html ${(html.length / 1e6).toFixed(1)} MB`);

// Builds dist/RacingStars.html: one self-contained file (game code, 3D cars, styles) that runs offline.
// Usage: npm run build      (after: npm install)
import * as esbuild from "esbuild";
import fs from "fs";

const dev = process.argv.includes("--dev");
await esbuild.build({
  entryPoints: ["src/main.js"], bundle: true, format: "iife", outfile: "dist/game.js",
  loader: { ".glb": "binary" }, minify: !dev, sourcemap: dev, target: ["safari16", "chrome110"], logLevel: "warning",
});
const css = fs.readFileSync("style.css", "utf8");
const js = fs.readFileSync("dist/game.js", "utf8");
let html = fs.readFileSync("index.html", "utf8");
html = html.replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}\n</style>`);
html = html.replace(/<script src="game\.js"[^>]*><\/script>/, () => `<script>\n${js.replace(/<\/script/g, "<\\/script")}\n</script>`);
fs.writeFileSync("dist/RacingStars.html", html);
fs.copyFileSync("index.html", "dist/index.html");
fs.copyFileSync("style.css", "dist/style.css");
console.log(`dist/RacingStars.html  ${(html.length / 1e6).toFixed(1)} MB`);

// Prepends "use client" to bundles (bundlers strip module-level directives)
// and ships the stylesheet alongside the JS.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";

for (const file of ["dist/index.js", "dist/index.cjs"]) {
  const code = readFileSync(file, "utf8");
  if (!code.startsWith('"use client"')) writeFileSync(file, `"use client";\n${code}`);
}
copyFileSync("src/styles.css", "dist/styles.css");

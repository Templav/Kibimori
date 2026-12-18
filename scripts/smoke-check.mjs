import fs from "node:fs";
import path from "node:path";

const roots = ["src"];
const files = [];

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith(".js")) files.push(full);
  }
}

for (const r of roots) walk(r);

if (!files.length) {
  console.error("No JS files found under src/");
  process.exit(1);
}

console.log(`Smoke check OK: ${files.length} module(s) found under src/`);

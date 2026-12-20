import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const files = [];
function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith(".js")) files.push(full);
  }
}
walk("src");

const tmpFile = path.join(os.tmpdir(), "kibimori-check-" + process.pid + ".mjs");
let failures = 0;

for (const file of files) {
  const buf = fs.readFileSync(file);
  const text = buf.toString("utf8");
  fs.writeFileSync(tmpFile, buf);
  const res = spawnSync(process.execPath, ["--check", tmpFile], { encoding: "utf8" });
  if (res.status !== 0) {
    failures++;
    const rawErr = res.stderr ? res.stderr : "";
    const errOut = rawErr.replaceAll(tmpFile, file);
    console.error("\n[SYNTAX ERROR] " + file);
    console.error(errOut.trim());
    const m = errOut.match(/:(\d+)/);
    if (m) {
      const lineNo = Number(m[1]);
      const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
      const start = Math.max(0, lineNo - 3);
      const end = Math.min(lines.length, lineNo + 3);
      for (let i = start; i < end; i++) {
        const mark = (i + 1 === lineNo) ? ">> " : "   ";
        console.error(mark + String(i + 1).padStart(4) + ": " + lines[i]);
      }
    }
  }
}

try { fs.unlinkSync(tmpFile); } catch {}
if (failures > 0) {
  console.error("\nSmoke check FAILED: " + failures + " file(s) with syntax errors.");
  process.exit(1);
}
console.log("Smoke check OK: " + files.length + " ES module(s) syntax-checked under src/");

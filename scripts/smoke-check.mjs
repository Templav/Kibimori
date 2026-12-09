import { spawn } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import http from 'node:http';
import { dirname, join, resolve } from 'node:path';

const url = process.env.KIBIMORI_URL || 'http://localhost:5500';
const root = process.cwd();

function collectJsFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...collectJsFiles(full));
    else if (entry.endsWith('.js')) out.push(full);
  }
  return out;
}

function stripModuleSyntaxForCheck(source) {
  return source
    .replace(/(^|\r?\n)[ \t]*import\s+[\s\S]*?\bfrom\s+['"][^'"]+['"]\s*;?/g, '$1')
    .replace(/(^|\r?\n)[ \t]*import\s+['"][^'"]+['"]\s*;?/g, '$1')
    .replace(/(^|\r?\n)[ \t]*export\s+[\s\S]*?\bfrom\s+['"][^'"]+['"]\s*;?/g, '$1')
    .replace(/(^|\r?\n)[ \t]*export\s+(default\s+)?/g, '$1');
}

function extractExportedNames(source) {
  const names = new Set();
  const declRe = /(?:^|\r?\n)[ \t]*export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)/g;
  let m;
  while ((m = declRe.exec(source)) !== null) names.add(m[1]);

  const listRe = /(?:^|\r?\n)[ \t]*export\s*\{([\s\S]*?)\}/g;
  while ((m = listRe.exec(source)) !== null) {
    for (const part of m[1].split(',')) {
      const cleaned = part.trim();
      if (!cleaned) continue;
      const asParts = cleaned.split(/\s+as\s+/);
      names.add((asParts[1] || asParts[0]).trim());
    }
  }
  return names;
}

function httpGetStatus(fullUrl) {
  return new Promise((resolveReq, rejectReq) => {
    const req = http.get(fullUrl, { headers: { Connection: 'close' } }, (res) => {
      res.resume();
      res.on('end', () => resolveReq(res.statusCode || 0));
    });
    req.setTimeout(2500, () => {
      req.destroy(new Error('Request timed out'));
    });
    req.on('error', rejectReq);
  });
}

const jsFiles = collectJsFiles(join(root, 'js'));
const exportMap = new Map();
const sourceMap = new Map();

for (const file of jsFiles) {
  const src = readFileSync(file, 'utf8');
  sourceMap.set(resolve(file), src);
  exportMap.set(resolve(file), extractExportedNames(src));
  try {
    new Function(stripModuleSyntaxForCheck(src));
  } catch (err) {
    throw new Error(`SyntaxError in ${file}: ${err.message}`);
  }
}

for (const [file, src] of sourceMap.entries()) {
  const namedRe = /(?:^|\r?\n)[ \t]*(?:import|export)\s*\{([\s\S]*?)\}\s*from\s*['"](\.[^'"]+)['"]/g;
  let m;
  while ((m = namedRe.exec(src)) !== null) {
    const target = resolve(dirname(file), m[2]);
    if (!existsSync(target)) {
      throw new Error(`Broken import in ${file}: "${m[2]}" does not exist`);
    }
    const targetExports = exportMap.get(target) || new Set();
    for (const item of m[1].split(',')) {
      const cleaned = item.trim();
      if (!cleaned) continue;
      const importedName = cleaned.split(/\s+as\s+/)[0].trim();
      if (!targetExports.has(importedName)) {
        throw new Error(`Missing export "${importedName}" in ${target} (imported by ${file})`);
      }
    }
  }
}

// Verify every static getElementById(...) in inputBindings.js exists in index.html
const indexHtmlText = readFileSync(join(root, 'index.html'), 'utf8');
const inputBindingsText = readFileSync(join(root, 'js', 'ui', 'inputBindings.js'), 'utf8');
const idRe = /getElementById\(['"]([A-Za-z0-9_-]+)['"]\)/g;
let idMatch;
while ((idMatch = idRe.exec(inputBindingsText)) !== null) {
  const id = idMatch[1];
  if (!indexHtmlText.includes(`id="${id}"`)) {
    throw new Error(`Missing DOM element id="${id}" in index.html (referenced by js/ui/inputBindings.js)`);
  }
}

JSON.parse(readFileSync(join(root, 'assets', 'manifest.json'), 'utf8'));

async function isServerReachable() {
  try {
    const status = await httpGetStatus(url + '/');
    return status >= 200 && status < 500;
  } catch {
    return false;
  }
}

let spawnedServer = null;
if (!(await isServerReachable())) {
  spawnedServer = spawn('python', ['-m', 'http.server', '5500'], {
    cwd: root,
    stdio: 'ignore',
    detached: false
  });
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 150));
    if (await isServerReachable()) break;
  }
}

try {
  for (const route of ['/', '/css/styles.css', '/js/main.js', '/assets/manifest.json']) {
    const status = await httpGetStatus(url + route);
    if (status < 200 || status >= 400) {
      throw new Error(`${route} returned HTTP ${status} from ${url}`);
    }
  }
  console.log(`OK — Checked ${jsFiles.length} ES modules, verified all named exports/imports, manifest JSON, and HTTP 200 at ${url}`);
} finally {
  if (spawnedServer) spawnedServer.kill();
}
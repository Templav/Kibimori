import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const url = process.env.KIBIMORI_URL || 'http://localhost:5500';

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
    // Strip single-line and multi-line `import ... from '...'`
    .replace(/(^|\r?\n)[ \t]*import\s+[\s\S]*?\bfrom\s+['"][^'"]+['"]\s*;?/g, '$1')
    // Strip side-effect `import '...'`
    .replace(/(^|\r?\n)[ \t]*import\s+['"][^'"]+['"]\s*;?/g, '$1')
    // Strip re-exports `export { ... } from '...'` and `export * from '...'`
    .replace(/(^|\r?\n)[ \t]*export\s+[\s\S]*?\bfrom\s+['"][^'"]+['"]\s*;?/g, '$1')
    // Strip `export ` keywords on declarations
    .replace(/(^|\r?\n)[ \t]*export\s+(default\s+)?/g, '$1');
}

const jsFiles = collectJsFiles(join(process.cwd(), 'js'));
let checked = 0;

for (const file of jsFiles) {
  const src = readFileSync(file, 'utf8');
  const candidate = stripModuleSyntaxForCheck(src);
  new Function(candidate);
  checked += 1;
}

for (const route of ['/', '/css/styles.css', '/js/main.js']) {
  const res = await fetch(url + route);
  if (!res.ok) {
    throw new Error(`${route} returned HTTP ${res.status} from ${url}`);
  }
}

console.log(`OK — Checked ${checked} ES modules and verified HTTP 200 on core routes at ${url}`);
#!/usr/bin/env node
/**
 * Caleto Track rename helper.
 *
 *   node scripts/caleto/rename.mjs "Dub" "Caleto Track"          # first rebrand (already done)
 *   node scripts/caleto/rename.mjs "Caleto Track" "New Name"     # if the name changes later
 *   add --dry to only list what would change.
 *
 * Swaps the product name inside user-visible UI copy and emails.
 * It never touches:
 *   - anything under an (ee) folder (commercial, not used by us)
 *   - LICENSE / NOTICE files, copyright or licence lines
 *   - code identifiers (imports, `new Dub()`, the Dub-Signature header, etc.)
 *   - tests, scripts, docs guides and node_modules
 * Also update BRAND.name in packages/utils/src/constants/brand.ts.
 */
import fs from "node:fs";
import path from "node:path";

const [, , from, to, ...flags] = process.argv;
if (!from || !to) {
  console.error('usage: node scripts/caleto/rename.mjs "<old name>" "<new name>" [--dry]');
  process.exit(1);
}
const dry = flags.includes("--dry");
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const dirs = [
  "apps/web/app",
  "apps/web/ui",
  "apps/web/lib",
  "packages/ui/src",
  "packages/email/src",
];
const skipDir = (p) =>
  /node_modules|\(ee\)|[\\/]tests?[\\/]|[\\/]scripts[\\/]|[\\/]guides[\\/]/.test(p);
const skipLine = (l) =>
  /copyright|licen[cs]e|agpl|^\s*import\s|from\s+["']dub["']|^\s*(\/\/|\*|\/\*)/i.test(l);

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// "Dub.co" (brand used as a name) first, then the bare word.
const patterns = [
  new RegExp(`\\b${esc(from)}\\.co\\b(?![/\\w])`, "g"),
  new RegExp(
    `(?<!new |\\{ |\\w[-.])\\b${esc(from)}\\b(?!-Signature|\\(|\\.\\w|[-_]?[A-Za-z])`,
    "g",
  ),
];

let files = 0,
  hits = 0;
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (skipDir(p)) continue;
    if (e.isDirectory()) walk(p);
    else if (/\.(tsx?|mdx?)$/.test(e.name)) fix(p);
  }
}
function fix(p) {
  const src = fs.readFileSync(p, "utf8");
  let n = 0;
  const out = src
    .split("\n")
    .map((l) => {
      if (skipLine(l)) return l;
      for (const re of patterns)
        l = l.replace(re, () => {
          n++;
          return to;
        });
      return l;
    })
    .join("\n");
  if (n) {
    files++;
    hits += n;
    console.log(`${n}\t${path.relative(root, p)}`);
    if (!dry) fs.writeFileSync(p, out);
  }
}
for (const d of dirs) walk(path.join(root, d));
console.log(`${dry ? "[dry] " : ""}${hits} replacements in ${files} files`);

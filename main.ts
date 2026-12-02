import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Deterministic source inventory for the offline game; omit timestamps and generated randomness.
const root = join(dirname(fileURLToPath(import.meta.url)), 'game');
const files = [];
function visit(dir) {
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) visit(path);
    else {
      const bytes = readFileSync(path);
      files.push({
        path: relative(root, path).split(sep).join('/'),
        bytes: bytes.length,
        sha256: createHash('sha256').update(bytes).digest('hex'),
      });
    }
  }
}
visit(root);
process.stdout.write(`${JSON.stringify({ name: 'SHOULDERFALL', files }, null, 2)}\n`);

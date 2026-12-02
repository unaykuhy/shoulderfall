import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

// Deterministic source inventory for the offline game; omit timestamps and generated randomness.
const root = join(process.cwd(), 'game');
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

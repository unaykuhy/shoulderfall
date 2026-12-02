import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const root = resolve('game');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
};
const server = createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname); }
  catch { res.writeHead(400).end('Bad request'); return; }
  const requested = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
  if (requested !== root && !requested.startsWith(root + sep)) {
    res.writeHead(403).end('Forbidden'); return;
  }
  try {
    const info = statSync(requested);
    if (!info.isFile()) { res.writeHead(404).end('Not found'); return; }
  } catch { res.writeHead(404).end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': types[extname(requested)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(requested).pipe(res);
});
const port = Number(process.env.PORT ?? 4173);
server.listen(port, '127.0.0.1', () => process.stdout.write(`SHOULDERFALL serving at http://localhost:${port}\n`));

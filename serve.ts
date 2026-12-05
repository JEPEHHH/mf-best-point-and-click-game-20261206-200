// A tiny static server for the game/ directory, used only to take screenshots.
// It serves files under game/ from the current working directory, nothing else. No build,
// no install: Node 22 alone, no module outside the standard library.
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { createHash } from 'node:crypto';

const GAME = resolve('game');

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
};

const server = createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname = url.pathname;
  // Normalise: strip the query and hash, then decode.
  pathname = decodeURIComponent(pathname);
  // Allow only paths under game/.
  const target = join(GAME, pathname);
  const normalised = resolve(target);
  if (!normalised.startsWith(GAME + '/') && normalised !== GAME) {
    res.statusCode = 404;
    res.end('not found');
    return;
  }
  let st;
  try {
    st = statSync(target);
  } catch {
    res.statusCode = 404;
    res.end('not found');
    return;
  }
  if (st.isDirectory()) {
    // Serve index.html from the directory if it exists.
    const index = join(target, 'index.html');
    try {
      const is = statSync(index);
      if (is.isFile()) {
        sendFile(res, index, 'text/html; charset=utf-8');
        return;
      }
    } catch {
      // No index.html: list the directory? For screenshots we don't need that.
    }
    res.statusCode = 404;
    res.end('not found');
    return;
  }
  if (!st.isFile()) {
    res.statusCode = 404;
    res.end('not found');
    return;
  }
  const ext = extname(target).toLowerCase();
  const mime = MIME[ext] ?? 'application/octet-stream';
  sendFile(res, target, mime);
});

function sendFile(res, path, mime) {
  let data;
  try {
    data = readFileSync(path);
  } catch {
    res.statusCode = 500;
    res.end('error');
    return;
  }
  const etag = createHash('sha256').update(data).digest('hex');
  const reqETag = res.getHeader('etag');
  if (reqETag && reqETag === etag) {
    res.statusCode = 304;
    res.end();
    return;
  }
  res.setHeader('content-type', mime);
  res.setHeader('etag', etag);
  res.setHeader('cache-control', 'no-cache');
  res.statusCode = 200;
  res.end(data);
}

const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 8080;
server.listen(port, '127.0.0.1', () => {
  // Print the URL so a caller can point a renderer at it.
  console.log(`http://localhost:${port}/`);
});

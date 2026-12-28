import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const body = readFileSync(new URL('./docs/index.html', import.meta.url));
createServer((req, res) => {
  if (req.method !== 'GET' || req.url !== '/') return res.writeHead(404).end();
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}).listen(46917, '127.0.0.1', () => console.log('http://127.0.0.1:46917/'));

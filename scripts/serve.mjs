import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const f = path.resolve(import.meta.dirname, '../dist/index.html');
http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(fs.readFileSync(f)); }).listen(5173, '127.0.0.1', () => console.log('http://localhost:5173'));

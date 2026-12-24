// Servidor local simples: node servidor.js e abra http://localhost:5180
const http = require('http'), fs = require('fs'), path = require('path');
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x').pathname, f = path.join(__dirname, u === '/' ? 'index.html' : path.normalize(u));
  if (!f.startsWith(__dirname + path.sep) || !tipos[path.extname(f)]) { r.writeHead(404); return r.end(); }
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': tipos[path.extname(f)], 'Cache-Control': 'no-store' }); r.end(d); });
}).listen(5180, '127.0.0.1');

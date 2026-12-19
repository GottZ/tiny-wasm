// Serves a built site (dist/) on 127.0.0.1 with the live site's headers, so the
// other tests can run before anything is installed. Prints the URL, then serves
// until stopped. Usage: node test/serve.cjs DIR [PORT]
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.resolve(process.argv[2] || 'dist');
const port = Number(process.argv[3] || 0);
const CSP = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; " +
  "img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const TYPES = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.txt': 'text/plain',
};
const isFile = (file) => {
  try { return fs.statSync(file).isFile(); } catch { return false; }
};
http.createServer((req, res) => {
  let name;
  try { name = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { name = '/'; }
  if (name.endsWith('/')) name += 'index.html';
  const file = path.join(root, name);
  const headers = { 'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff' };
  if (!file.startsWith(root + path.sep) || !isFile(file)) {
    res.writeHead(404, { ...headers, 'Content-Type': 'text/plain; charset=UTF-8' });
    res.end('not found\n');
    return;
  }
  const type = TYPES[path.extname(file)] || 'application/octet-stream';
  res.writeHead(200, { ...headers, 'Content-Type': type + '; charset=UTF-8' });
  fs.createReadStream(file).pipe(res);
}).listen(port, '127.0.0.1', function () {
  console.log('http://127.0.0.1:' + this.address().port + '/');
});

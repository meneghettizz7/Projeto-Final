const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 3000);
const ROOT = path.join(__dirname, 'ParkControl');
const API_KEY = process.env.PARKCONTROL_API_KEY || 'ParkControl123';
let estado = { slots: [null,null,null,null], gateOpen: false, lastSeen: 0 };
const MIME = { '.webmanifest':'application/manifest+json; charset=utf-8', '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'application/javascript; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.svg':'image/svg+xml' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname === '/api/status') {
    const online = Date.now() - estado.lastSeen < 8000;
    res.writeHead(200, { 'Content-Type':'application/json', 'Cache-Control':'no-store' });
    return res.end(JSON.stringify({ slots: online ? estado.slots : [null,null,null,null], gateOpen: online ? estado.gateOpen : null, online, lastSeen: estado.lastSeen || null }));
  }
  if (req.method === 'POST' && url.pathname === '/api/sensors') {
    if (req.headers['x-api-key'] !== API_KEY) { res.writeHead(401); return res.end('Unauthorized'); }
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 2048) req.destroy(); });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        if (!Array.isArray(data.slots) || data.slots.length !== 4 || !data.slots.every(x => x === null || typeof x === 'boolean') || typeof data.gateOpen !== 'boolean') throw new Error('Estado inválido');
        estado = { slots: data.slots, gateOpen: data.gateOpen, lastSeen: Date.now() };
        res.writeHead(200, { 'Content-Type':'application/json' });
        res.end(JSON.stringify({ ok:true }));
      } catch (e) { res.writeHead(400); res.end('JSON inválido'); }
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end('Method Not Allowed'); }
  let requested = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  const file = path.resolve(ROOT, '.' + requested);
  if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT, 'index.html')) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, content) => {
    if (err) { res.writeHead(404); return res.end('Not Found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control':'no-cache' });
    if (req.method === 'HEAD') return res.end();
    res.end(content);
  });
});
server.listen(PORT, '0.0.0.0', () => console.log(`ParkControl disponível na porta ${PORT}`));

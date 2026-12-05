const { createServer } = require('node:http');
const { randomBytes } = require('node:crypto');
const { createReadStream } = require('node:fs');
const { stat } = require('node:fs/promises');
const { resolve, sep, extname } = require('node:path');
const { studioRenderer } = require('./studio-renderer.cjs');

const address = '127.0.0.1';
const port = 17650;
const origin = 'http://' + address + ':' + port;
const maxBody = 12 * 1024 * 1024;
const mime = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.pdf': 'application/pdf', '.wav': 'audio/wav', '.mp3': 'audio/mpeg',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const bridge = `const niemiTab=crypto.randomUUID();
window.niemiNativePlugins=Object.freeze({onKey(handler){
 const events=new EventSource('/_keys?tab='+niemiTab);
 events.onmessage=event=>handler(JSON.parse(event.data));
},async request(command,args={}){
 const response=await fetch('/_plugin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({command,args,tab:niemiTab})});
 const reply=await response.json();
 if(!response.ok)throw Error(reply.error||'플러그인 호스트 연결 실패');
 return reply.value;
}});
document.addEventListener('DOMContentLoaded',()=>{
 const menu=document.createElement('button');
 menu.type='button';menu.className='btn';menu.textContent='오디오 설정';
 menu.onclick=()=>window.dispatchEvent(new Event('niemi:audio-options'));
 document.getElementById('ngDesignActions')?.append(menu);
});`;

async function browserHost(directory, work) {
  const html = studioRenderer(directory, true);
  const session = randomBytes(32).toString('hex');
  const clients = new Map();
  const tabId = /^[0-9a-f-]{36}$/;
  let entryCode;
  const server = createServer(async (req, res) => {
    const send = (status, type, body) => res.writeHead(status, { 'Content-Type': type }).end(body);
    const json = (status, value) => send(status, 'application/json; charset=utf-8', JSON.stringify(value));
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    try {
      if (req.headers.host !== address + ':' + port) return json(403, { error: 'Forbidden host' });
      const url = new URL(req.url, origin);
      if (req.method === 'GET' && url.pathname === '/_connect' && entryCode && url.searchParams.get('code') === entryCode) {
        entryCode = undefined;
        res.setHeader('Set-Cookie', 'niemi-host=' + session + '; Path=/; HttpOnly; SameSite=Strict');
        return res.writeHead(303, { Location: '/' }).end();
      }
      const cookies = (req.headers.cookie || '').split(';').map(x => x.trim());
      if (!cookies.includes('niemi-host=' + session)) return json(401, { error: '앱의 플러그인 메뉴에서 브라우저 호스트를 다시 여세요.' });
      if (req.method === 'GET' && url.pathname === '/_keys') {
        const tab = url.searchParams.get('tab');
        if (!tabId.test(tab || '') || clients.size >= 32) return json(400, { error: 'Invalid browser tab' });
        clients.get(tab)?.end();
        res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8' });
        res.write(': connected\n\n');
        clients.set(tab, res);
        const keepalive = setInterval(() => res.write(': connected\n\n'), 15000);
        res.on('close', () => {
          clearInterval(keepalive);
          if (clients.get(tab) === res) clients.delete(tab);
        });
        return;
      }
      if (req.method === 'POST' && url.pathname === '/_plugin') {
        if (req.headers.origin !== origin || req.headers['content-type'] !== 'application/json')
          return json(403, { error: 'Forbidden request' });
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > maxBody) return json(413, { error: 'Plug-in request too large' });
          chunks.push(chunk);
        }
        const { command, args, tab } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (typeof tab !== 'string' || !tabId.test(tab) || typeof command !== 'string' || !args || Array.isArray(args) || typeof args !== 'object')
          return json(400, { error: 'Invalid plug-in request' });
        if (command !== 'scan') {
          if (typeof args.instance !== 'string' || !/^insert-[0-9]+$/.test(args.instance))
            return json(400, { error: 'Invalid plug-in instance' });
          args.instance = 'web-' + tab + ':' + args.instance;
        }
        return json(200, { value: await work(command, args) });
      }
      if (req.method !== 'GET') return json(405, { error: 'Method not allowed' });
      if (url.pathname === '/' || url.pathname === '/index.html') return send(200, 'text/html; charset=utf-8', html);
      if (url.pathname === '/desktop-browser-bridge.js') return send(200, 'text/javascript', bridge);
      const file = resolve(directory, '.' + decodeURIComponent(url.pathname));
      if (!file.startsWith(directory + sep)) return json(404, { error: 'Not found' });
      const info = await stat(file).catch(() => null);
      if (!info?.isFile()) return json(404, { error: 'Not found' });
      res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Content-Length': info.size });
      createReadStream(file).on('error', () => res.destroy()).pipe(res);
    } catch (error) {
      if (!res.headersSent) json(400, { error: error.message });
      else res.destroy();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, address, resolve);
  });
  return {
    url() {
      entryCode = randomBytes(32).toString('hex');
      return origin + '/_connect?code=' + entryCode;
    },
    key(event) {
      const match = /^web-([0-9a-f-]{36}):(insert-[0-9]+)$/.exec(event.instance);
      if (match) clients.get(match[1])?.write('data: ' + JSON.stringify({ ...event, instance: match[2] }) + '\n\n');
    },
    close() { server.closeAllConnections(); server.close(); },
  };
}

module.exports = { browserHost };

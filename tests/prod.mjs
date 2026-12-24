// Grahak wali build: node tests/prod.mjs (khud build karta hai, farzi key pair ke sath)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.PW_ROOT || import.meta.url)('playwright'), root = path.join(import.meta.dirname, '..');
const build = (key) => execFileSync('node', ['build.mjs', 'test'], { cwd: root, env: { ...process.env, CHANNEL: 'prod', PUBLIC_KEY: key || '' } });
const serve = (d) => new Promise((ok) => { const s = http.createServer((q, r) => { const f = path.join(root, 'out', d, 'www', q.url === '/' ? 'index.html' : q.url); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { html: 'text/html', js: 'text/javascript', css: 'text/css' }[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0, () => ok(s)); });
build(); assert.ok(!fs.existsSync(path.join(root, 'out/app'))); const b = await chromium.launch();
const open = async (s, native) => { const c = await b.newContext({ viewport: { width: 360, height: 740 }, acceptDownloads: true }); await c.addInitScript((n) => { window.opened = []; window.open = (u) => window.opened.push(decodeURIComponent(u)); if (n) window.Capacitor = { isNativePlatform: () => true, Plugins: { GDrive: {} } }; }, native); const p = await c.newPage(); await p.goto(`http://localhost:${s.address().port}/`); await p.waitForSelector('#app main'); return p; };
const sk = await serve('keymaker'), k = await open(sk);
for (const [i, v] of [['pin', '123456'], ['pin2', '123456'], ['mp', 'master-pass'], ['mp2', 'master-pass']]) await k.fill('#' + i, v);
await k.click('[data-act=setup]'); await k.waitForSelector('[data-act=backup]'); const [dl] = await Promise.all([k.waitForEvent('download'), k.click('.warn[data-act=backup]')]); await dl.path();
await k.click('[data-go=settings]'); assert.ok(!/TEST/.test(await k.innerText('#app'))); const pub = (await k.innerText('#pub')).replace('ZKP1.', ''); await k.click('[data-act=back]');
build(pub); const a = await open(await serve('app'), true);
await a.fill('#gmail', 'asal@gmail.com'); await a.click('[data-act=reg1]'); await a.click('[data-v=pinjra]'); await a.fill('#r-name', 'Asal Pinjra'); await a.fill('#r-mobile', '0300-1231234'); await a.click('[data-act=reg3]');
await a.click('.yellow[data-go=license]'); const t = await a.innerText('#app'); assert.ok(/Demo: 14 din/.test(t) && !/test|Key Maker jorein/i.test(t));
await a.click('[data-act=reqwa]'); const ask = (await a.evaluate(() => window.opened.at(-1))).split('?text=')[1];
await k.click('.btn[data-act=new]'); await k.fill('.sheet [data-f=t]', ask); await k.click('[data-ok]'); await k.click('.sheet [data-v=life]'); await k.fill('.sheet [data-f=price]', '12000'); await k.click('[data-ok]'); await k.click('[data-act=send]');
await a.fill('#key', await k.evaluate(() => window.opened.at(-1))); await a.click('[data-act=usekey]'); await a.getByText('Lifetime').first().waitFor(); await a.reload(); await a.waitForSelector('#app main'); assert.ok(!/Demo/.test(await a.innerText('#app')));
console.log('Grahak wali build theek: demo, WhatsApp message, key, lifetime license.'); await b.close(); process.exit(0);

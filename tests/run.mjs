// Dono apps ko asal grahak ki tarah chala kar dekhta hai. npm test
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const req = createRequire(process.env.PW_ROOT || import.meta.url);
const { chromium } = req('playwright');
const root = path.join(import.meta.dirname, '../out'), shots = process.env.SHOTS;
const TY = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
const serve = (dir) => new Promise((ok) => { const s = http.createServer((q, r) => { const f = path.join(root, dir, 'www', q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TY[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0, () => ok(s)); });
const S = { app: await serve('app'), keymaker: await serve('keymaker') };
const br = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const miss = new Set(), errors = []; let n = 0;
const ok = (t) => console.log(`${++n}. ${t}`);
const drive = new Map(); let fid = 0; // naqli Google Drive
const phone = async (app, at, google) => {
  const c = await br.newContext({ viewport: { width: 360, height: 740 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  if (app === 'app') { await c.exposeFunction('__miss', (w) => miss.add(w)); await c.addInitScript(() => { window.__trace = 1; }); }
  await c.addInitScript(() => { window.opened = []; window.open = (u) => { window.opened.push(u); }; });
  if (google) {
    await c.addInitScript((g) => { window.Capacitor = { isNativePlatform: () => true, Plugins: { GDrive: { authorize: async (o) => { if (window.__fail) throw Object.assign(new Error('x'), { code: window.__fail }); return { token: g }; } } } }; }, google);
    await c.route('https://www.googleapis.com/**', async (rt) => {
      const q = rt.request(), u = new URL(q.url()), h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, js = (o) => rt.fulfill({ headers: h, json: o });
      if (q.method() === 'OPTIONS') return rt.fulfill({ status: 204, headers: h });
      const me = q.headers().authorization.slice(7); if (!drive.has(me)) drive.set(me, new Map()); const d = drive.get(me), id = u.pathname.split('/').pop();
      if (u.pathname.endsWith('userinfo')) return js({ email: me });
      if (q.method() === 'POST') { const b = q.postDataBuffer(), sep = b.indexOf('\r\n\r\n'), e1 = b.indexOf('\r\n--', sep), s2 = b.indexOf('\r\n\r\n', e1), e2 = b.lastIndexOf('\r\n--'), n2 = JSON.parse(b.subarray(sep + 4, e1)); assert.deepEqual(n2.parents, ['appDataFolder']); d.set('f' + ++fid, { name: n2.name, body: b.subarray(s2 + 4, e2) }); return js({ id: 'f' + fid }); }
      if (q.method() === 'PATCH') { if (u.pathname.startsWith('/upload')) d.get(id).body = q.postDataBuffer(); else d.get(id).name = q.postDataJSON().name; return js({}); }
      if (u.searchParams.get('alt')) return rt.fulfill({ headers: h, body: d.get(id).body });
      return js({ files: [...d].map(([i2, f]) => ({ id: i2, name: f.name })) });
    });
  }
  const p = await c.newPage(); if (at) await p.clock.setFixedTime(at);
  p.on('pageerror', (e) => errors.push(app + ': ' + e.message)); p.on('console', (m) => m.type() === 'error' && !/favicon|404/.test(m.text()) && errors.push(app + ': ' + m.text()));
  await p.goto(`http://localhost:${S[app].address().port}/`); await p.waitForSelector('#app main');
  const h = {
    p, tap: (t) => p.locator('#app').getByRole('button', { name: t }).first().click(), act: (a, v) => p.click(`#app [data-act="${a}"]${v == null ? '' : `[data-v="${v}"]`}`),
    set: (b, v) => p.fill(`[data-b="${b}"]`, String(v)), f: (k, v) => p.fill(`.sheet [data-f="${k}"]`, String(v)), ok: () => p.click('.sheet [data-ok]'), yes: () => p.click('.sheet [data-y]'), pick: (v) => p.click(`.sheet [data-v="${v}"]`),
    text: () => p.innerText('#app'), has: (t) => p.locator('#app', { hasText: t }).waitFor({ timeout: 4000 }), toast: (t) => p.locator('.toast', { hasText: t }).first().waitFor({ timeout: 6000 }),
    shot: async (x) => { if (shots) { await p.evaluate(() => document.querySelectorAll('.toast').forEach((t) => t.remove())); await p.screenshot({ path: `${shots}/${x}.png` }); } },
    wide: async (x) => { const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(w <= 0, `${x} screen se bahar: ${w}px`); },
    last: () => p.evaluate(() => decodeURIComponent(window.opened.at(-1) || '')), go: (r) => p.click(`[data-root="${r}"]`),
  };
  return h;
};
const register = async (a, { gmail = 'ali@gmail.com', cat = 'pinjra', name = 'Ali Pinjra House' } = {}) => {
  await a.p.fill('#gmail', gmail); await a.act('reg1'); await a.shot('02-kaam'); await a.act('cat', cat);
  if (cat === 'other') await a.p.fill('#r-catName', 'Aluminium');
  await a.p.fill('#r-name', name); await a.p.fill('#r-owner', 'Ali'); await a.p.fill('#r-mobile', '0300-1112223'); await a.p.fill('#r-address', 'Main Bazar'); await a.act('reg3'); await a.has(name);
};
const T0 = new Date('2026-12-23T12:00:00+05:00'), day = (d) => new Date(T0.getTime() + d * 86400000);

// ---- Zahi Order ----
const a = await phone('app', T0); await a.shot('01-login');
await register(a); await a.has('Demo: 14 din baqi'); await a.wide('home'); ok('Registration aur 14 din demo');
await a.act('new');
await a.set('name', 'Ahmed'); await a.set('mobile', '0301-2223334'); await a.act('iname', 'Murghi pinjra');
await a.set('items.0.l', 2); await a.set('items.0.w', 3); await a.set('items.0.qty', 4); await a.set('items.0.rate', 3500);
await a.act('more'); await a.set('items.0.f.Rang', 'Sabz'); await a.set('items.0.f.Khanay (portion)', 4); await a.act('acc', 'Pahiye'); await a.shot('04-tafseel'); await a.wide('tafseel');
await a.act('addfield'); await a.f('name', 'Taalay ka number'); await a.ok(); await a.p.waitForSelector('[data-b="items.0.f.Taalay ka number"]'); ok('Apna khana add hota hai');
await a.act('addextra'); await a.f('name', 'Extra taala'); await a.f('amount', 300); await a.p.check('.sheet [data-f=r]'); await a.shot('05-add'); await a.ok();
for (const [x, q, r] of [['Jaali', 40, 100], ['Pipe', 60, 60], ['Mazdoori', 4, 200]]) { await a.act('addcost'); await a.f('name', x); await a.f('qty', q); await a.f('rate', r); await a.ok(); await a.p.waitForSelector('.sheet', { state: 'detached' }); }
await a.set('kiraya', 500); await a.set('adv', 5000);
assert.match(await a.p.innerText('#tot'), /14,800[\s\S]*5,000[\s\S]*9,800[\s\S]*8,400[\s\S]*5,900/); ok('Total 14,800, baqaya 9,800, laagat 8,400, munafa 5,900');
await a.act('voice'); await a.p.waitForTimeout(700); await a.act('voice'); await a.p.waitForSelector('audio[src]'); ok('Awaaz ka note');
const [fc] = await Promise.all([a.p.waitForEvent('filechooser'), a.act('photo')]); await fc.setFiles(path.join(import.meta.dirname, '../native/icons/app.png')); await a.p.waitForSelector('img[src^=blob]'); ok('Tasveer');
await a.act('saveprod'); await a.f('name', 'Murghi 4 khanay'); await a.ok(); await a.toast('Product ban gaya');
await a.act('saveorder'); await a.has('Order 101'); await a.has('Rs 9,800'); await a.shot('06-order'); await a.wide('order');
await a.act('receipt'); await a.p.waitForSelector('.sheet img'); await a.shot('07-receipt');
let [dl] = await Promise.all([a.p.waitForEvent('download'), a.yes()]); if (shots) await dl.saveAs(`${shots}/receipt.png`); ok('Receipt ki tasveer');
await a.act('pay'); await a.f('amount', 2000); await a.ok(); await a.has('Rs 7,800');
await a.act('remind'); await a.pick('wa'); assert.match(await a.last(), /wa\.me\/923012223334[\s\S]*Baqaya: Rs 7,800/); ok('Wasooli aur yaad dehani');
await a.act('next'); await a.p.waitForSelector('.tag.s1'); await a.act('next'); await a.p.waitForSelector('.tag.s2'); await a.act('next'); await a.f('got', 1000); await a.ok(); await a.p.waitForSelector('.tag.s3'); await a.has('Rs 6,800'); ok('Booked se Deliver tak');
await a.act('back'); await a.go('report'); await a.has('Rs 5,900'); await a.act('exp', 'k');
await a.act('addexp', 'k'); await a.f('name', 'Bijli'); await a.f('amount', 1500); await a.ok(); await a.act('etab', 'n'); await a.act('addexp', 'n'); await a.f('name', 'Jaali kharab'); await a.f('amount', 400); await a.ok(); await a.has('Rs 400'); await a.act('back');
await a.has('Rs 4,000'); await a.shot('08-munafa'); await a.wide('report'); ok('Net profit 14,300 - 8,400 - 1,500 - 400 = 4,000');
// design dobara, quotation, phir order
await a.go('home'); await a.act('new'); await a.act('useprod'); await a.p.click('.sheet [data-v]'); assert.equal(await a.p.inputValue('[data-b="items.0.rate"]'), '3500'); await a.has('2,100'); assert.match(await a.p.innerText('#mun'), /1,400/); await a.set('name', 'Bilal <b>Traders</b>'); await a.set('adv', 0); await a.act('savequote'); await a.has('Quotation 102');
await a.act('confirmquote'); await a.set('adv', 1000); await a.act('saveorder'); await a.has('Order 102'); await a.has('Rs 2,500'); ok('Product, quotation se order, naam mein HTML mehfooz');
await a.act('cancel'); await a.yes(); await a.has('Cancel'); await a.act('back'); await a.go('khata'); await a.has('Rs 6,800'); await a.act('ktab', '1'); await a.has('Rs 1,000'); ok('Cancel par advance "dena" ban gaya');
await a.act('addperson'); await a.pick('s'); await a.f('name', 'Jaali Store'); await a.f('old', 9000); await a.ok(); await a.has('In ko dena hai'); await a.act('ledger', '-1'); await a.f('amount', 4000); await a.ok(); await a.has('Rs 5,000'); await a.act('back'); await a.act('ktab', ''); await a.shot('09-khata'); await a.wide('khata'); ok('Supplier khata');
await a.go('orders'); await a.act('tab', 'Sab'); await a.p.fill('#q', 'ahmed'); assert.equal(await a.p.locator('#res section').count(), 1); await a.shot('10-orders'); await a.wide('orders'); await a.go('home'); await a.shot('03-home');
await a.p.reload(); await a.has('Ali Pinjra House'); await a.has('Rs 6,800'); ok('App band kar ke kholne par data mojood');

// ---- products ----
await a.go('products'); await a.has('Laagat 2,100'); await a.act('newprod'); await a.act('iname', 'Tota pinjra'); await a.set('name', 'Tota chhota');
for (const [x, q, r] of [['Jaali', 6, 100], ['Mazdoori', 1, 400]]) { await a.act('addcost'); await a.f('name', x); await a.f('qty', q); await a.f('rate', r); await a.ok(); await a.p.waitForSelector('.sheet', { state: 'detached' }); }
await a.act('percent'); await a.f('p', 50); await a.ok(); await a.p.waitForSelector('.sheet', { state: 'detached' }); assert.equal(await a.p.inputValue('[data-b="items.0.rate"]'), '1500'); assert.match(await a.p.innerText('#tot'), /1,000[\s\S]*1,500[\s\S]*50%[\s\S]*500/); await a.shot('14-product-form'); await a.wide('pform');
await a.act('storeprod'); await a.has('Munafa 500'); await a.shot('13-products'); await a.wide('products'); ok('Product: laagat 1,000, 50% se rate 1,500');
await a.p.locator('section', { hasText: 'Tota chhota' }).getByRole('button', { name: 'Order', exact: true }).click(); await a.set('name', 'Rashid'); await a.set('items.0.qty', 3); assert.match(await a.p.innerText('#auto'), /3 x 1,000[\s\S]*3,000/);
await a.act('additem'); await a.p.click('[data-act=useprod][data-v="1"]'); await a.p.click('.sheet [data-v]'); await a.p.waitForSelector('.sheet', { state: 'detached' }); await a.act('addcost'); await a.f('name', 'Extra tray'); await a.f('qty', 1); await a.f('rate', 250); await a.ok(); await a.p.waitForSelector('.sheet', { state: 'detached' });
assert.match(await a.p.innerText('#tot'), /8,000[\s\S]*5,350[\s\S]*2,650/); await a.shot('15-order-product'); await a.act('saveorder'); await a.has('Order 103'); await a.has('2,650'); ok('Do products + extra kharcha: laagat 5,350, munafa 2,650');
await a.act('back'); await a.go('home'); await a.p.click('[data-go=stock]'); await a.act('addmat'); await a.f('name', 'Jaali'); await a.f('rate', 100); await a.ok(); await a.has('Rate 100'); await a.p.click('[data-act=editmat]'); await a.f('rate', 120); await a.ok(); await a.yes(); await a.toast('2 product'); await a.act('back'); await a.go('products'); await a.has('Laagat 1,120'); await a.has('Laagat 2,300');
await a.go('orders'); await a.p.locator('[data-order]', { hasText: 'Rashid' }).click(); await a.has('2,650'); await a.act('cancel'); await a.yes(); await a.p.waitForSelector('.tag.sx'); await a.act('back'); ok('Maal mehnga: products badle, purana order nahi');

// ---- Key Maker ----
const k = await phone('keymaker', T0); await k.shot('20-setup');
await k.p.fill('#pin', '123456'); await k.p.fill('#pin2', '123456'); await k.p.fill('#mp', 'zahi-master-1'); await k.p.fill('#mp2', 'zahi-master-1'); await k.act('setup'); await k.has('Pehle Master Backup');
await k.act('new'); await k.yes(); [dl] = [await k.p.waitForEvent('download')]; await k.toast('Master Backup'); ok('Backup ke baghair key nahi banti');
await k.p.click('[data-go=settings]'); const pub = await k.p.innerText('#pub'); await k.act('back');
const lic = async (h) => { await h.go('home'); await h.p.click('[data-go=settings]'); await h.p.click('[data-go=license]'); };
await lic(a); await a.act('pair'); await a.f('c', pub); await a.ok(); await a.toast('jur gaya'); await a.act('reqwa'); const ask = (await a.last()).split('?text=')[1]; await a.shot('11-license');
await k.act('new'); await k.f('t', ask); await k.ok(); await k.pick('life'); await k.f('price', 12000); await k.shot('21-key'); await k.ok(); await k.has('Lifetime'); await k.has('ali@gmail.com'); await k.shot('22-record'); await k.wide('record');
await k.act('send'); const key1 = await k.last(); assert.match(key1, /wa\.me\/923001112223/);
await a.p.fill('#key', key1.replace(/ZO1\.(.)/, 'ZO1.$1x')); await a.act('usekey'); await a.toast('Key ghalat');
await a.p.fill('#key', key1); await a.act('usekey'); await a.has('Licensed'); await a.has('Lifetime'); await a.shot('12-licensed'); ok('Key bani, ghalat key radd, sahi key lagi');
const b = await phone('app', T0); await register(b); await lic(b); await b.act('pair'); await b.f('c', pub); await b.ok(); await b.toast('jur gaya'); await b.p.fill('#key', key1); await b.act('usekey'); await b.toast('doosre mobile'); ok('Wohi key doosre mobile par nahi chalti');

// ---- backup, mobile tabdeel ----
await a.act('back'); await a.p.click('[data-go=backup]'); [dl] = await Promise.all([a.p.waitForEvent('download'), a.act('dobackup')]); const bk = await dl.path();
await a.act('back'); await a.p.click('[data-go=license]'); await a.act('giveback'); await a.yes(); const rc = await a.p.innerText('#rc'); await a.p.click('.sheet [data-x]'); await a.has('Muddat khatam');
await a.p.fill('#key', key1); await a.act('usekey'); await a.toast('wapas ho chuka'); await a.act('back'); await a.act('back'); await a.act('new'); await a.toast('Muddat khatam'); ok('Wapas kiya license purane mobile par dobara nahi lagta, naya order band');
await b.act('back'); await b.p.click('[data-go=backup]'); const [f2] = await Promise.all([b.p.waitForEvent('filechooser'), b.act('restore')]); await f2.setFiles(bk); await b.yes(); await b.toast('Hisaab wapas'); await b.has('Rs 6,800');
await b.go('orders'); await b.act('tab', 'Sab'); await b.p.click('#res [data-order] >> nth=2'); await b.has('Order 101'); await b.p.waitForSelector('img[src^=blob]'); ok('Naye mobile par hisaab aur tasveer wapas');
await b.act('back'); await lic(b); await b.act('reqwa'); const ask2 = (await b.last()).split('?text=')[1];
await k.act('move'); await k.f('t', ask2); await k.ok(); await k.f('c', 'ABCD-2345'); await k.ok(); await k.toast('Wapsi Code ghalat');
await k.act('move'); await k.f('t', ask2); await k.ok(); await k.f('c', rc.toLowerCase()); await k.ok(); await k.toast('Naye mobile ki key'); await k.act('send'); await b.p.fill('#key', await k.last()); await b.act('usekey'); await b.has('Licensed'); ok('Mobile tabdeel: ghalat Wapsi Code radd, sahi par nayi lifetime key');

// ---- demo khatam, 1 saal ka package ----
const c = await phone('app', T0); await register(c, { gmail: 'w@gmail.com', cat: 'welding', name: 'Madina Welding' }); await c.act('new'); await c.p.waitForSelector('[data-v="Gate"]'); await c.act('back');
await c.p.clock.setFixedTime(day(13)); await c.p.reload(); await c.has('Demo: 1 din baqi'); await c.p.clock.setFixedTime(day(15)); await c.p.reload(); await c.has('muddat khatam'); await c.p.clock.setFixedTime(day(1)); await c.p.reload(); await c.has('muddat khatam'); ok('Demo 14 din baad band, tareekh peeche karne se nahi khulta');
await lic(c); await c.act('pair'); await c.f('c', pub); await c.ok(); await c.toast('jur gaya'); await c.act('reqwa'); await k.act('back'); await k.act('new'); await k.f('t', (await c.last()).split('?text=')[1]); await k.ok();
await k.pick('new'); await k.pick('1y'); await k.f('price', 6000); await k.ok(); await k.has('23-12-2027 tak'); await k.act('send'); await c.p.fill('#key', await k.last()); await c.act('usekey'); await c.has('23-12-2027 tak');
await c.p.clock.setFixedTime(day(364)); await c.p.reload(); await c.has('Madina Welding'); assert.ok(!/khatam/.test(await c.text())); await c.p.clock.setFixedTime(day(367)); await c.p.reload(); await c.has('muddat khatam'); ok('1 saal ki key 1 saal hi chalti hai');
await k.act('renew'); await k.pick('6m'); await k.f('price', 3500); await k.ok(); await k.has('23-06-2028 tak'); ok('Muddat purani tareekh se aage barhti hai');
await k.act('back'); await k.has('Rs 21,500'); await k.shot('23-list'); await k.wide('list'); [dl] = await Promise.all([k.p.waitForEvent('download'), k.act('backup')]); const kbk = await dl.path(); assert.ok(!/Pinjra|"d"\s*:\s*"[\w-]{43}"/.test(fs.readFileSync(kbk, 'utf8')));
await k.p.reload(); await k.p.fill('#pin', '111111'); await k.act('open'); await k.toast('PIN ghalat'); await k.p.fill('#pin', '123456'); await k.act('open'); await k.has('Madina Welding'); ok('PIN ka taala');
// ---- Key Maker: PIN aur doosra mobile ----
const kb = await phone('keymaker', T0); const mb = JSON.stringify({}); fs.writeFileSync('/tmp/bad.json', mb);
let [f3] = await Promise.all([kb.p.waitForEvent('filechooser'), kb.act('restore')]); await f3.setFiles('/tmp/bad.json'); await kb.toast('Key Maker ka backup nahi'); ok('Ghalat backup file radd');
const putBack = async (mp) => { const [f] = await Promise.all([kb.p.waitForEvent('filechooser'), kb.act('restore')]); await f.setFiles(kbk); await kb.f('mp', mp); await kb.f('pin', '654321'); await kb.ok(); };
await putBack('ghalat-password'); await kb.toast('Master Password ghalat'); await putBack('zahi-master-1'); await kb.has('Ali Pinjra House'); await kb.p.click('[data-go=settings]'); assert.equal(await kb.p.innerText('#pub'), pub); ok('Key Maker naye mobile par backup se poora wapas');
// ---- doosra kaam, sada receipt ----
const e = await phone('app', T0); await register(e, { gmail: 'z@gmail.com', cat: 'other', name: 'Shaheen Aluminium aur Sheesha Works Khairpur Tamewali' }); await e.act('new'); await e.set('name', 'Muhammad Abdul Rehman Qureshi Sahib'); await e.set('items.0.name', 'Bohat lamba naam wali khirki sheeshay ke sath do pallay wali'); await e.set('items.0.rate', 125000); await e.act('saveorder'); await e.act('receipt'); await e.p.waitForSelector('.sheet img'); [dl] = await Promise.all([e.p.waitForEvent('download'), e.yes()]); if (shots) await dl.saveAs(`${shots}/receipt2.png`); await e.wide('lamba naam'); ok('Doosra kaam aur sada receipt');
const old = JSON.parse(fs.readFileSync(bk, 'utf8')); delete old.db.products; old.db.orders.forEach((o) => o.items.forEach((i) => delete i.costs)); old.db.saved.designs = [{ name: 'Purana design', item: { name: 'Murghi pinjra', l: '2', w: '3', h: '', u: 'ft', qty: '1', rate: '3000', f: {}, acc: [] }, costs: [{ name: 'Jaali', qty: 1, rate: 900 }] }]; fs.writeFileSync('/tmp/old.json', JSON.stringify(old));
const g = await phone('app', T0); const [f4] = await Promise.all([g.p.waitForEvent('filechooser'), g.act('restore')]); await f4.setFiles('/tmp/old.json'); await g.yes(); await g.toast('Hisaab wapas'); await g.go('products'); await g.has('Purana design'); await g.has('Munafa 2,100'); await g.act('orderprod'); await g.has('Mere products'); ok('Version 1.0 ka purana data naye version mein chalta hai');
// ---- 1.2: karigar, maal, tayyar maal, galla, rate list, yaad dehani, PIN ----
const m = await phone('app', T0); await register(m, { gmail: 'm@gmail.com', name: 'Madni Pinjra' }); const gone = () => m.p.waitForSelector('.sheet', { state: 'detached' });
const form = async (o) => { for (const [k2, v] of Object.entries(o)) await m.f(k2, v); await m.ok(); await gone(); };
await m.p.click('[data-go=stock]'); await m.act('addmat'); await form({ name: 'Jaali', qty: 10, rate: 90 }); await m.has('10 ft');
await m.act('back'); await m.p.click('[data-go=galla]'); await m.act('gopen'); await form({ a: 20000 }); await m.has('Rs 20,000'); await m.p.clock.setFixedTime(new Date(+T0 + 60000)); await m.act('back');
await m.p.click('[data-go=stock]'); await m.p.click('[data-act=mat][data-s="1"]'); await form({ q: 30, t: 3000, s: 'Jaali Store', p: 1000 }); await m.has('40 ft'); await m.has('Rate 100'); await m.act('back');
await m.p.click('[data-go=workers]'); await m.act('addworker'); await form({ name: 'Aslam', mobile: '0305-1112223', old: 500 }); await m.has('Peshgi').catch(() => {}); await m.has('In se lena hai'); await m.act('back'); await m.act('back');
await m.go('products'); await m.act('newprod'); await m.act('iname', 'Murghi pinjra'); for (const o of [{ name: 'Jaali', qty: 5, rate: 100 }, { name: 'Mazdoori', qty: 1, rate: 300 }]) { await m.act('addcost'); await form(o); } await m.set('items.0.rate', 1500); await m.act('storeprod'); await m.has('Laagat 800');
await m.act('made'); await form({ q: 4, w: 'Aslam', a: 300 }); await m.has('Tayyar rakhe: 4'); await m.go('home'); await m.p.click('[data-go=stock]'); await m.has('20 ft'); await m.act('back'); await m.p.click('[data-go=workers]'); await m.has('700'); ok('Tayyar maal: jaali 40 se 20, karigar ka 1,200 minus peshgi 500 = 700'); await m.act('back');
await m.go('products'); await m.act('counter'); await form({ q: 1, rate: 1400 }); await m.has('Order 101'); await m.p.waitForSelector('.tag.s3'); await m.act('back'); await m.has('Tayyar rakhe: 3');
await m.act('orderprod'); await m.set('name', 'Imran'); await m.set('mobile', '0302-5556667'); await m.set('items.0.qty', 6); await m.set('date', '2026-12-26'); await m.set('adv', 2000); await m.act('saveorder'); await m.has('3 din baqi');
await m.act('back'); await m.go('home'); await m.has('1 order ki delivery qareeb'); await m.shot('30-home'); await m.wide('home 1.2');
await m.p.click('[data-go=stock]'); await m.has('Khareedna hai'); await m.has('10 ft'); await m.shot('31-maal'); await m.wide('maal'); await m.act('back');
await m.go('orders'); await m.act('next'); await m.p.waitForSelector('.tag.s1'); await m.go('home'); await m.has('Jaali (-10 ft)'); await m.go('orders'); await m.act('next'); assert.equal(await m.p.inputValue('.sheet [data-f=a]'), '1800'); await m.f('w', 'Aslam'); await m.ok(); await gone(); await m.p.waitForSelector('.tag.s2');
await m.p.clock.setFixedTime(new Date(+day(2) + 60000)); await m.p.reload(); await m.has('Kal deni hai'); await m.p.clock.setFixedTime(new Date(+day(4) + 60000)); await m.p.reload(); await m.has('1 din late'); await m.go('orders'); await m.shot('32-late'); ok('3 din baqi, kal, late: nishaan badalta hai');
await m.p.click('#res [data-order]'); await m.act('prev'); await m.p.waitForSelector('.tag.s1'); await m.act('prev'); await m.p.waitForSelector('.tag.s0'); await m.act('back'); await m.go('home'); await m.p.click('[data-go=stock]'); await m.p.locator('.amt', { hasText: /^20 ft$/ }).waitFor(); await m.act('back'); await m.p.click('[data-go=workers]'); await m.p.locator('.amt', { hasText: /^700$/ }).waitFor(); ok('Qadam wapas: maal aur mazdoori dono wapas');
await m.p.click('[data-person]'); await m.act('ledger', '-1'); await form({ amount: 700 }); await m.has('Clear'); await m.act('wsend'); assert.match(await m.last(), /923051112223[\s\S]*Aslam ka hisaab/); await m.shot('33-karigar'); await m.wide('karigar'); await m.act('back'); await m.act('back');
await m.p.click('[data-act=exp][data-v=k]'); await m.act('addexp', 'k'); await form({ name: 'Petrol', amount: 300 }); await m.act('back');
await m.p.click('[data-go=galla]'); await m.has('Rs 21,400'); await m.act('count'); await m.f('a', 21300); await m.ok(); await m.has('Rs 21,300'); await m.has('Ginti ka farq'); await m.shot('34-galla'); await m.wide('galla'); ok('Galla: 20,000 - 1,000 + 1,400 + 2,000 - 700 - 300 = 21,400, ginti ka farq');
await m.act('back'); await m.p.click('[data-go=catalog]'); await m.act('mkcatalog', '1'); await m.p.waitForSelector('.sheet img'); [dl] = await Promise.all([m.p.waitForEvent('download'), m.yes()]); if (shots) await dl.saveAs(`${shots}/ratelist.png`); await m.act('back'); ok('Catalog ki tasveer');
await m.p.click('[data-go=settings]'); await m.act('setpin'); await form({ p: '4321', q: '4321' }); await m.toast('PIN lag gaya'); await m.p.reload(); await m.has('••••'); await m.go('report'); await m.p.fill('#gpin', '1111'); await m.yes(); await m.toast('PIN ghalat');
await m.go('orders'); await m.p.click('#res [data-order]'); assert.ok(!/Laagat|munafa/i.test(await m.text())); await m.act('edit'); assert.ok(!/Laagat|munafa/i.test(await m.text())); await m.act('back'); await m.act('back'); await m.shot('35-pin'); await m.go('report'); await m.p.fill('#gpin', '4321'); await m.yes(); await m.has('Net profit'); ok('PIN: laagat, munafa, khata chhupe, order khule');
await m.go('home'); await m.act('relock'); await m.has('••••'); await m.go('khata'); await m.p.click('[data-forgot]'); await m.f('g', 'm@gmail.com'); await m.f('m', '03001112223'); await m.ok(); await m.toast('PIN hat gaya'); await m.has('Kul lena'); ok('PIN bhoolne ka raasta');
// ---- 1.3: payment number, top report, PDF, Excel, Urdu ----
await m.go('home'); await m.p.click('[data-go=settings]'); await m.act('edpay'); await m.pick('JazzCash'); await form({ no: '0300-9998887', name: 'Madni' }); await m.has('0300-9998887');
await m.act('back'); await m.go('orders'); await m.p.click('#res [data-order]'); await m.act('receipt'); await m.p.waitForSelector('.sheet img'); [dl] = await Promise.all([m.p.waitForEvent('download'), m.yes()]); if (shots) await dl.saveAs(`${shots}/receipt-pay.png`);
await m.act('remind'); await m.pick('wa'); assert.match(await m.last(), /JazzCash: 0300-9998887 \(Madni\)/); ok('Payment number receipt aur yaad dehani par');
await m.act('back'); await m.go('report'); await m.has('Sab se zyada bikne'); await m.has('Murghi pinjra');
for (const v of ['pdf', 'xlsx']) { await m.act('share'); [dl] = await Promise.all([m.p.waitForEvent('download'), m.pick(v)]); await dl.saveAs('/tmp/hisaab.' + v); } ok('PDF aur Excel bane');
await m.go('home'); await m.p.click('[data-go=settings]'); await m.act('lang'); await m.pick('ur'); await m.has('سیٹنگز'); await m.p.evaluate(() => window.scrollTo(0, 0)); await m.shot('40-ur-settings'); await m.wide('ur settings'); await m.act('back'); await m.has('Madni Pinjra'); await m.shot('41-ur-home'); await m.wide('ur home');
for (const v of ['orders', 'products', 'khata', 'report']) { await m.go(v); await m.shot('42-ur-' + v); await m.wide('ur ' + v); }
await m.go('home'); await m.act('new'); await m.act('more'); await m.p.evaluate(() => window.scrollTo(0, 0)); await m.shot('43-ur-form'); await m.wide('ur form'); await m.act('addcost'); await m.shot('44-ur-sheet'); await m.p.click('.sheet [data-x]'); await m.p.reload(); await m.has('نیا آرڈر'); ok('Urdu likhai har screen par');
// ---- Gmail login aur Drive ----
const G = 'g1@gmail.com', names = () => [...drive.get(G).values()].map((f) => f.name).sort(), mainF = () => JSON.parse([...drive.get(G).values()].find((f) => f.name === 'zahi-order.json').body);
const s1 = await phone('app', T0, G); await s1.act('glogin'); await s1.act('cat', 'pinjra'); await s1.p.fill('#r-name', 'Drive Pinjra'); await s1.p.fill('#r-mobile', '0300-7778889'); await s1.act('reg3'); await s1.has('Drive Pinjra');
await s1.act('new'); await s1.set('name', 'Kashif'); await s1.act('iname', 'Tota pinjra'); await s1.set('items.0.rate', 900); const [f5] = await Promise.all([s1.p.waitForEvent('filechooser'), s1.act('photo')]); await f5.setFiles(path.join(import.meta.dirname, '../native/icons/app.png')); await s1.p.waitForSelector('img[src^=blob]'); await s1.act('saveorder'); await s1.has('Order 101'); await s1.act('back');
await s1.p.click('[data-go=settings]'); await s1.p.click('[data-go=backup]'); await s1.act('dsync'); await s1.toast('Backup ho gaya'); assert.equal(names().filter((x) => /^m-/.test(x)).length, 1); assert.equal(mainF().db.orders.length, 1); ok('Gmail login aur Drive mein backup, tasveer samait');
const s2 = await phone('app', day(5), G); await s2.act('glogin'); await s2.pick('get'); await s2.has('Drive Pinjra'); await s2.has('Demo: 9 din baqi'); await s2.p.waitForTimeout(500); await s2.go('orders'); await s2.p.click('#res [data-order]'); await s2.has('Kashif'); await s2.p.waitForSelector('img[src^=blob]'); ok('Naye mobile par ek login se sab wapas, demo ki tareekh wohi');
await s1.act('dsync'); await s1.toast('doosre mobile'); await s1.has('Ruka hua hai'); ok('Purana mobile naye backup ko nahi mitata');
const s3 = await phone('app', day(20), G); await s3.act('glogin'); await s3.pick('no'); await s3.act('cat', 'pinjra'); await s3.p.fill('#r-name', 'Naya Naam'); await s3.p.fill('#r-mobile', '0300-7778889'); await s3.act('reg3'); await s3.has('muddat khatam'); assert.ok(names().some((x) => x.startsWith('purana-'))); ok('App delete kar ke dobara demo nahi milta, purana backup mehfooz');
const s4 = await phone('app', T0, 'g4@gmail.com'); await s4.p.evaluate(() => { window.__fail = '10'; }); await s4.act('glogin'); await s4.toast('Google login nahi hua'); await s4.p.waitForSelector('#gmail'); ok('Google login na chale to grahak ruka nahi rehta');
// ---- 1.4: edit, delete, wapas, permanent customer ----
const z = await phone('app', T0); await register(z, { gmail: 'edit@gmail.com', name: 'Edit Pinjra' }); const zg = () => z.p.waitForSelector('.sheet', { state: 'detached' });
const zf = async (o) => { for (const [k2, v] of Object.entries(o)) await z.f(k2, v); await z.ok(); await zg(); }, del = async () => { await z.p.click('.sheet [data-del]'); await z.yes(); await z.toast('Delete ho gaya'); };
await z.p.click('[data-go=people]'); await z.act('ptab', 'f'); await z.act('addperson'); await zf({ name: 'Haji Akram', mobile: '0300-4445556', address: 'Chowk Bazar', old: 1000 }); await z.has('Permanent customer'); await z.has('Rs 1,000');
await z.p.click('[data-act=edledger]'); await zf({ amount: 1200 }); await z.has('Rs 1,200'); await z.act('editperson'); await zf({ mobile: '0300-9990001', note: 'Har mahine leta hai' }); await z.has('0300-9990001'); await z.has('Har mahine'); await z.shot('50-customer'); await z.wide('customer'); await z.act('back'); await z.shot('51-people'); await z.wide('people'); await z.act('back'); ok('Permanent customer: add, edit');
await z.p.click('[data-go=stock]'); await z.act('addmat'); await zf({ name: 'Jaali', qty: 50, rate: 100 }); await z.act('back');
await z.act('new'); await z.act('pickcust'); await z.p.click('.sheet [data-v]'); await zg(); assert.equal(await z.p.inputValue('[data-b=mobile]'), '0300-9990001'); await z.set('items.0.name', 'Gol pinjra'); await z.set('items.0.rate', 5000); await z.act('addcost'); await zf({ name: 'Jaali', qty: 12, rate: 100 }); await z.set('adv', 2000); await z.act('saveorder'); await z.has('Rs 3,000');
await z.p.click('[data-act=edpay1]'); await zf({ amount: 1500 }); await z.has('Rs 3,500'); await z.p.click('[data-act=edpay1]'); await del(); await z.has('Rs 5,000'); ok('Wasooli edit aur delete');
await z.p.click('[data-act=next]'); await z.p.waitForSelector('.tag.s1'); await z.act('delorder'); await z.shot('52-delete'); await z.yes(); await z.toast('Order delete'); await z.p.click('[data-go=stock]'); await z.p.locator('.amt', { hasText: /^50 ft$/ }).waitFor(); await z.act('back'); await z.has('Rs 1,200');
await z.p.click('[data-go=settings]'); await z.p.click('[data-go=trash]'); await z.has('Order 101'); await z.shot('53-trash'); await z.wide('trash'); await z.p.locator('[data-act=untrash]').first().click(); await z.p.waitForFunction(() => document.querySelectorAll('[data-act=untrash]').length === 1); await z.p.locator('[data-act=untrash]').first().click(); await z.p.waitForFunction(() => !document.querySelector('[data-act=untrash]')); await z.act('back'); await z.act('back'); await z.has('Rs 4,700'); await z.p.click('[data-go=stock]'); await z.p.locator('.amt', { hasText: /^38 ft$/ }).waitFor(); await z.act('back'); ok('Order delete, phir wapas: raqam aur maal dono sahi');
await z.act('exp', 'k'); await z.act('addexp', 'k'); await zf({ name: 'Bijli', amount: 900 }); await z.p.click('[data-act=edexp]'); await z.shot('54-edit'); await zf({ amount: 950 }); await z.has('Rs 950'); await z.p.click('[data-act=edexp]'); await del(); await z.has('Is mahine kuch nahi'); await z.act('back'); ok('Kharcha edit aur delete');
await z.go('khata'); await z.p.click('[data-person]'); await z.act('delperson'); await z.toast('Pehle hisaab clear'); await z.act('ledger', '-1'); await zf({ amount: 4700 }); await z.has('Clear'); await z.act('delperson'); await z.yes(); await z.toast('Delete ho gaya'); await z.act('back'); await z.p.click('[data-go=people]'); await z.has('Yahan koi nahi'); await z.act('back'); await z.go('orders'); await z.has('Haji Akram'); ok('Customer delete: list se hata, purana order mehfooz');
await z.p.reload(); await z.has('Edit Pinjra');
// ---- 1.5: Darzi ----
const kit = (h) => { const g0 = () => h.p.waitForSelector('.sheet', { state: 'detached' }); return { gone: g0, form: async (o) => { for (const [k2, v] of Object.entries(o)) await h.f(k2, v); await h.ok(); await g0(); }, del: async () => { await h.p.click('.sheet [data-del]'); await h.yes(); await h.toast('Delete ho gaya'); }, img: async (name) => { await h.p.waitForSelector('.sheet img'); const [d2] = await Promise.all([h.p.waitForEvent('download'), h.yes()]); if (shots) await d2.saveAs(`${shots}/${name}.png`); await g0(); }, png: async () => { const [fx] = await Promise.all([h.p.waitForEvent('filechooser'), h.act('photo')]); await fx.setFiles(path.join(import.meta.dirname, '../native/icons/app.png')); await h.p.waitForSelector('img[src^=blob]'); }, st: (s) => h.p.waitForSelector('.tag.s' + s) }; };
const t = await phone('app', T0), tk = kit(t); await register(t, { gmail: 'darzi@gmail.com', cat: 'darzi', name: 'Ali Tailors' }); await t.act('new'); await t.set('name', 'Haji Aslam'); await t.set('mobile', '0301-5556667'); await t.act('iname', 'Shalwar qameez');
assert.equal(await t.p.locator('[data-b="items.0.l"]').count(), 0);
await t.act('naap'); await t.pick('mard'); await t.shot('60-naap-form'); await t.f('n', 'Khud'); await t.f('note', 'Dheela rakhna hai'); for (const [i2, v] of ['40', '22.5', '21', '24', '18', '23.5', '15.5', '9', '39', '16', '12', '26'].entries()) await t.f('m' + i2, v); await t.f('x', 'Patti'); await t.f('xv', '1.25'); await t.ok(); await tk.gone(); await t.has('22.5');
await t.act('more'); await t.set('items.0.f.Gala', 'Ban'); await t.set('items.0.f.Rang', 'Safaid'); await t.act('acc', 'Double silai'); await t.set('items.0.qty', 2); await t.set('items.0.rate', 1500);
await t.act('additem'); await t.p.fill('[data-b="items.1.name"]', 'Waistcoat'); await t.set('items.1.rate', 2500); await t.act('naap', '1'); await t.p.locator('.sheet [data-v]', { hasText: 'Khud' }).click(); await tk.gone();
await t.act('naap', '1'); await t.pick('new'); await t.pick('mard'); await tk.form({ n: 'Beta Hamza', m0: 30, m1: 17 }); await t.act('addcost'); await tk.form({ name: 'Mazdoori', qty: 3, rate: 600 }); await t.set('worker', 'Ustad Rafiq'); await t.set('note', 'Eid se pehle'); await tk.png(); await t.set('adv', 1000); await t.wide('darzi form'); await t.p.evaluate(() => window.scrollTo(0, 330)); await t.shot('61-darzi-form');
await t.act('saveorder'); await t.has('Rs 4,500'); await t.has('Beta Hamza'); await t.shot('62-darzi-order'); await t.wide('darzi order'); ok('Darzi: 2 suit + waistcoat = 5,500, advance 1,000, do logon ke naap');
await t.act('parchi'); await tk.img('parchi-darzi'); await t.act('receipt'); await tk.img('receipt-darzi'); ok('Karigar ki parchi');
await t.act('next'); await tk.st(1); await t.act('next'); assert.equal(await t.p.inputValue('.sheet [data-f=a]'), '1800'); await t.ok(); await tk.gone(); await tk.st(2); await t.act('readymsg'); assert.match(await t.last(), /923015556667[\s\S]*Haji Aslam[\s\S]*tayyar hai[\s\S]*101[\s\S]*2 Shalwar qameez, 1 Waistcoat[\s\S]*Rs 4,500/); ok('"Tayyar hai" ka message');
await t.act('back'); await t.p.click('[data-go=people]'); await t.p.click('[data-person]'); await t.has('Beta Hamza'); await t.has('Patti'); await t.shot('63-darzi-customer'); await t.wide('darzi customer'); await t.p.locator('[data-act=ednaap]').first().click(); await tk.form({ m1: 23 }); await t.has('23'); await t.p.locator('[data-act=ednaap]').nth(1).click(); await tk.del(); assert.equal(await t.p.locator('[data-act=ednaap]').count(), 1);
await t.act('back'); await t.act('back'); await t.p.click('[data-go=settings]'); await t.p.click('[data-go=trash]'); await t.act('untrash'); await t.toast('Wapas aa gaya'); await t.act('back'); await t.act('back');
await t.go('orders'); await t.act('tab', 'Sab'); await t.p.click('#res [data-order]'); await t.has('22.5'); await t.act('again'); assert.ok(!(await t.text()).includes('22.5')); await t.act('naap', '0'); await t.p.locator('.sheet [data-v]', { hasText: 'Chhaati 23' }).click(); await tk.gone(); await t.act('saveorder'); await t.has('Order 102'); ok('Naap edit, delete, wapas; purane order ka naap nahi badla; dobara order');
await t.act('back'); await t.act('back'); await t.go('products'); await t.act('newprod'); await t.act('iname', 'Kurta pajama'); await t.set('items.0.rate', 2800); await tk.png(); await t.act('storeprod'); await t.has('2,800'); await t.act('newprod'); await t.act('iname', 'Lehnga'); await t.set('items.0.rate', 15000); await t.act('storeprod');
await t.go('home'); await t.p.click('[data-go=catalog]'); await t.shot('64-catalog'); await t.wide('catalog'); await t.act('mkcatalog', '1'); await tk.img('catalog-rate'); await t.act('mkcatalog', ''); await tk.img('catalog-bina-rate'); await t.act('back'); ok('Darzi ka catalog, rate ke sath aur baghair');
await t.p.click('[data-go=settings]'); await t.act('lang'); await t.pick('ur'); await t.act('back'); await t.act('new'); await t.act('more'); await t.act('naap'); await t.pick('khawateen'); await t.p.click('.sheet [data-x]'); await t.wide('ur darzi'); await t.shot('65-ur-darzi');
// ---- 1.5: Sunar ----
const v = await phone('app', T0), vk = kit(v); await register(v, { gmail: 'sunar@gmail.com', cat: 'sunar', name: 'Madina Jewellers' }); await v.has('Pehle aaj ka sone ka rate'); await v.act('setrate'); await v.shot('70-rate'); await vk.form({ r24: 400000, pol: 2, kaat: 3 }); await v.has('366,667'); await v.shot('71-sunar-home'); await v.wide('sunar home');
await v.act('new'); await v.set('name', 'Malik Sajid'); await v.set('mobile', '0302-1112223'); await v.act('iname', 'Haar'); await v.act('karat', '24'); assert.equal(await v.p.inputValue('[data-b="items.0.g.rate"]'), '400000');
await v.set('items.0.g.t', 2); assert.equal(await v.p.inputValue('[data-b="items.0.g.gr"]'), '23.328'); await v.set('items.0.g.gr', 11.664); assert.equal(await v.p.inputValue('[data-b="items.0.g.t"]'), '1'); assert.equal(await v.p.inputValue('[data-b="items.0.g.m"]'), ''); await v.set('items.0.g.gr', ''); await v.set('items.0.g.t', 2); await v.set('items.0.g.mk', 30000);
assert.match(await v.p.innerText('#gp0'), /800,000[\s\S]*Polish 4 ratti[\s\S]*16,667[\s\S]*30,000[\s\S]*846,667/); await v.set('adv', 50000); assert.match(await v.p.innerText('#tot'), /846,667[\s\S]*50,000[\s\S]*796,667[\s\S]*800,000[\s\S]*46,667/); await v.p.evaluate(() => window.scrollTo(0, 260)); await v.shot('72-sunar-form'); await v.wide('sunar form');
await v.set('worker', 'Karigar Nadeem'); await v.act('saveorder'); await v.has('Rs 796,667'); ok('Sunar: 2 tola 24K + polish 4 ratti + mazdoori 30,000 = 846,667');
await v.act('oldgold'); await v.pick('22'); await v.f('t', 1); await v.shot('73-purana-sona'); await v.ok(); await vk.gone(); await v.has('355,209'); await v.has('Rs 441,458'); // 93/96 x 366,667 = 355,208.66
await v.p.locator('[data-act=edpay1]').nth(1).click(); await vk.form({ kaat: 0 }); await v.has('Rs 430,000'); await v.shot('74-sunar-order'); await v.wide('sunar order'); ok('Purana sona: kaat ke sath aur baghair, bill se kam');
await v.act('receipt'); await vk.img('receipt-sunar'); await v.act('parchi'); await vk.img('parchi-sunar');
await v.act('gold2w'); await v.act('goldgl', '1'); await v.pick('24'); await vk.form({ t: 2, m: 1 }); await v.has('2 tola 1 masha'); await v.act('goldgl', '-1'); await v.pick('24'); await vk.form({ gr: 23.328 }); await v.has('1 masha (0.97 gram)'); await v.shot('75-sona-khata'); await v.wide('sona khata'); await v.p.locator('[data-act=edgl]').first().click(); await vk.del(); await v.act('back');
await v.act('next'); await vk.st(1); await v.act('next'); await v.f('t', 2); await v.f('m', 0); await v.f('r', 6); await v.ok(); await v.p.waitForSelector('.sheet [data-f=w]'); await v.ok(); await vk.gone(); await vk.st(2); await v.has('2 tola 6 ratti'); await v.has('Rs 455,521'); ok('Asal wazan par qeemat khud badli');  // (198 + 4.125)/96 x 400,000 + 30,000 - 50,000 - 366,667
await v.act('back'); await v.act('setrate'); await vk.form({ r24: 410000 }); await v.go('orders'); await v.p.click('#res [data-order]'); await v.has('Rs 455,521'); await v.act('edit'); await v.p.selectOption('[data-b=lock]', 'deliver'); await v.act('saveorder'); await v.has('Rs 455,521'); await v.act('next'); await v.p.waitForSelector('.sheet [data-f=got]'); assert.equal(Math.round(await v.p.inputValue('.sheet [data-f=got]')), 476575); await v.f('got', 0); await v.ok(); await vk.st(3); ok('Rate pakka rehta hai; "delivery ke din ka" chunein to naya rate lagta hai');
await v.act('back'); await v.go('home'); await v.p.click('[data-go=sona]'); await v.has('Sona lena hai'); await v.has('Karigar Nadeem'); await v.has('1 tola (11.66 gram)'); await v.shot('76-sona'); await v.wide('sona'); await v.act('back');
await v.go('products'); await v.act('newprod'); await v.act('iname', 'Angoothi'); await v.set('items.0.g.m', 6); await v.set('items.0.g.mk', 3000); await vk.png(); await v.shot('77-sunar-product'); await v.wide('sunar product'); await v.act('storeprod'); const p0 = Math.round((48 + 1) / 96 * Math.round(410000 * 22 / 24)) + 3000; await v.has(p0.toLocaleString('en-US')); await v.go('home'); await v.act('setrate'); await vk.form({ r24: 420000 }); await v.go('products'); const p1 = Math.round(49 / 96 * 385000) + 3000; await v.has(p1.toLocaleString('en-US')); await v.has('Munafa ' + Math.round(1 / 96 * 385000 + 3000).toLocaleString('en-US')); ok('Sone ka rate badla to product ki qeemat khud badli');
await v.act('made'); await vk.form({ q: 2 }); await v.act('counter'); await vk.form({ q: 1, rate: p1 - 512, name: 'Kamran' }); await v.has('Clear').catch(() => {}); await v.has('Rs 0'); await v.has((p1 - 512).toLocaleString('en-US')); await v.act('back'); await v.go('home'); await v.p.click('[data-go=catalog]'); await v.act('mkcatalog', ''); await vk.img('catalog-sunar'); await v.act('back'); ok('Sunar: counter sale par riayat, catalog');
await v.go('report'); await v.has('Net profit'); for (const x of ['pdf', 'xlsx']) { await v.act('share'); [dl] = await Promise.all([v.p.waitForEvent('download'), v.pick(x)]); } await v.go('home'); await v.p.click('[data-go=galla]'); await v.act('gopen'); await vk.form({ a: 1000 }); await v.p.clock.setFixedTime(new Date(+T0 + 60000)); await v.act('back'); await v.act('new'); await v.set('name', 'Zahid'); await v.act('iname', 'Tops'); await v.set('items.0.g.m', 4); await v.act('saveorder'); await v.act('oldgold'); await v.pick('21'); await vk.form({ m: 2 }); await v.act('pay'); await vk.form({ amount: 500 }); await v.act('back'); await v.p.click('[data-go=galla]'); await v.has('Rs 1,500'); ok('Purana sona galle ki naqad raqam mein nahi ginta'); await v.act('back');
await v.p.click('[data-go=settings]'); await v.act('lang'); await v.pick('ur'); await v.act('back'); await v.shot('78-ur-sunar'); await v.p.click('[data-go=sona]'); await v.act('back'); await v.act('new'); await v.act('more'); await v.wide('ur sunar'); await v.act('back'); await v.go('orders'); await v.act('tab', 'Sab').catch(() => {}); await v.p.click('#res [data-order]'); await v.wide('ur sunar order'); await v.act('oldgold'); await v.pick('22'); await v.p.click('.sheet [data-x]');
await t.act('back'); await t.go('orders'); await t.p.click('#res [data-order]'); await t.wide('ur darzi order');
await br.close(); Object.values(S).forEach((s) => s.close());
// app ke har jumle ka har lafz Urdu mein hona chahiye
if (miss.size) console.log('Urdu mein nahi:', [...miss].join(' '));
assert.deepEqual(errors, []); console.log('Sab theek.');

/* Zahi Key Maker: sirf Zahi Tech ke mobile ke liye. Khufia key kabhi is app se khuli haalat mein bahar nahi jati. */
(async function () {
  'use strict';
  const { esc, num, money, dmy, iso, ic, UI, uid, kv, DAY } = Z;
  const CFG = window.CONFIG, $app = document.getElementById('app');
  const PK = { '6m': '6 mahine', '1y': '1 saal', life: 'Lifetime' }, KAAM = { pinjra: 'Pinjra Maker', welding: 'Welding', furniture: 'Furniture', darzi: 'Darzi / Boutique', sunar: 'Sunar', other: 'Doosra kaam' };
  let db = null, mk = '', view = { n: 'list', a: {} }, hist = [], wrong = 0, waitTill = 0;
  const today = () => iso(Date.now());

  const save = async () => {
    await kv.set('data', await Z.lock(db, mk, 1)); // mk khud 32 byte ka random hai
    Z.lock({ zahi: 'keymaker', db }, db.mp).then((b) => Z.saveAuto(JSON.stringify({ keymaker: b }))).catch(() => {});
  };
  const setPin = async (pin) => { mk = Z.b64u(crypto.getRandomValues(new Uint8Array(32))); await kv.set('pin', await Z.lock({ mk }, pin)); await save(); };
  const expiry = (pk, from) => { if (pk === 'life') return ''; const [y, m, d] = from.split('-').map(Number), n = m - 1 + (pk === '6m' ? 6 : 12), last = new Date(y, n + 1, 0).getDate(); return iso(new Date(y, n, Math.min(d, last))); };
  const cur = () => db.cust.find((c) => c.id === view.a.id), last = (c) => c.keys[c.keys.length - 1];
  const kaam = (c) => (c.cat === 'other' ? c.cn || KAAM.other : KAAM[c.cat]);
  const status = (c) => { const k = last(c); return k.ret && !k.moved ? 'Wapas' : !k.x ? 'Lifetime' : k.x < today() ? 'Khatam' : dmy(k.x) + ' tak'; };
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);

  const parseReq = (t) => {
    const m = (t || '').match(/ZOR1\.([\w-]+)/); if (!m) return null;
    try { const r = JSON.parse(Z.dec.decode(Z.unb64u(m[1]))); return /^ZO(-[A-Z2-9]{4}){3}$/.test(r.d) && KAAM[r.c] ? r : null; } catch (e) { return null; }
  };
  const makeKey = async (c, d, pk, x, price, how) => {
    const i = uid(), p = { i, d, g: c.gmail, s: c.shop, c: c.cat, t: pk, a: today() };
    if (x) p.x = x; if (c.cat === 'other') p.cn = c.cn;
    c.keys.push({ i, d, pk, x, price, how, at: today(), key: await Z.makeKey(db.priv, p) });
  };
  const keyMsg = (c) => { const k = last(c); return `Assalam o Alaikum,\nZahi Order ka license tayyar hai.\nDukaan: ${c.shop}\nPackage: ${PK[k.pk]}${k.x ? ' (' + dmy(k.x) + ' tak)' : ''}\n\nYeh poora message copy kar ke app mein Settings > License mein paste karein:\n\n${k.key}\n\nZahi Tech 0301-8820444`; };

  // ---------- screens ----------
  const go = (n, a = {}) => { hist.push(view); view = { n, a }; render(); window.scrollTo(0, 0); };
  const back = () => { if (UI.sheetOpen()) return UI.closeSheet(); const h = hist.pop(); if (h) { view = h; render(); } else if (Z.P('App')) Z.P('App').exitApp(); };
  const top = (t, r = '') => `<header class="top"><button class="ib" data-act="back" aria-label="Wapas">${ic('back')}</button><h1>${esc(t)}</h1>${r}</header>`;
  const hero = (sub, body) => `<main style="min-height:100vh;justify-content:center;background:var(--k);color:#fff;gap:18px"><div style="text-align:center;color:var(--y)">${ic('key', 60)}<h1 style="font:700 48px/1 'Barlow Condensed',sans-serif;color:#fff;margin-top:8px">Zahi Key Maker</h1><p style="color:#fff;margin-top:6px">${sub}</p></div><div class="card" style="color:var(--k)">${body}</div></main>`;
  const pw = (id, l, x = '') => `<label class="fld">${l}<input type="password" id="${id}" ${x} autocomplete="off"></label>`, PINA = 'inputmode="numeric" maxlength="6"';
  const V = {
    setup: () => hero('Sirf Zahi Tech ke liye', `<h2>Pehli dafa setup</h2>${pw('pin', '6 hindson ka PIN (rozana kholne ke liye)', PINA)}${pw('pin2', 'PIN dobara', PINA)}${pw('mp', 'Master Password (kam az kam 8 huroof)')}${pw('mp2', 'Master Password dobara')}<p class="note">Master Password kaghaz par likh kar mehfooz rakhein. Bhool gaye to backup koi nahi khol sakta.</p><button class="btn green" data-act="setup">Shuru karein</button><button class="btn plain sm" data-act="restore">Purane mobile ka backup hai</button>`),
    lock: () => hero('PIN likh kar kholein', `${pw('pin', 'PIN', PINA)}<button class="btn green" data-act="open">Kholein</button><button class="btn plain sm" data-act="restore">PIN bhool gaye? Backup se kholein</button>`),
    list: () => {
      const q = (view.a.q || '').toLowerCase(), l = db.cust.filter((c) => !q || [c.shop, c.owner, c.mobile, Z.digits(c.mobile), c.gmail, last(c).d].join(' ').toLowerCase().includes(q)).reverse();
      const m = today().slice(0, 7), inc = sum(db.cust, (c) => sum(c.keys.filter((k) => k.at.startsWith(m)), (k) => k.price));
      const res = l.map((c) => `<button class="row" data-cust="${c.id}"><span><b>${esc(c.shop)}</b><span class="sub" style="display:block">${esc(c.mobile)} · ${esc(kaam(c))}</span></span><span class="amt ${status(c) === 'Khatam' || status(c) === 'Wapas' ? 'neg' : 'pos'}">${status(c)}</span></button>`).join('') || `<div class="empty">${q ? 'Is naam ka koi record nahi. Us ne aap se license nahi liya.' : 'Abhi koi customer nahi'}</div>`;
      return { html: `<header class="top" style="background:var(--k);padding-left:16px"><h1>Zahi Key Maker</h1><button class="ib" data-go="settings" aria-label="Settings">${ic('gear')}</button></header><main>
        ${!db.backed ? '<button class="warn" data-act="backup">Pehle Master Backup karein. Is ke baghair key nahi banegi.</button>' : db.dirty ? '<button class="warn" data-act="backup">Nayi tabdeeli ka backup nahi hua. Abhi karein.</button>' : ''}
        <button class="btn blue" style="min-height:58px;font-size:20px" data-act="new">${ic('plus')} Nayi key banayein</button>
        <div class="two"><div class="card" style="gap:0"><span class="sub">Kul customer</span><span class="mono">${db.cust.length}</span></div><div class="card" style="gap:0"><span class="sub">Is mahine kamai</span><span class="mono pos">Rs ${money(inc)}</span></div></div>
        <input type="text" id="q" value="${esc(view.a.q || '')}" placeholder="Dukaan, number ya Gmail dhoondein" aria-label="Dhoondein"><div class="list" id="res">`, res, end: '</div></main>' };
    },
    cust: () => {
      const c = cur(), k = last(c), moves = c.keys.filter((x) => x.how === 'move' || x.how === 'nocode'), y = String(new Date().getFullYear());
      return `${top(c.shop, `<button class="ib" data-act="edit" aria-label="Badlein">${ic('other')}</button>`)}<main><section class="card"><div style="display:flex;justify-content:space-between;gap:10px"><div><div class="sub">${PK[k.pk]}</div><div class="mono ${status(c) === 'Khatam' || status(c) === 'Wapas' ? 'neg' : 'pos'}">${status(c)}</div></div><div style="text-align:right"><div class="sub">Kul raqam</div><div class="mono">Rs ${money(sum(c.keys, (x) => x.price))}</div></div></div>
        ${k.ret ? '' : `<button class="btn yellow" data-act="send">Key WhatsApp par bhejein</button><button class="btn line sm" data-act="copy">Key copy karein</button>`}</section>
        <div class="list">${[['Malik', c.owner], ['Mobile', c.mobile], ['Gmail', c.gmail], ['Kaam', kaam(c)], ['Device Code', k.d]].map(([l, v]) => `<div class="row"><span class="sub">${l}</span><b style="text-align:right">${esc(v)}</b></div>`).join('')}</div>
        <button class="btn blue" data-act="move">Mobile tabdeel</button><div class="two"><button class="btn line sm" data-act="renew">Muddat barhayein</button><button class="btn line sm" data-act="again">Isi mobile ki nayi key</button></div>
        <section class="card" style="gap:4px"><b>Is saal ${moves.filter((x) => x.at.startsWith(y)).length} dafa mobile badla</b><span class="sub">In mein ${moves.filter((x) => x.how === 'nocode' && x.at.startsWith(y)).length} dafa bina Wapsi Code</span></section>
        <h2>Poora record</h2><div class="list">${c.keys.slice().reverse().map((x) => `<div class="row"><span><b>${{ new: 'Nayi key', renew: 'Muddat barhi', move: 'Mobile tabdeel', nocode: 'Mobile tabdeel, bina Wapsi Code', again: 'Isi mobile ki dobara key' }[x.how]}</b><span class="sub" style="display:block">${dmy(x.at)} · ${PK[x.pk]} · ${x.d}${x.ret ? ' · wapas' : ''}</span></span><span class="amt">${x.price ? money(x.price) : ''}</span></div>`).join('')}</div></main>`;
    },
    settings: () => `${top('Settings')}<main><section class="card"><h2>Master Backup</h2><p class="note">Aakhri: ${db.backed ? dmy(iso(db.backed)) : 'abhi nahi hua'}. Drive mein bhejein, aur mahine mein ek dafa laptop ya USB par bhi rakhein.</p><button class="btn green" data-act="backup">Master Backup bhejein</button><button class="btn line sm" data-act="restore">Backup wapas layein</button></section>
      <section class="card"><h2>Public Code</h2><p class="note">Yeh khufia nahi. Isi se Zahi Order aap ki keys pehchanti hai.</p><div style="font-size:14px;font-weight:600" id="pub">ZKP1.${db.pub}</div><button class="btn blue sm" data-act="pub">Public Code copy karein</button></section>
      <button class="btn line" data-act="chpin">PIN badlein</button><button class="btn line" data-act="chmp">Master Password badlein</button><button class="btn line" data-act="lock">Abhi lock karein</button><p class="note" style="text-align:center">Zahi Key Maker ${esc(CFG.VERSION)}${CFG.TEST ? ' · TEST' : ''}</p></main>`,
  };
  const render = () => { const r = V[view.n](); $app.innerHTML = typeof r === 'string' ? r : r.html + r.res + r.end; };
  const val = (i) => document.getElementById(i).value;
  const dirty = async () => { db.dirty = true; await save(); };
  const askReq = async (title) => { const r = await UI.form(title, [{ k: 't', l: 'Customer ka WhatsApp message', t: 'area', req: 1, ph: 'Poora message yahan paste karein' }], 'Aage'); if (!r) return null; const q = parseReq(r.t); if (!q) UI.toast('Message adhoora hai. Poora message copy karein', true); return q; };
  const askPk = async (sub, okT) => { const pk = await UI.pick('Kaunsa package?', Object.entries(PK)); if (!pk) return null; const r = await UI.form(PK[pk], [{ k: 'price', l: 'Kitni raqam li', t: 'num' }], okT || 'Key banayein', sub); return r && { pk, price: r.price }; };
  const need = async () => { if (db.backed) return true; if (await UI.confirm('Pehle Master Backup', 'Mobile gum ho jaye to backup ke baghair nayi keys kabhi nahi ban sakengi.', 'Backup karein')) await A.backup(); return false; };
  const enter = () => { hist = []; view = { n: 'list', a: {} }; render(); };
  const A = {
    back, lock: () => { db = null; mk = ''; hist = []; view = { n: 'lock', a: {} }; render(); },
    setup: async () => {
      if (!/^\d{6}$/.test(val('pin'))) return UI.toast('PIN 6 hindson ka likhein', true);
      if (val('pin') !== val('pin2')) return UI.toast('Dono PIN ek jaise nahi', true);
      if (val('mp').length < 8) return UI.toast('Master Password kam az kam 8 huroof ka ho', true);
      if (val('mp') !== val('mp2')) return UI.toast('Dono Master Password ek jaise nahi', true);
      const pin = val('pin'), mp = val('mp'), k = await Z.genKeys(); db = { v: 1, priv: k.priv, pub: k.pub, mp, cust: [], backed: 0, dirty: true }; await setPin(pin); enter();
    },
    open: async () => {
      if (Date.now() < waitTill) return UI.toast(Math.ceil((waitTill - Date.now()) / 1000) + ' second baad koshish karein', true);
      const p = await Z.unlock(await kv.get('pin'), val('pin'));
      if (!p) { if (++wrong >= 5) waitTill = Date.now() + 30000 * (wrong - 4); return UI.toast('PIN ghalat hai', true); }
      wrong = 0; mk = p.mk; db = await Z.unlock(await kv.get('data'), mk); if (!db) return UI.toast('Data nahi khula. Backup se wapas layein', true); enter();
    },
    restore: async () => {
      let t = null; const a = view.n === 'setup' ? await Z.loadAuto() : null;
      if (a && (await UI.confirm('Is Gmail ka purana record mila', 'Isi se wapas layein?', 'Haan'))) t = a;
      if (!t) t = await Z.readFile('.json,application/json,text/plain,application/octet-stream', true); if (!t) return;
      let b; try { b = JSON.parse(t); } catch (e) { /* neeche */ } if (!b || !b.keymaker) return UI.toast('Yeh Key Maker ka backup nahi', true);
      const r = await UI.form('Backup kholein', [{ k: 'mp', l: 'Master Password', t: 'password', req: 1 }, { k: 'pin', l: 'Is mobile ka naya PIN (6 hindse)', t: 'password', req: 1 }], 'Kholein'); if (!r) return;
      if (!/^\d{6}$/.test(r.pin)) return UI.toast('PIN 6 hindson ka likhein', true);
      const o = await Z.unlock(b.keymaker, r.mp); if (!o || o.zahi !== 'keymaker') return UI.toast('Master Password ghalat hai', true);
      if (db && db.cust.length && !(await UI.confirm('Maujooda record hat jaye ga', o.db.cust.length + ' customer wala backup aa jaye ga.', 'Theek hai', true))) return;
      db = o.db; await setPin(r.pin); enter(); UI.toast(db.cust.length + ' customer wapas aa gaye');
    },
    backup: async () => {
      const prev = db.backed; db.backed = Date.now(); const blob = new Blob([JSON.stringify({ keymaker: await Z.lock({ zahi: 'keymaker', db: { ...db, dirty: false } }, db.mp) })], { type: 'application/json' });
      if (await Z.shareFile('zahi-keymaker-' + today() + '.json', blob, 'Zahi Key Maker backup')) { db.dirty = false; await save(); UI.toast('Master Backup bhej diya'); } else db.backed = prev;
      render();
    },
    new: async () => {
      if (!(await need())) return; const q = await askReq('Nayi key'); if (!q) return;
      const old = db.cust.find((c) => c.gmail === q.g || Z.intl(c.mobile) === Z.intl(q.m));
      if (old) { const s = await UI.pick('Yeh pehle se customer hai: ' + old.shop, [['open', 'Us ka record kholein (mobile tabdeel, muddat)'], ['new', 'Nahi, yeh nayi dukaan hai']]); if (!s) return; if (s === 'open') return go('cust', { id: old.id }); }
      const r = await askPk(`${q.s} · ${q.m} · ${q.g} · ${q.c === 'other' ? q.cn : KAAM[q.c]}`); if (!r) return;
      const c = { id: uid(), shop: q.s, owner: q.o || '', mobile: q.m, gmail: q.g, cat: q.c, cn: q.cn || '', keys: [] };
      await makeKey(c, q.d, r.pk, expiry(r.pk, today()), r.price, 'new'); db.cust.push(c); await dirty(); go('cust', { id: c.id }); UI.toast('Key ban gayi');
    },
    move: async () => {
      if (!(await need())) return; const c = cur(), k = last(c), q = await askReq('Naye mobile ka message'); if (!q) return;
      if (q.d === k.d && !k.ret) return UI.toast('Yeh wohi purana mobile hai', true);
      if (q.g !== c.gmail && !(await UI.confirm('Gmail alag hai', `Record mein ${c.gmail} hai, message mein ${q.g}. Tasdeeq kar li?`, 'Haan, badal dein', true))) return;
      const w = await UI.form('Wapsi Code', [{ k: 'c', l: 'Purane mobile ka Wapsi Code', ph: 'Gum ho gaya to khali chhor dein' }], 'Aage'); if (!w) return;
      let how = 'move';
      if (w.c) { if (w.c.toUpperCase().replace(/[^A-Z2-9]/g, '') !== (await Z.returnCode(k.key, k.d)).replace('-', '')) return UI.toast('Wapsi Code ghalat hai', true); }
      else { const n = c.keys.filter((x) => x.how === 'nocode').length; if (!(await UI.confirm('Bina Wapsi Code?', `Purana mobile chalta reh sakta hai. Pehle ${n} dafa aisa hua hai.`, 'Phir bhi dein', true))) return; how = 'nocode'; }
      k.ret = today(); k.moved = true; c.gmail = q.g; await makeKey(c, q.d, k.pk, k.x, 0, how); await dirty(); render(); UI.toast('Naye mobile ki key ban gayi');
    },
    renew: async () => { if (!(await need())) return; const c = cur(), k = last(c); if (k.ret) return UI.toast('License wapas ho chuka hai', true); if (!k.x) return UI.toast('Yeh pehle se lifetime hai'); const r = await askPk('Maujooda: ' + dmy(k.x) + ' tak'); if (!r) return; await makeKey(c, k.d, r.pk, expiry(r.pk, k.x > today() ? k.x : today()), r.price, 'renew'); await dirty(); render(); UI.toast('Nayi key ban gayi, customer ko bhejein'); },
    again: async () => { if (!(await need())) return; const c = cur(), k = last(c), r = await UI.form('Isi mobile ki nayi key', [{ k: 'shop', l: 'Dukaan ka naam', v: c.shop, req: 1 }], 'Key banayein', 'Naam badalna ho ya purani key wapas ho chuki ho to nayi key dein.'); if (!r) return; const cat = await UI.pick('Kaam', Object.entries(KAAM)); if (!cat) return; if (cat === 'other') { const n = await UI.form('Doosra kaam', [{ k: 'n', l: 'Kaam ka naam', v: c.cn, req: 1 }]); if (!n) return; c.cn = n.n; } c.shop = r.shop; c.cat = cat; k.ret = k.ret || today(); k.moved = true; await makeKey(c, k.d, k.pk, k.x, 0, 'again'); await dirty(); render(); UI.toast('Nayi key ban gayi'); },
    edit: async () => { const c = cur(), r = await UI.form('Record badlein', [{ k: 'owner', l: 'Malik', v: c.owner }, { k: 'mobile', l: 'Mobile', v: c.mobile, t: 'tel', req: 1 }]); if (r) { Object.assign(c, r); await dirty(); render(); } },
    send: () => Z.waText(cur().mobile, keyMsg(cur())), copy: () => Z.copy(keyMsg(cur())), pub: () => Z.copy('ZKP1.' + db.pub),
    chpin: async () => { const r = await UI.form('Naya PIN', [{ k: 'p', l: 'Naya PIN (6 hindse)', t: 'password', req: 1 }, { k: 'q', l: 'Dobara', t: 'password', req: 1 }]); if (!r) return; if (!/^\d{6}$/.test(r.p) || r.p !== r.q) return UI.toast('PIN 6 hindson ka, dono jagah ek jaisa likhein', true); await setPin(r.p); UI.toast('PIN badal gaya'); },
    chmp: async () => { const r = await UI.form('Naya Master Password', [{ k: 'o', l: 'Purana', t: 'password', req: 1 }, { k: 'p', l: 'Naya (kam az kam 8 huroof)', t: 'password', req: 1 }, { k: 'q', l: 'Dobara', t: 'password', req: 1 }]); if (!r) return; if (r.o !== db.mp) return UI.toast('Purana Master Password ghalat hai', true); if (r.p.length < 8 || r.p !== r.q) return UI.toast('Dono jagah ek jaisa, 8 huroof ka likhein', true); db.mp = r.p; await dirty(); render(); UI.toast('Badal gaya. Ab naya backup karein'); },
  };
  let busy = false;
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b || b.closest('.sheetwrap') || busy) return; const d = b.dataset;
    try { if (d.go) go(d.go); else if (d.cust) go('cust', { id: d.cust }); else if (d.act) { busy = d.act !== 'back'; await A[d.act](); } } catch (x) { console.error(x); UI.toast('Kuch ghalat hua, dobara koshish karein', true); } finally { busy = false; }
  });
  $app.addEventListener('input', (e) => { if (e.target.id === 'q') { view.a.q = e.target.value; document.getElementById('res').innerHTML = V.list().res; } });
  $app.addEventListener('keydown', (e) => { if (e.key === 'Enter' && view.n === 'lock') A.open(); });
  // 2 minute bahar rahne par lock
  let gone = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) gone = Date.now(); else if (db && gone && Date.now() - gone > 120000) { UI.closeSheet(); A.lock(); } });
  if (Z.P('App')) Z.P('App').addListener('backButton', back);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  view = { n: (await kv.get('pin')) ? 'lock' : 'setup', a: {} }; render();
})();

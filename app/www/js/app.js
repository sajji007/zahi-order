/* Zahi Order: order, laagat, munafa. Sab kuch mobile ke andar, bina internet ke. */
(async function () {
  'use strict';
  const U = (t) => '\u2060' + t + '\u2060'; // grahak ka apna likha: Urdu likhai mein na badle
  const { esc, num, money, dmy, iso, ic, UI, uid, kv, DAY } = Z;
  const CFG = window.CONFIG, TRIAL = 14, ST = ['Booked', 'Ban raha', 'Tayyar', 'Deliver'], NEXT = ['Banana shuru karein', 'Tayyar ho gaya', 'Deliver kar diya'];
  const KIND = { c: 'Customer', s: 'Supplier', w: 'Karigar' };
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const blank = () => ({ v: 1, shop: null, seq: 100, orders: [], people: [], ledger: [], exp: [], mats: [], products: [], cash: [], galla: null, remind: 3, pin: null, bid: '', trash: [], log: [], drive: null, lang: 'ro', saved: { designs: [], extras: [], costs: [], fields: [] }, trial: 0, lic: '', released: [], seen: 0, shared: 0, gold: null, gl: [] });
  const $app = document.getElementById('app');
  let unlocked = false, away = 0;
  const SECRET = new Set(['report', 'khata', 'people', 'person', 'workers', 'galla', 'exp', 'products', 'pform', 'stock', 'settings', 'saved', 'backup', 'catalog', 'trash', 'sona']);
  const SACT = new Set(['dena', 'exp', 'newprod', 'editprod', 'giveback', 'delorder', 'edpay1', 'orddates', 'gold2w', 'oldgold', 'editgold']);
  let db, dev, L = { st: 'demo', left: TRIAL }, view = { n: 'home', a: {} }, hist = [], draft = null, more = {}, urls = [];

  // ---------- data ----------
  // Purane "save kiye design" ab products hain
  const migrate = () => {
    db.saved.designs.forEach((d) => { const { id, qty: q, costs: c, ...it } = d.item; db.products.push({ id: uid(), name: d.name, item: { ...it, name: it.name || d.name }, costs: d.costs || [], photos: [] }); });
    db.saved.designs = []; db.saved.naap = db.saved.naap || [];
  };
  const load = async () => {
    db = await kv.get('db');
    if (!db) { const t = await Z.loadAuto(); if (t) try { db = JSON.parse(t); } catch (e) { /* kharab copy */ } }
    db = Object.assign(blank(), db || {}); migrate();
  };
  let autoT, upT;
  const save = async () => {
    db.seen = Math.max(db.seen, Date.now());
    try { await kv.set('db', db); } catch (e) { UI.toast('Save nahi hua! Mobile ki storage dekhein', true); throw e; }
    clearTimeout(autoT); autoT = setTimeout(() => Z.saveAuto(JSON.stringify(db)).catch(() => {}), 800);
    if (db.drive) { db.drive.dirty = 1; clearTimeout(upT); upT = setTimeout(() => sync(), 20000); }
  };
  const now = () => Math.max(Date.now(), db.seen); // ghari peeche karne se demo na barhe
  const today = () => iso(Date.now());
  const cat = () => CATS[db.shop.cat];
  const isGold = () => !!cat().sona, isNaap = () => !!cat().naap;
  const catName = () => (db.shop.cat === 'other' ? U(db.shop.catName) : cat().name);
  const gOn = () => Z.P('GDrive');
  const pubKey = () => CFG.PUBLIC_KEY || (CFG.TEST ? db.testKey || '' : '');

  // ---------- license ----------
  const checkLic = async () => {
    L = { st: 'demo', left: TRIAL };
    if (db.lic && pubKey()) {
      const r = await Z.readKey(pubKey(), db.lic);
      if (r && r.p.d === dev) {
        if (!r.p.x || iso(now()) <= r.p.x) { L = { st: 'paid', p: r.p }; return; }
        L = { st: 'end', p: r.p }; return;
      }
    }
    if (db.released.length) { L = { st: 'end' }; return; }
    const left = Math.ceil((db.trial + TRIAL * DAY - now()) / DAY);
    L = left > 0 ? { st: 'demo', left } : { st: 'end' };
  };
  const useKey = async (text) => {
    if (!pubKey()) return 'Is app mein abhi Zahi Tech ki pehchaan nahi lagi.';
    const r = await Z.readKey(pubKey(), text);
    if (!r) return 'Key ghalat hai. Poora message dobara copy karein.';
    if (r.p.d !== dev) return 'Yeh key kisi doosre mobile ki hai.';
    if (db.released.includes(r.p.i)) return 'Yeh license wapas ho chuka hai. Zahi Tech se nayi key lein.';
    if (r.p.g && r.p.g !== db.shop.gmail) return 'Yeh key ' + r.p.g + ' ke liye hai. Settings mein apna Gmail durust karein.';
    if (r.p.x && iso(Date.now()) > r.p.x) return 'Is key ki muddat khatam ho chuki hai.';
    db.lic = r.key; db.seen = Date.now();
    if (r.p.s) db.shop.name = r.p.s;
    if (r.p.c && CATS[r.p.c]) { db.shop.cat = r.p.c; if (r.p.cn) db.shop.catName = r.p.cn; }
    await save(); await checkLic(); return '';
  };
  const requestText = () => 'Zahi Order license chahiye\nDukaan: ' + db.shop.name + '\nMobile: ' + db.shop.mobile + '\nGmail: ' + db.shop.gmail + '\nDevice Code: ' + dev + '\n\nZOR1.' +
    Z.b64u(Z.enc.encode(JSON.stringify({ d: dev, g: db.shop.gmail, s: db.shop.name, o: db.shop.owner, m: db.shop.mobile, c: db.shop.cat, cn: db.shop.catName || '' })));

  // ---------- hisaab ----------
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  const itemsAmt = (o) => sum(o.items, (i) => num(i.qty) * num(i.rate)) + sum(o.extras, (e) => num(e.amount)) - num(o.discount);
  const total = (o) => (o.cancel ? 0 : itemsAmt(o) + num(o.kiraya));
  const lines$ = (a) => sum(a || [], (c) => num(c.qty) * num(c.rate));
  // products ki laagat (1 ki x tadaad) + is order ka extra kharcha
  const cost = (o) => sum(o.items, (i) => lines$(i.costs) * num(i.qty)) + lines$(o.costs);
  const paid = (o) => sum(o.pays, (p) => p.amount);
  const due = (o) => total(o) - paid(o);
  const qty = (o) => sum(o.items, (i) => num(i.qty));
  const real = () => db.orders.filter((o) => !o.quote);
  const person = (id) => db.people.find((p) => p.id === id);
  // + matlab customer se lena hai; supplier mein + matlab dena hai
  const balance = (p) => (p.kind === 'c' ? sum(real().filter((o) => o.person === p.id), due) : 0) + sum(db.ledger.filter((l) => l.person === p.id), (l) => l.amount);
  const book = () => {
    const lena = [], dena = [];
    db.people.forEach((p) => { const b = Math.round(balance(p)); if (!b) return; if ((p.kind === 'c') === b > 0) lena.push([p, Math.abs(b)]); else dena.push([p, Math.abs(b)]); });
    const by = (a, b) => b[1] - a[1]; return { lena: lena.sort(by), dena: dena.sort(by) };
  };
  const report = (test) => {
    const os = real().filter((o) => o.st === 3 && !o.cancel && test(o.delivered)), ex = db.exp.filter((e) => test(e.date));
    const sale = sum(os, itemsAmt), lag = sum(os, cost), kh = sum(ex.filter((e) => e.kind === 'k'), (e) => e.amount), nq = sum(ex.filter((e) => e.kind === 'n'), (e) => e.amount);
    return { n: os.length, sale, lag, kh, nq, net: sale - lag - kh - nq, noCost: os.filter((o) => !cost(o)).length };
  };
  const hide = () => !!db.pin && !unlocked; // PIN laga ho to laagat, munafa aur khata chhupa rahe
  const labour = (o) => { const f = (a) => lines$((a || []).filter((c) => /ma[zj]d[ou]+ri|labou?r/i.test(c.name))); return sum(o.items, (i) => f(i.costs) * num(i.qty)) + f(o.costs); };
  const isLab = (n) => /^khareed$/i.test(n) || /ma[zj]d[ou]+ri|labou?r/i.test(n);
  const needs = (o) => { const m = {}; const add = (c, q) => { if (!isLab(c.name)) m[c.name] = (m[c.name] || 0) + num(c.qty) * q; }; o.items.forEach((i) => (i.costs || []).forEach((c) => add(c, num(i.qty)))); (o.costs || []).forEach((c) => add(c, 1)); return m; };
  const r3 = (n) => +n.toFixed(3);
  const takeMat = (o) => { giveMat(o); o.used = []; for (const [n, q] of Object.entries(needs(o))) { const m = db.mats.find((x) => x.name.toLowerCase() === n.toLowerCase()); if (m) { m.qty = r3(m.qty - q); o.used.push({ m: m.id, q }); } } return o.used.length; };
  const giveMat = (o) => { (o.used || []).forEach((u) => { const m = db.mats.find((x) => x.id === u.m); if (m) m.qty = r3(m.qty + u.q); }); o.used = []; };
  const moveReady = (o, s) => (o.ready || []).forEach((x) => { const p = db.products.find((y) => y.id === x.p); if (p) p.ready = Math.max(0, num(p.ready) + s * x.q); });
  const canReady = (o) => { const m = {}; for (const i of o.items) { if (!i.pid) return null; m[i.pid] = (m[i.pid] || 0) + num(i.qty); } const l = Object.entries(m).map(([p, q]) => ({ p, q })); return l.every((x) => { const p = db.products.find((y) => y.id === x.p); return p && num(p.ready) >= x.q; }) ? l : null; };
  const inStock = () => db.products.filter((p) => num(p.ready) > 0);
  const stockSum = () => { const l = inStock(), c = sum(l, (p) => p.ready * lines$(p.costs)), v = sum(l, (p) => p.ready * num(p.item.rate)); return { c, v, no: l.filter((p) => !lines$(p.costs)).length }; };
  const lowProd = () => db.products.filter((p) => p.low && num(p.ready) <= p.low);
  const left = (o) => Math.round((Date.parse(o.date) - Date.parse(today())) / DAY);
  const near = (o) => !o.quote && !o.cancel && o.st < 3 && o.date && left(o) <= db.remind;
  const badge = (o) => { if (!near(o)) return ''; const d = left(o); return `<span class="tag" style="background:${d <= 0 ? 'var(--r)' : d === 1 ? 'var(--o)' : 'var(--y)'};color:${d <= 0 ? '#fff' : 'var(--k)'}">${d < 0 ? -d + ' din late' : d === 0 ? 'Aaj deni hai' : d === 1 ? 'Kal deni hai' : d + ' din baqi'}</span>`; };
  const edge = (o) => { if (!near(o)) return ''; const d = left(o); return `box-shadow:inset 0 0 0 3px ${d <= 0 ? 'var(--r)' : d === 1 ? 'var(--o)' : 'var(--y)'}`; };
  // galla: jo raqam asal mein aayi ya gayi. id ke shuru mein likhne ka waqt hota hai
  const flow = () => {
    const l = [], who = (id) => (person(id) || {}).name || '';
    db.orders.forEach((o) => o.pays.filter((p) => !p.gold).forEach((p) => l.push({ id: p.id, date: p.date, a: p.amount, to: `data-order="${o.id}"`, t: U(who(o.person)) + ' · Order ' + o.no })));
    db.ledger.forEach((x) => { const p = person(x.person); if (!p) return; if (x.old) return; if (x.amount < 0) l.push({ id: x.id, date: x.date, a: p.kind === 'c' ? -x.amount : x.amount, to: `data-person="${p.id}"`, t: U(p.name) + (x.note ? ' · ' + x.note : '') }); else if (x.cash) l.push({ id: x.id, date: x.date, a: -x.amount, to: `data-person="${p.id}"`, t: U(p.name) + ' · raqam wapas' }); });
    db.exp.filter((e) => e.kind === 'k').forEach((e) => l.push({ id: e.id, date: e.date, a: -e.amount, to: `data-act="edexp" data-v="${e.id}"`, t: e.name }));
    db.cash.forEach((c) => l.push({ id: c.id, date: c.date, a: c.amount, t: c.note, to: `data-act="edcash" data-v="${c.id}"` }));
    return db.galla ? l.filter((x) => parseInt(x.id.slice(0, 8), 36) > db.galla.at) : [];
  };
  const inHand = () => (db.galla ? db.galla.open + sum(flow(), (x) => x.a) : 0);
  // ---------- delete aur tabdeeli ka record: 30 din tak wapas aa sakta hai ----------
  const KEEP = 30 * DAY;
  const jot = (t) => { db.log.push({ at: Date.now(), t }); if (db.log.length > 300) db.log = db.log.slice(-300); };
  const bin = (kind, name, data) => { db.trash.push({ id: uid(), at: Date.now(), kind, name, data }); jot('Delete: ' + name); };
  const purge = async () => {
    const old = db.trash.filter((x) => Date.now() - x.at > KEEP); if (!old.length) return; db.trash = db.trash.filter((x) => !old.includes(x));
    for (const x of old) if (x.kind === 'order') for (const m of [...x.data.o.photos, x.data.o.voice].filter(Boolean)) await kv.del('m:' + m);
  };
  const alive = (k) => db.people.filter((p) => (!k || p.kind === k) && !p.gone);
  const byName = (a, b) => (b.fixed ? 1 : 0) - (a.fixed ? 1 : 0) || a.name.localeCompare(b.name);
  const RowEd = (act, id, extra = '') => `<button class="row" data-act="${act}" data-v="${id}" ${extra}>`;
  const PEN = () => `<span class="sub" style="display:flex">${ic('other', 17)}</span>`;
  const findPerson = (kind, name, mobile = '') => {
    const k = Z.intl(mobile), n = name.trim().toLowerCase();
    let p = db.people.find((q) => q.kind === kind && (k ? Z.intl(q.mobile) === k && q.name.toLowerCase() === n : q.name.toLowerCase() === n)) || (k && db.people.find((q) => q.kind === kind && !q.mobile && q.name.toLowerCase() === n));
    if (!p) db.people.push(p = { id: uid(), kind, name: name.trim(), mobile });
    if (mobile) p.mobile = mobile; delete p.gone; return p;
  };
  const sizeTxt = (i) => { const s = [i.l, i.w, i.h].filter((v) => String(v || '').trim()); return s.length ? s.join(' x ') + ' ' + i.u : ''; };
  // ---------- sunar: zewar ki qeemat aur sone ki laagat khud banti hai ----------
  const regold = (d) => d.items.forEach((i) => {
    if (!i.g) return; const x = Sona.price(i.g); i.rate = String(x.total);
    const c = x.net && num(i.g.rate) ? [{ au: 1, name: i.g.k === 'ch' ? 'Chandi' : 'Sona ' + Sona.kn(i.g.k), qty: +(x.net / 96).toFixed(6), rate: num(i.g.rate) }] : [];
    if (d.prod) d.costs = [...c, ...d.costs.filter((y) => !y.au)]; else i.costs = [...c, ...(i.costs || []).filter((y) => !y.au)];
  });
  const goldRows = (g) => { const x = Sona.price(g); return [[`${x.net < x.all ? 'Saaf wazan' : 'Wazan'} ${Sona.wtg(x.net)}`, x.gold], ...(x.pol ? [['Polish ' + Sona.r2(x.pol) + ' ratti', x.polA]] : []), ...(num(g.mk) ? [['Mazdoori', num(g.mk)]] : []), ...(num(g.nag) ? [['Nag', num(g.nag)]] : [])]; };
  const goldSub = (i) => { const g = i.g, x = Sona.price(g); return [Sona.kn(g.k), 'Wazan ' + Sona.wtg(x.all), num(g.nw) ? 'Nag ' + num(g.nw) + ' ratti' : '', num(g.pc) > 1 ? num(g.pc) + ' adad' : ''].filter(Boolean).join(', '); };
  const goldBox = (g) => goldRows(g).map(([t, a]) => `<div style="display:flex;justify-content:space-between;gap:10px"><span>${t}</span><b>${money(a)}</b></div>`).join('') + `<div style="display:flex;justify-content:space-between;font-size:18px"><b>Qeemat</b><b>Rs ${money(Sona.price(g).total)}</b></div>`;
  const goldBal = (id) => { const m = {}; db.gl.filter((x) => x.person === id).forEach((x) => { m[x.k] = Sona.r2((m[x.k] || 0) + x.w); }); return Object.entries(m).filter(([, w]) => Math.abs(w) >= 0.01); };
  const cq = (c) => (c.au ? Sona.wt(c.qty * 96) : num(c.qty));
  // ---------- darzi: naap ----------
  const naapRows = (v) => Object.entries(v || {}).filter(([, x]) => x);
  const naapTxt = (x) => x.n + ': ' + naapRows(x.v).slice(0, 3).map(([k, v]) => k + ' ' + v).join(', ');
  const naapGrid = (x) => `<div class="naap">${naapRows(x.v).map(([k, v]) => `<div><span class="sub">${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>${x.note ? `<div class="sub">${esc(U(x.note))}</div>` : ''}`;
  const naapForm = async (was) => {
    const S = cat().sets; let set = was && was.set;
    if (!set) { set = await UI.pick('Kis cheez ka naap?', Object.entries(S).map(([k, x]) => [k, x[0]])); if (!set) return null; }
    const ks = [...new Set([...S[set][1], ...db.saved.naap, ...Object.keys((was && was.v) || {})])];
    const r = await UI.form(was ? 'Naap badlein' : 'Naya naap: ' + S[set][0], [{ k: 'n', l: 'Kis ka naap', v: was ? was.n : 'Khud', req: 1 }, { k: 'note', l: 'Note', v: was && was.note, ph: 'Jaise: dheela rakhna hai' }, ...ks.map((k, i) => ({ k: 'm' + i, l: k, v: was && was.v[k], t: 'dec' })), { k: 'x', l: '+ Apna khana (naam)' }, { k: 'xv', l: 'Us ka naap', t: 'dec' }], 'Save karein', 'Inch mein likhein. Jo zaroori na ho khali chhor dein.', was && was.del, true);
    if (!r || r.del) return r; const v = {}; ks.forEach((k, i) => { if (r['m' + i]) v[k] = r['m' + i]; });
    if (r.x) { if (!ks.includes(r.x)) db.saved.naap.push(r.x); if (r.xv) v[r.x] = r.xv; }
    if (!naapRows(v).length) { UI.toast('Kam az kam ek naap likhein', true); return null; }
    return { id: was ? was.id : uid(), set, n: r.n, v, note: r.note, at: today() };
  };
  const known = (d) => { const k = Z.intl(d.mobile), n = d.name.trim().toLowerCase(); return n && db.people.find((q) => q.kind === 'c' && q.name.toLowerCase() === n && (!k || !q.mobile || Z.intl(q.mobile) === k)); };
  const naapBox = (i, n) => `${i.naap ? `<b>Naap: ${i.naap.n === 'Khud' ? 'Khud' : esc(U(i.naap.n))}${i.naap.auto ? ' <span class="sub">(save kiya hua)</span>' : ''}</b>${naapGrid(i.naap)}` : ''}<button class="btn ${i.naap ? 'line' : 'blue'} sm" data-act="naap" data-v="${n}">${i.naap ? 'Naap badlein' : 'Naap likhein ya chunein'}</button>`;
  // purane customer ka naap naye order mein khud lag jaye. Haath se chuna, likha ya hataya hua naap nahi badalta
  const autoNaap = () => {
    if (!isNaap() || !draft || draft.prod || draft.id) return; const p = known(draft), l = (p && p.naap) || [];
    draft.items.forEach((i) => { const x = i.naap; if (i.nonaap || (x && (x.ed || x.keep || (!x.auto && l.some((y) => y.id === x.id))))) return; i.naap = l.length ? { ...JSON.parse(JSON.stringify(l[0])), auto: 1 } : null; });
  };
  const itemSub = (i) => [i.g ? goldSub(i) : '', i.naap ? 'Naap: ' + (i.naap.n === 'Khud' ? 'Khud' : U(i.naap.n)) : '', sizeTxt(i), ...Object.entries(i.f || {}).filter(([, v]) => v).map(([k, v]) => k + ': ' + v), ...(i.acc || [])].filter(Boolean).join(', ');

  // ---------- screens ----------
  const go = (n, a = {}, replace) => { if (!replace) hist.push([view, window.scrollY]); view = { n, a }; render(); window.scrollTo(0, 0); };
  const root = (n) => { hist = []; view = { n, a: {} }; if (n !== 'home') hist.push([{ n: 'home', a: {} }, 0]); render(); window.scrollTo(0, 0); };
  const back = async () => {
    if (UI.sheetOpen()) return UI.closeSheet();
    if ((view.n === 'form' || view.n === 'pform') && draft && draft.touched && !(await UI.confirm('Abhi save nahi hua', 'Wapas jane se likha hua khatam ho jaye ga.', 'Wapas jayein', true))) return;
    const h = hist.pop();
    if (h) { view = h[0]; render(); window.scrollTo(0, h[1]); } else if (Z.P('App')) Z.P('App').exitApp();
  };
  const top = (t, right = '') => `<header class="top"><button class="ib" data-act="back" aria-label="Wapas">${ic('back')}</button><h1>${esc(t)}</h1>${right}</header>`;
  const nav = (c) => `<nav class="nav" aria-label="Menu">${[['home', 'home', 'Home'], ['orders', 'ord', 'Orders'], ['products', 'other', 'Products'], ['khata', 'khata', 'Khata'], ['report', 'rep', 'Munafa']].map(([n, i, l]) => `<button data-root="${n}" ${n === c ? 'aria-current="page"' : ''}>${ic(i)}${l}</button>`).join('')}</nav>`;
  const tag = (o) => (o.quote ? '<span class="tag sq">Quotation</span>' : o.cancel ? '<span class="tag sx">Cancel</span>' : `<span class="tag s${o.st}">${ST[o.st]}</span>`);
  const none = (t) => `<div class="empty">${t}</div>`;
  const inp = (l, path, v, x = '') => `<label class="fld">${esc(l)}<input type="${/type=/.test(x) ? '' : 'text'}" data-b="${path}" value="${esc(v)}" ${x} autocomplete="off"></label>`.replace('type="" ', '');
  const NUM = 'inputmode="decimal"';

  const goldFields = (i, n) => { const g = i.g, p = `items.${n}.g.`; return `<div class="chips">${Sona.K.map(([k, l]) => `<button class="chip" data-act="karat" data-n="${n}" data-v="${k}" aria-pressed="${g.k === k}">${l}</button>`).join('')}</div>
        <div class="three" style="align-items:end">${inp('Tola', p + 't', g.t, NUM)}${inp('Masha', p + 'm', g.m, NUM)}${inp('Ratti', p + 'r', g.r, NUM)}</div>
        <div class="two" style="align-items:end">${inp('Ya gram mein', p + 'gr', g.gr, NUM)}${inp('Rate fi tola (' + Sona.kn(g.k) + ')', p + 'rate', g.rate, NUM)}${inp('Polish (ratti fi tola)', p + 'pol', g.pol, NUM)}${inp('Mazdoori', p + 'mk', g.mk, NUM)}${inp('Nag ki qeemat', p + 'nag', g.nag, NUM)}${inp('Nag ka wazan (ratti)', p + 'nw', g.nw, NUM)}${inp('Kitne adad', p + 'pc', g.pc, NUM)}</div>
        <div id="gp${n}" style="background:var(--t);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:5px;font-size:15px">${goldBox(g)}</div>`; };
  const itemCard = (d, i, n) => {
    const C = cat(), fl = [...C.fields, ...db.saved.fields];
    return `<section class="card"><div style="display:flex;justify-content:space-between;align-items:center"><h2>${d.items.length > 1 ? 'Cheez ' + (n + 1) : d.prod ? 'Product' : 'Kya banana hai?'}</h2>${d.items.length > 1 ? `<button class="ib neg" data-act="rmitem" data-v="${n}" aria-label="Cheez hatayein">${ic('x')}</button>` : ''}</div>
        ${!d.prod && db.products.length ? `<button class="btn blue sm" data-act="useprod" data-v="${n}">Mere products se chunein</button>${i.name ? '' : '<div class="sub" style="text-align:center">ya custom order neeche likhein</div>'}` : ''}
        ${C.items.length ? `<div class="chips">${C.items.map((x) => `<button class="chip" data-act="iname" data-n="${n}" data-v="${esc(x)}" aria-pressed="${i.name === x}">${esc(x)}</button>`).join('')}</div>` : ''}
        ${inp('Naam', `items.${n}.name`, i.name, 'placeholder="Upar se chunein ya khud likhein"')}
        ${i.g ? goldFields(i, n) : C.naap ? '' : `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) 82px;gap:7px;align-items:end">${inp('Lambai', `items.${n}.l`, i.l, NUM)}${inp('Chaurai', `items.${n}.w`, i.w, NUM)}${inp('Oonchai', `items.${n}.h`, i.h, NUM)}<label class="fld">Naap<select data-b="items.${n}.u" style="padding:8px 6px">${['ft', 'inch', 'cm'].map((u) => `<option ${u === i.u ? 'selected' : ''}>${u}</option>`).join('')}</select></label></div>`}
        ${C.naap && !d.prod ? `<div id="nb${n}" style="background:var(--t);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:10px">${naapBox(i, n)}</div>` : ''}
        ${d.prod || i.g ? '' : `<div class="two">${inp('Tadaad', 'items.' + n + '.qty', i.qty, NUM)}${inp('Rate (1 ka)', 'items.' + n + '.rate', i.rate, NUM)}</div>`}
        <button class="btn tint sm" data-act="more" data-v="${i.id}" aria-expanded="${!!more[i.id]}">${more[i.id] ? 'Tafseel band karein' : 'Mazeed tafseel'}</button>
        ${more[i.id] ? `<div class="two">${fl.map((k, m) => `${inp(k, `items.${n}.f.${k}`, i.f[k], C.opts[k] ? `list="o${n}-${m}"` : '')}${C.opts[k] ? `<datalist id="o${n}-${m}">${C.opts[k].map((v) => `<option value="${esc(v)}">`).join('')}</datalist>` : ''}`).join('').replace(/<\/label><datalist/g, '<datalist').replace(/<\/datalist>/g, '</datalist></label>')}</div>
          ${C.acc.length ? `<div class="sub">Sath ka saman</div><div class="chips">${C.acc.map((x) => `<button class="chip" data-act="acc" data-n="${n}" data-v="${esc(x)}" aria-pressed="${i.acc.includes(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
          <div class="two"><button class="btn line sm" data-act="addfield">+ Apna khana</button>${d.prod ? '' : `<button class="btn line sm" data-act="saveprod" data-v="${n}">Product bana lein</button>`}</div>` : ''}</section>`;
  };
  const lines = (k, a, f) => a.map((x, n) => `<div class="row"><span>${f(x)}</span><span style="display:flex;align-items:center"><span class="amt">${money(k === 'costs' ? num(x.qty) * num(x.rate) : x.amount)}</span><button class="ib neg" data-act="rmline" data-k="${k}" data-v="${n}" aria-label="Hatayein">${ic('x', 20)}</button></span></div>`).join('');
  const costLine = (c) => `<b>${esc(c.name)}</b><span class="sub" style="display:block">${cq(c)} x ${money(num(c.rate))}</span>`;

  const V = {
    reg1: () => `<main style="justify-content:center;min-height:100vh;background:var(--g);color:#fff;gap:18px">
      <div style="text-align:center">${ic('ord', 64)}<h1 style="font:700 54px/1 'Barlow Condensed',sans-serif;margin-top:8px">Zahi Order</h1><p style="font-size:18px;margin-top:6px">Banane walon ka hisaab: order, laagat, munafa</p></div>
      <div class="card" style="color:var(--k)"><h2>${TRIAL} din muft chalayein</h2>
      ${gOn() && !view.a.typed ? `<p class="note">Aap ka hisaab aap ki apni Google Drive mein khud mehfooz hota rahe ga.</p><button class="btn green" data-act="glogin">Gmail se login</button><p class="note">Internet sirf pehli dafa chahiye. Us ke baad app bina internet ke chalti hai.</p>` : `<label class="fld">Aap ka Gmail<input type="email" id="gmail" value="${esc(view.a.gmail || '')}" placeholder="naam@gmail.com" autocomplete="email"></label>
      <p class="note">License isi Gmail par banega, is liye apna sahi Gmail likhein.</p>
      <button class="btn green" data-act="reg1">Aage chalein</button>`}<button class="btn plain sm" data-act="restore">Purana backup wapas layein</button></div>
      <p style="text-align:center;font-size:15px">Zahi Tech · 0301-8820444</p></main>`,
    reg2: () => `${top('Aap ka kaam kya hai?')}<main><p class="note">Ek dafa chun lein, phir har order mein usi kaam ki cheezein aayengi.</p>
      ${Object.entries(CATS).map(([k, c]) => `<button class="btn line" style="min-height:72px;justify-content:flex-start;font-size:19px;gap:16px;padding-left:20px" data-act="cat" data-v="${k}"><span class="pos" style="display:flex">${ic(c.icon, 34)}</span>${esc(c.name)}</button>`).join('')}</main>`,
    reg3: () => `${top('Karobar register karein')}<main><div class="card">
      ${view.a.cat === 'other' ? `<label class="fld">Aap ke kaam ka naam<input type="text" id="r-catName" placeholder="Jaise: Aluminium, Sheesha"></label>` : `<div class="row" style="padding:0"><span class="sub">Kaam</span><b>${esc(CATS[view.a.cat].name)}</b></div>`}
      <label class="fld">Karobar ka naam<input type="text" id="r-name" placeholder="Jaise: Ali Pinjra House"></label><label class="fld">Malik ka naam<input type="text" id="r-owner"></label>
      <label class="fld">Mobile number<input type="tel" id="r-mobile" placeholder="03xx-xxxxxxx"></label><label class="fld">Pata<input type="text" id="r-address"></label></div>
      <button class="btn yellow" data-act="reg3">${TRIAL} din ka demo shuru karein</button></main>`,

    home: () => {
      const b = book(), c = [0, 0, 0, 0]; real().filter((o) => !o.cancel).forEach((o) => c[o.st]++);
      const soon = db.orders.filter(near).sort((x, y) => (x.date < y.date ? -1 : 1));
      const old = db.orders.length && Date.now() - (lastBk() || db.trial) > 3 * DAY, low = db.mats.filter((m) => m.qty < 0 || (m.low && m.qty <= m.low)), lowP = lowProd();
      return `<header style="background:var(--g);color:#fff;padding:calc(14px + var(--safe-area-inset-top,env(safe-area-inset-top,0px))) 14px 16px"><div style="display:flex;gap:12px;align-items:center">
        ${db.shop.logo ? `<img src="${esc(db.shop.logo)}" alt="" style="width:50px;height:50px;object-fit:contain;background:#fff;border-radius:12px">` : ''}
        <div style="flex:1;min-width:0"><h1 style="font:700 32px/1.05 'Barlow Condensed',sans-serif">${esc(U(db.shop.name))}</h1><div style="font-size:14px">${esc(catName())}</div></div>
        <button class="ib" style="background:var(--gd)" data-go="settings" aria-label="Settings">${ic('gear')}</button></div>
        ${L.st === 'paid' ? '' : `<button class="btn yellow sm" style="margin-top:12px;justify-content:space-between" data-go="license"><span>${L.st === 'demo' ? 'Demo: ' + L.left + ' din baqi' : 'License ki muddat khatam'}</span><u>License lagayein</u></button>`}</header>
      <main>${soon.length ? `<section style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:inset 0 0 0 3px ${left(soon[0]) <= 0 ? 'var(--r)' : 'var(--y)'}"><div style="padding:11px 14px;font-weight:700;font-size:17px;background:${left(soon[0]) <= 0 ? 'var(--r);color:#fff' : 'var(--y)'}">${soon.length} order ki delivery qareeb</div><div style="padding:2px 14px">${soon.slice(0, 5).map((o) => `<button class="row" data-order="${o.id}"><span><b>${esc(U(person(o.person).name))}</b><span class="sub" style="display:block">No ${o.no} · ${esc(o.items[0].name)} · ${ST[o.st]}</span></span>${badge(o)}</button>`).join('')}${soon.length > 5 ? `<div class="sub" style="padding:10px 0">Aur ${soon.length - 5} order</div>` : ''}</div></section>` : ''}${old ? '<button class="warn" data-go="backup">3 din se backup bahar nahi bheja. Abhi backup karein.</button>' : ''}
      ${isGold() ? (() => { const g = db.gold, f = g && g.at === today(); return `<button class="card" style="border:0;text-align:start;gap:2px;${f ? '' : 'background:var(--y)'}" data-act="setrate"><span class="sub" ${f ? '' : 'style="color:var(--k)"'}>${f ? 'Aaj ka rate fi tola' : g ? 'Rate purana hai (' + dmy(g.at) + '). Aaj ka likhein' : 'Pehle aaj ka sone ka rate likhein'}</span>${g ? `<b style="font-size:16px">24K ${money(g.r24)} · 22K ${money(Sona.rate(g, '22'))} · 21K ${money(Sona.rate(g, '21'))}</b>` : '<b>Rate likhein</b>'}</button>`; })() : ''}
      <button class="btn blue" style="min-height:58px;font-size:20px" data-act="new">${ic('plus')} Naya order</button>${inStock().length ? '<button class="btn yellow" data-act="sell">Stock se bechein</button>' : ''}
      <div class="two"><button class="card" style="border:0;text-align:start;gap:0" data-root="khata"><span class="sub">Lena hai</span><span class="pos" style="font:700 31px/1.1 'Barlow Condensed',sans-serif">${hide() ? '••••' : 'Rs ' + money(sum(b.lena, (x) => x[1]))}</span></button>
      <button class="card" style="border:0;text-align:start;gap:0" data-act="dena"><span class="sub">Dena hai</span><span class="neg" style="font:700 31px/1.1 'Barlow Condensed',sans-serif">${hide() ? '••••' : 'Rs ' + money(sum(b.dena, (x) => x[1]))}</span></button></div>
      <h2>Order kahan tak pohanche</h2><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px">${ST.map((s, i) => `<button class="s${i}" style="border:0;border-radius:14px;padding:9px 2px 10px" data-act="stage" data-v="${s}"><span style="font:700 33px/1 'Barlow Condensed',sans-serif;display:block">${c[i]}</span><span style="font-size:13px;font-weight:600">${s}</span></button>`).join('')}</div>
      ${low.length || lowP.length ? `<button class="card" style="border:0;text-align:start" data-go="stock"><b class="neg">Stock kam hai</b><span class="sub">${[...low.map((m) => esc(m.name) + ' (' + m.qty + ' ' + esc(m.unit) + ')'), ...lowP.map((p) => esc(p.name) + ' (' + num(p.ready) + ')')].join(', ')}</span></button>` : ''}
      <div class="three"><button class="btn line sm" data-act="exp" data-v="k">Kharcha</button><button class="btn line sm" data-act="exp" data-v="n">Nuqsan</button><button class="btn line sm" data-go="stock">Stock</button><button class="btn line sm" data-go="galla">Galla</button><button class="btn line sm" data-go="workers">Karigar</button><button class="btn line sm" data-go="catalog">Catalog</button></div>${isGold() ? '<button class="btn line sm" data-go="sona">Sone ka khata</button>' : ''}<button class="btn line sm" data-go="people">Customer aur supplier</button>${db.pin && unlocked ? '<button class="btn plain sm" data-act="relock">Hisaab dobara lock karein</button>' : ''}</main>${nav('home')}`;
    },

    orders: () => {
      const a = view.a; a.tab = a.tab || 'Chal rahe'; const q = (a.q || '').toLowerCase();
      const ok = { 'Chal rahe': (o) => !o.quote && !o.cancel && o.st < 3, Quotation: (o) => o.quote, Cancel: (o) => o.cancel, Sab: () => true };
      const f = ok[a.tab] || ((o) => !o.quote && !o.cancel && ST[o.st] === a.tab);
      const rows = db.orders.filter((o) => f(o) && (!q || [o.no, person(o.person).name, person(o.person).mobile, ...o.items.map((i) => i.name)].join(' ').toLowerCase().includes(q))).sort((x, y) => y.no - x.no);
      const list = rows.slice(0, a.max || 60).map((o) => `<section class="card" style="gap:9px;${edge(o)}"><button style="border:0;background:none;padding:0;text-align:start;display:flex;flex-direction:column;gap:8px" data-order="${o.id}">
        <span style="display:flex;justify-content:space-between;gap:10px;width:100%"><span><b style="font-size:18px;font-weight:700">${esc(U(person(o.person).name))}</b>${o.urgent ? ' <span class="neg" style="font-weight:700">Zaroori</span>' : ''}<span class="sub" style="display:block">No ${o.no} · ${qty(o)} ${esc(o.items[0].name)}${o.items.length > 1 ? ' +' + (o.items.length - 1) : ''}${o.counter ? ' · Counter' : ''}</span></span><span style="display:flex;flex-direction:column;gap:5px;align-items:flex-end">${tag(o)}${badge(o)}</span></span>
        <span style="display:flex;justify-content:space-between;width:100%;font-size:15px"><span>${o.st === 3 ? 'Deliver ' + dmy(o.delivered) : o.date ? 'Delivery ' + dmy(o.date) : 'Tareekh nahi'}</span><span>${o.quote ? 'Total' : 'Baqaya'} <b>${money(o.quote ? total(o) : due(o))}</b></span></span></button>
        ${!o.quote && !o.cancel && o.st < 3 ? `<button class="btn tint sm" data-act="next" data-v="${o.id}">${NEXT[o.st]}</button>` : ''}</section>`).join('');
      return { html: `${top('Orders', `<button class="ib" data-act="new" aria-label="Naya order">${ic('plus')}</button>`)}<main><input type="text" id="q" value="${esc(a.q || '')}" placeholder="Naam, number ya cheez dhoondein" aria-label="Dhoondein">
        <div class="chips">${['Chal rahe', ...ST, 'Quotation', 'Cancel', 'Sab'].map((t) => `<button class="chip" data-act="tab" data-v="${t}" aria-pressed="${t === a.tab}">${t}</button>`).join('')}</div><div id="res" style="display:flex;flex-direction:column;gap:12px">`, res: (list || none('Yahan koi order nahi')) + (rows.length > (a.max || 60) ? '<button class="btn line" data-act="morerows">Aur dikhayein</button>' : ''), end: `</div></main>${nav('orders')}` };
    },

    form: () => {
      const d = draft;
      const it = d.items.map((i, n) => itemCard(d, i, n)).join('');
      const auto = d.items.map((i, n) => (i.costs && i.costs.length ? `<div class="row"><span><b>${esc(i.name)}</b> <span class="sub">${i.g ? 'sona aur laagat' : 'product se'}</span><span class="sub" style="display:block">${num(i.qty)} x ${money(lines$(i.costs))}</span></span><span style="display:flex;align-items:center"><span class="amt">${money(lines$(i.costs) * num(i.qty))}</span><button class="ib neg" ${i.g ? 'style="display:none"' : ''} data-act="rmauto" data-v="${n}" aria-label="Product ki laagat hatayein">${ic('x', 20)}</button></span></div>` : '')).join('');
      return `${top(d.id ? (d.quote ? 'Quotation ' : 'Order ') + d.no : 'Naya order')}<main>
        <section class="card">${alive('c').some((p) => p.name !== 'Counter') ? '<button class="btn blue sm" data-act="pickcust">Customer list se chunein</button>' : ''}<div class="two">${inp('Customer ka naam', 'name', d.name, 'list="ppl"')}${inp('Mobile', 'mobile', d.mobile, 'type="tel"')}</div>${d.id ? '' : `<label class="chk"><input type="checkbox" data-b="fixed" ${d.fixed ? 'checked' : ''}>Permanent customer banayein</label>`}<datalist id="ppl">${alive('c').map((p) => `<option value="${esc(p.name)}">`).join('')}</datalist></section>
        ${it}<button class="btn line" data-act="additem">+ Aik aur cheez</button>
        <section class="card" style="gap:4px"><h2>Mazeed raqam ya baat</h2>${lines('extras', d.extras, (e) => `<b>${esc(e.name)}</b>`)}<button class="btn tint sm" style="margin-top:8px" data-act="addextra">+ Cheez add karein</button></section>
        ${hide() ? '' : `<section class="card" style="gap:4px"><h2>Laagat <span class="sub">(sirf aap ko dikhegi)</span></h2><div id="auto">${auto}</div>${lines('costs', d.costs, costLine)}<button class="btn tint sm" style="margin-top:8px" data-act="addcost">${auto ? '+ Extra kharcha add karein' : '+ Kharcha add karein'}</button></section>`}
        <section class="card"><div class="two">${inp('Delivery kiraya', 'kiraya', d.kiraya, NUM)}${inp('Riayat (discount)', 'discount', d.discount, NUM)}${d.id && !d.quote ? '' : inp('Advance mila', 'adv', d.adv, NUM)}${inp('Delivery tareekh', 'date', d.date, 'type="date"')}${inp('Karigar', 'worker', d.worker, 'list="wks"')}</div><datalist id="wks">${alive('w').map((p) => `<option value="${esc(p.name)}">`).join('')}</datalist>
          ${isGold() ? `<label class="fld">Sone ka rate<select data-b="lock"><option value="book" ${d.lock !== 'deliver' ? 'selected' : ''}>Booking wala rate pakka</option><option value="deliver" ${d.lock === 'deliver' ? 'selected' : ''}>Delivery ke din ka rate</option></select></label>` : ''}
          <label class="chk"><input type="checkbox" data-b="urgent" ${d.urgent ? 'checked' : ''}>Zaroori order</label>
          <label class="fld">Note<textarea rows="2" data-b="note">${esc(d.note)}</textarea></label>
          <div class="two"><button class="btn line sm" data-act="photo">${ic('cam')} Tasveer</button><button class="btn line sm" data-act="voice">${ic('mic')} <span id="vlabel">${rec ? 'Rokein' : 'Awaaz'}</span></button></div>
          ${media(d, true)}</section>
        <section class="card" style="background:var(--k);color:#fff;gap:6px;font-size:17px" id="tot"></section>
        <button class="btn green" data-act="saveorder">${d.id && !d.quote ? 'Save karein' : 'Order book karein'}</button>${d.id && !d.quote ? '' : '<button class="btn line" data-act="savequote">Sirf quotation banayein</button>'}</main>`;
    },

    order: () => {
      const o = db.orders.find((x) => x.id === view.a.id), p = person(o.person), t = total(o), pf = itemsAmt(o) - cost(o);
      return `${top((o.quote ? 'Quotation ' : 'Order ') + o.no, `<button class="ib" data-act="edit" aria-label="Badlein">${ic('other')}</button>`)}<main>
        <section class="card"><div style="display:flex;justify-content:space-between;gap:10px"><div><b style="font-size:20px;font-weight:700">${esc(U(p.name))}</b><div class="sub">${esc(p.mobile)}</div></div><span style="display:flex;flex-direction:column;gap:5px;align-items:flex-end">${tag(o)}${badge(o)}</span></div>
        ${o.quote ? '<button class="btn green" data-act="confirmquote">Customer maan gaya, order banayein</button>' : !o.cancel && o.st < 3 ? `<button class="btn green" data-act="next" data-v="${o.id}">${NEXT[o.st]}</button>` : ''}
        <button class="btn yellow" data-act="receipt">${o.quote ? 'Quotation' : 'Receipt'} WhatsApp par bhejein</button>${!o.quote && !o.cancel && o.st === 2 ? '<button class="btn blue sm" data-act="readymsg">Customer ko batayein: tayyar hai</button>' : ''}${!o.quote && !o.cancel && o.st < 2 ? '<button class="btn line sm" data-act="parchi">Karigar ko parchi bhejein (bina rate)</button>' : ''}</section>
        <div class="list">${o.items.map((i) => `<div class="row"><span><b>${esc(i.name)}</b><span class="sub" style="display:block">${i.g && num(i.qty) === 1 ? goldRows(i.g).map(([t, a]) => t + ': ' + money(a)).join('<br>') : num(i.qty) + ' x ' + money(num(i.rate))}${itemSub(i) ? '<br>' + esc(itemSub(i)) : ''}</span></span><span class="amt">${money(num(i.qty) * num(i.rate))}</span></div>${i.naap ? naapGrid(i.naap) : ''}`).join('')}
        ${o.extras.map((e) => `<div class="row"><b>${esc(e.name)}</b><span class="amt">${e.amount ? money(e.amount) : ''}</span></div>`).join('')}${num(o.kiraya) ? `<div class="row"><b>Delivery kiraya</b><span class="amt">${money(num(o.kiraya))}</span></div>` : ''}${num(o.discount) ? `<div class="row"><b>Riayat</b><span class="amt">-${money(num(o.discount))}</span></div>` : ''}
        <div class="row"><b>Total</b><span class="amt">${money(t)}</span></div></div>
        ${o.quote ? '' : `<section class="card"><div style="display:flex;justify-content:space-between;align-items:end"><span class="sub">Baqaya</span><span class="big ${due(o) > 0 ? 'neg' : 'pos'}">Rs ${money(due(o))}</span></div>
        ${o.pays.map((x) => `${RowEd('edpay1', x.id)}<span>${esc(x.note || 'Wasooli')} <span class="sub">${dmy(x.date)}</span></span><span style="display:flex;align-items:center;gap:10px"><span class="amt">${money(x.amount)}</span>${PEN()}</span></button>`).join('')}
        <div class="two"><button class="btn blue sm" data-act="pay">Wasooli likhein</button><button class="btn line sm" data-act="remind">Yaad dehani</button></div>${isGold() ? `<button class="btn line sm" data-act="oldgold">Purana sona mila</button><div class="sub">Sone ka rate: ${o.lock === 'deliver' ? 'delivery ke din ka' : 'booking wala pakka'}</div>` : ''}</section>`}
        ${hide() ? '' : `<section class="card" style="gap:4px"><h2>Laagat aur munafa <span class="sub">(sirf aap ko)</span></h2>${o.items.filter((i) => lines$(i.costs)).map((i) => `<div class="row"><span>${esc(i.name)} <span class="sub">${num(i.qty)} x ${money(lines$(i.costs))}</span></span><span class="amt">${money(lines$(i.costs) * num(i.qty))}</span></div>`).join('')}${o.costs.map((c) => `<div class="row"><span>${esc(c.name)} <span class="sub">${num(c.qty)} x ${money(num(c.rate))}</span></span><span class="amt">${money(num(c.qty) * num(c.rate))}</span></div>`).join('')}
        <div class="row"><b>Is order ka munafa</b><span class="amt ${pf < 0 ? 'neg' : 'pos'}">${cost(o) ? money(pf) : 'Laagat likhein'}</span></div></section>`}
        <section class="card" style="gap:6px"><div class="sub">Book: ${dmy(o.made)}${o.date ? ' · Delivery: ' + dmy(o.date) : ''}${o.delivered ? ' · Deliver hua: ' + dmy(o.delivered) : ''}</div>${o.worker ? `<div>Karigar: <b>${esc(U(o.worker))}</b></div>${isGold() ? '<button class="btn tint sm" data-act="gold2w">Is karigar ka sona likhein</button>' : ''}` : ''}${o.note ? `<div style="white-space:pre-line">${esc(U(o.note))}</div>` : ''}${media(o)}</section>
        <div class="two">${!o.quote && !o.cancel && o.st > 0 && !o.counter ? '<button class="btn line sm" data-act="prev">Aik qadam wapas</button>' : ''}${o.quote || o.cancel ? '' : '<button class="btn line sm" data-act="cancel">Order cancel</button>'}</div><div class="two"><button class="btn line sm" data-act="edit">Order badlein</button><button class="btn line sm neg" data-act="delorder">Order delete</button></div>${o.quote ? '' : '<button class="btn plain sm" data-act="orddates">Tareekhein badlein</button>'}<button class="btn plain sm" data-act="again">Aisa hi dobara order</button></main>`;
    },

    products: () => {
      const q = (view.a.q || '').toLowerCase(), l = db.products.filter((p) => !q || (p.name + ' ' + p.item.name).toLowerCase().includes(q)).sort((x, y) => x.name.localeCompare(y.name));
      const res = l.map((p) => { const c = lines$(p.costs), m = num(p.item.rate) - c; return `<section class="card" style="gap:10px"><button style="border:0;background:none;padding:0;text-align:start;display:flex;gap:12px;width:100%" data-act="editprod" data-v="${p.id}">${p.photos[0] ? `<img data-img="${p.photos[0]}" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:12px;background:var(--l);flex:none">` : ''}<span style="flex:1;min-width:0"><b style="font-size:18px;font-weight:700">${esc(p.name)}</b><span class="sub" style="display:block">${esc([p.item.g ? goldSub(p.item) : '', sizeTxt(p.item), p.item.f.Rang].filter(Boolean).join(' · '))}</span></span><span class="amt" style="font-size:18px">${money(num(p.item.rate))}</span></button>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span style="font-size:15px">${num(p.ready) ? `<b>Stock mein: ${p.ready}</b><br>` : ''}${c ? `Laagat ${money(c)} · <b class="${m < 0 ? 'neg' : 'pos'}">Munafa ${money(m)}</b>` : '<span class="neg">Laagat nahi likhi</span>'}</span></div><div class="three"><button class="btn tint sm" data-act="orderprod" data-v="${p.id}">Order</button><button class="btn tint sm" data-act="addstock" data-v="${p.id}">Stock mein dalein</button><button class="btn tint sm" data-act="counter" data-v="${p.id}">Counter sale</button></div></section>`; }).join('');
      return { html: `${top('Products', `<button class="ib" data-act="newprod" aria-label="Naya product">${ic('plus')}</button>`)}<main><button class="btn blue" data-act="newprod">+ Naya product</button>${db.products.length > 5 ? `<input type="text" id="q" value="${esc(view.a.q || '')}" placeholder="Product dhoondein" aria-label="Dhoondein">` : ''}<div id="res" style="display:flex;flex-direction:column;gap:12px">`, res: res || none(q ? 'Is naam ka product nahi' : 'Jo cheez baar baar banti hai, us ka product bana lein. Laagat ek dafa likhein, phir har order mein khud aaye gi.'), end: `</div></main>${nav('products')}` };
    },
    pform: () => { const d = draft; return `${top(d.id ? 'Product badlein' : 'Naya product')}<main>
        <section class="card">${inp('Product ka naam (aap ki pehchaan ke liye)', 'name', d.name, 'placeholder="Jaise: Murghi pinjra 4 khanay"')}<button class="btn line sm" data-act="photo">${ic('cam')} Tasveer</button>${media(d, true)}</section>
        ${itemCard(d, d.items[0], 0)}
        <section class="card" style="gap:4px"><h2>1 product ki laagat</h2>${lines('costs', d.costs, costLine)}<button class="btn tint sm" style="margin-top:8px" data-act="addcost">+ Kharcha add karein</button></section>
        ${isGold() ? '<p class="note">Sone ka rate badalte hi is product ki qeemat khud badal jaye gi.</p>' : `<section class="card">${inp('Bechne ka rate (1 ka)', 'items.0.rate', d.items[0].rate, NUM)}<button class="btn line sm" data-act="percent">Munafa % se rate nikalein</button></section>`}
        <section class="card" style="background:var(--k);color:#fff;gap:6px;font-size:17px" id="tot"></section>
        <button class="btn green" data-act="storeprod">Product save karein</button>${d.id ? '<button class="btn line sm neg" data-act="delprod">Product delete karein</button>' : ''}</main>`; },

    khata: () => {
      const a = view.a, b = book(), l = a.dena ? b.dena : b.lena;
      return `${top('Khata')}<main><div class="two"><button class="btn ${a.dena ? 'line' : 'green'} sm" data-act="ktab" data-v="" aria-pressed="${!a.dena}">Lena hai</button><button class="btn ${a.dena ? 'green' : 'line'} sm" data-act="ktab" data-v="1" aria-pressed="${!!a.dena}">Dena hai</button></div>
        <div><div class="sub">${a.dena ? 'Kul dena' : 'Kul lena'}</div><div class="big ${a.dena ? 'neg' : 'pos'}">Rs ${money(sum(l, (x) => x[1]))}</div></div>
        <div class="list">${l.map(([p, m]) => `<button class="row" data-person="${p.id}"><span><b>${esc(U(p.name))}</b><span class="sub" style="display:block">${esc(p.mobile || KIND[p.kind])}</span></span><span class="amt">${money(m)}</span></button>`).join('') || none('Sab hisaab clear hai')}</div>
        <button class="btn blue" data-act="addperson">+ Naya khata</button><button class="btn line" data-go="people">Sab customer aur supplier</button></main>${nav('khata')}`;
    },
    people: () => {
      const a = view.a, k = a.k || 'c', q = (a.q || '').toLowerCase(), T = [['c', 'Customer'], ['f', 'Permanent'], ['s', 'Supplier'], ['w', 'Karigar']];
      const l = alive().filter((p) => (k === 'f' ? p.kind === 'c' && p.fixed : p.kind === k) && p.name !== 'Counter' && (!q || (p.name + ' ' + (p.mobile || '') + ' ' + (p.address || '')).toLowerCase().includes(q))).sort(byName);
      const res = l.map((p) => { const b = Math.round(balance(p)), n = p.kind === 'c' ? real().filter((o) => o.person === p.id && !o.cancel).length : 0; return `<button class="row" data-person="${p.id}"><span><b>${esc(U(p.name))}</b>${p.fixed ? ' <span class="tag s0" style="font-size:12px;padding:2px 8px">Permanent</span>' : ''}<span class="sub" style="display:block">${[p.mobile ? U(esc(p.mobile)) : '', n ? n + ' order' : ''].filter(Boolean).join(' · ')}</span></span><span class="amt ${b ? ((p.kind === 'c') === b > 0 ? 'pos' : 'neg') : ''}">${b ? money(Math.abs(b)) : 'Clear'}</span></button>`; }).join('');
      return { html: `${top('Customer aur supplier', `<button class="ib" data-act="${k === 'w' ? 'addworker' : 'addperson'}" data-v="${k === 's' ? 's' : k === 'f' ? 'f' : 'c'}" aria-label="Naya khata">${ic('plus')}</button>`)}<main><button class="btn blue" data-act="${k === 'w' ? 'addworker' : 'addperson'}" data-v="${k === 's' ? 's' : k === 'f' ? 'f' : 'c'}">+ ${k === 's' ? 'Naya supplier' : k === 'w' ? 'Naya karigar' : k === 'f' ? 'Naya permanent customer' : 'Naya customer'}</button><div class="chips">${T.map(([v, t]) => `<button class="chip" data-act="ptab" data-v="${v}" aria-pressed="${v === k}">${t}</button>`).join('')}</div><input type="text" id="q" value="${esc(a.q || '')}" placeholder="Naam ya number dhoondein" aria-label="Dhoondein"><div class="list" id="res">`, res: res || none('Yahan koi nahi'), end: '</div></main>' };
    },
    person: () => {
      const p = person(view.a.id), b = Math.round(balance(p)), s = p.kind !== 'c', w = p.kind === 'w', lena = s ? b < 0 : b > 0;
      const os = real().filter((o) => o.person === p.id && !(o.cancel && !paid(o))).sort((x, y) => y.no - x.no), ls = db.ledger.filter((l) => l.person === p.id).sort((x, y) => (x.date < y.date ? 1 : -1));
      return `${top(U(p.name), `<button class="ib" data-act="editperson" aria-label="Badlein">${ic('other')}</button>`)}<main><section class="card"><div><div class="sub">${!b ? 'Hisaab' : lena ? 'In se lena hai' : 'In ko dena hai'}${p.mobile ? ' · ' + esc(p.mobile) : ''}</div>${p.fixed ? '<span class="tag s0" style="display:inline-block">Permanent customer</span>' : ''}<div class="big ${lena || !b ? 'pos' : 'neg'}">${b ? 'Rs ' + money(Math.abs(b)) : 'Clear'}</div></div>
        <div class="two"><button class="btn blue sm" data-act="ledger" data-v="-1">${s ? 'Raqam di' : 'Raqam mili'}</button><button class="btn line sm" data-act="ledger" data-v="1">${w ? 'Kaam likhein' : s ? 'Udhaar maal liya' : 'Udhaar diya'}</button></div>
        ${w ? `<div class="two"><div><div class="sub">Is mahine kaam</div><b>Rs ${money(sum(db.ledger.filter((l) => l.person === p.id && l.amount > 0 && l.date.startsWith(today().slice(0, 7))), (l) => l.amount))}</b></div><div><div class="sub">Is mahine tadaad</div><b>${sum(db.ledger.filter((l) => l.person === p.id && l.n && l.date.startsWith(today().slice(0, 7))), (l) => l.n)}</b></div></div><button class="btn yellow sm" data-act="wsend">Hisaab WhatsApp par bhejein</button>` : ''}${!s && b < 0 ? '<button class="btn line sm" data-act="refund">Raqam wapas ki</button>' : ''}
        ${!s && b > 0 ? '<button class="btn yellow sm" data-act="remindp">Yaad dehani bhejein</button>' : ''}</section>
        ${isNaap() && !s ? `<h2>Naap</h2>${(p.naap || []).map((x) => `<section class="card" style="gap:8px"><button style="border:0;background:none;padding:0;text-align:start;display:flex;justify-content:space-between;align-items:center" data-act="ednaap" data-v="${x.id}"><span><b>${esc(U(x.n))}</b> <span class="sub">${esc(cat().sets[x.set] ? cat().sets[x.set][0] : '')} · ${dmy(x.at)}</span></span>${PEN()}</button>${naapGrid(x)}</section>`).join('')}<button class="btn blue sm" data-act="addnaap">+ Naya naap</button>` : ''}${isGold() ? `<h2>Sone ka khata</h2><section class="card">${goldBal(p.id).map(([k, w]) => `<div><div class="sub">${w > 0 ? 'In se sona lena hai' : 'In ka sona dena hai'} · ${Sona.kn(k)}</div><b style="font-size:20px" class="${w > 0 ? 'pos' : 'neg'}">${Sona.wtg(Math.abs(w))}</b></div>`).join('') || '<div class="sub">Koi sona baqi nahi</div>'}<div class="two"><button class="btn blue sm" data-act="goldgl" data-v="1">Sona diya</button><button class="btn line sm" data-act="goldgl" data-v="-1">Sona mila</button></div></section>${db.gl.some((x) => x.person === p.id) ? `<div class="list">${db.gl.filter((x) => x.person === p.id).sort((x, y) => (x.date < y.date ? 1 : -1)).map((x) => `${RowEd('edgl', x.id)}<span><b>${x.w > 0 ? 'Sona diya' : 'Sona mila'} · ${Sona.kn(x.k)}</b><span class="sub" style="display:block">${dmy(x.date)}${x.note ? ' · ' + esc(U(x.note)) : ''}</span></span><span style="display:flex;align-items:center;gap:10px"><span class="amt">${Sona.wt(Math.abs(x.w))}</span>${PEN()}</span></button>`).join('')}</div>` : ''}` : ''}
        ${p.address || p.note ? `<section class="card" style="gap:4px">${p.address ? `<div>${esc(U(p.address))}</div>` : ''}${p.note ? `<div class="sub" style="white-space:pre-line">${esc(U(p.note))}</div>` : ''}</section>` : ''}${os.length ? `<section class="card"><div class="two"><div><div class="sub">Kul order</div><b>${os.filter((o) => !o.cancel).length}</b></div><div><div class="sub">Kul khareedari</div><b>Rs ${money(sum(os, total))}</b></div></div></section><h2>Orders</h2><div class="list">${os.map((o) => `<button class="row" data-order="${o.id}"><span><b>No ${o.no}</b><span class="sub" style="display:block">${esc(o.items[0].name)} · ${o.cancel ? 'Cancel' : ST[o.st]}</span></span><span class="amt">${due(o) ? money(due(o)) : 'Clear'}</span></button>`).join('')}</div>` : ''}
        ${ls.length ? `<h2>Len den</h2><div class="list">${ls.map((l) => `${RowEd('edledger', l.id)}<span><b>${esc(l.note || (l.amount < 0 ? (s ? 'Raqam di' : 'Raqam mili') : w ? 'Kaam' : s ? 'Udhaar maal' : 'Udhaar'))}</b><span class="sub" style="display:block">${dmy(l.date)}</span></span><span style="display:flex;align-items:center;gap:10px"><span class="amt ${l.amount < 0 ? 'pos' : 'neg'}">${l.amount < 0 ? '-' : '+'}${money(Math.abs(l.amount))}</span>${PEN()}</span></button>`).join('')}</div>` : ''}<div class="two"><button class="btn line sm" data-act="editperson">Badlein</button><button class="btn line sm neg" data-act="delperson">Delete karein</button></div></main>`;
    },

    exp: () => {
      const a = view.a, k = a.k || 'k', m = a.m || today().slice(0, 7), l = db.exp.filter((e) => e.kind === k && e.date.startsWith(m)).sort((x, y) => (x.date < y.date ? 1 : -1));
      return `${top('Kharcha aur nuqsan')}<main><div class="two"><button class="btn ${k === 'k' ? 'green' : 'line'} sm" data-act="etab" data-v="k" aria-pressed="${k === 'k'}">Kharcha</button><button class="btn ${k === 'n' ? 'green' : 'line'} sm" data-act="etab" data-v="n" aria-pressed="${k === 'n'}">Nuqsan</button></div>${monthBar(m)}
        <div class="big ${k === 'n' ? 'neg' : ''}">Rs ${money(sum(l, (e) => e.amount))}</div><button class="btn blue" data-act="addexp" data-v="${k}">+ Naya ${k === 'k' ? 'kharcha' : 'nuqsan'}</button>
        <div class="list">${l.map((e) => `${RowEd('edexp', e.id)}<span><b>${esc(e.name)}</b><span class="sub" style="display:block">${dmy(e.date)}</span></span><span style="display:flex;align-items:center;gap:10px"><span class="amt">${money(e.amount)}</span>${PEN()}</span></button>`).join('') || none('Is mahine kuch nahi likha')}</div></main>`;
    },
    report: () => {
      const a = view.a, m = a.m || today().slice(0, 7), r = report((d) => (a.day ? d === today() : d.startsWith(m))), w = Math.max(r.sale, r.lag + r.kh + r.nq, 1);
      const leg = (c, l, v, cl = '') => `<div class="row"><span style="display:flex;gap:11px;align-items:center"><span aria-hidden="true" style="width:16px;height:16px;border-radius:5px;background:${c}"></span>${l}</span><span class="amt ${cl}">${money(v)}</span></div>`;
      return `${top('Munafa report')}<main><div class="two"><button class="btn ${a.day ? 'line' : 'green'} sm" data-act="rtab" data-v="" aria-pressed="${!a.day}">Mahana</button><button class="btn ${a.day ? 'green' : 'line'} sm" data-act="rtab" data-v="1" aria-pressed="${!!a.day}">Aaj</button></div>${a.day ? '' : monthBar(m)}
        <section class="card" style="background:var(--k);color:#fff;gap:2px"><span>${r.net < 0 ? 'Nuqsan mein' : 'Net profit'}</span><span style="font:700 58px/1 'Barlow Condensed',sans-serif;color:${r.net < 0 ? '#FFB4AB' : 'var(--y)'}">Rs ${money(r.net)}</span><span style="font-size:15px">${r.n} order deliver hue</span></section>
        <div><div style="display:flex;justify-content:space-between;font-weight:700;font-size:18px"><span>Sale</span><span>${money(r.sale)}</span></div><div aria-hidden="true" style="margin-top:8px;display:flex;gap:3px;height:32px;border-radius:10px;overflow:hidden;background:var(--l)">${[[r.lag, 'var(--b)'], [r.kh, 'var(--o)'], [r.nq, 'var(--r)'], [Math.max(0, r.net), 'var(--y)']].filter((x) => x[0] > 0).map((x) => `<div style="width:${x[0] / w * 100}%;background:${x[1]}"></div>`).join('')}</div></div>
        <div class="list">${leg('var(--b)', 'Laagat (maal aur mazdoori)', r.lag)}${leg('var(--o)', 'Kharcha', r.kh)}${leg('var(--r)', 'Damage aur nuqsan', r.nq)}${leg('var(--y)', 'Net profit', r.net, r.net < 0 ? 'neg' : '')}</div>
        ${r.noCost ? `<div class="warn">${r.noCost} order ki laagat nahi likhi, is liye munafa zyada nazar aa raha hai.</div>` : ''}
        <p class="note">Sirf deliver hue order sale mein ginay jate hain. Advance aur delivery kiraya munafa mein shamil nahi.</p>${((b) => (b.items.length ? `<h2>Sab se zyada bikne wali cheezein</h2><div class="list">${b.items.map((i) => `<div class="row"><span><b>${esc(i.n)}</b><span class="sub" style="display:block">Sale ${money(i.a)}</span></span><span class="amt">${i.q}</span></div>`).join('')}</div>` : '') + (b.people.length ? `<h2>Sab se ache customer</h2><div class="list">${b.people.map((i) => `<div class="row"><span><b>${esc(U(i.n))}</b><span class="sub" style="display:block">${i.q} order</span></span><span class="amt">${money(i.a)}</span></div>`).join('')}</div>` : ''))(best(inPeriod()[0]))}<button class="btn yellow" data-act="share">PDF ya Excel bhejein</button><button class="btn line" data-act="exp" data-v="k">Kharcha aur nuqsan dekhein</button></main>${nav('report')}`;
    },
    stock: () => { const buy = shopping(); const st = stockSum(), pl = db.products.filter((p) => num(p.ready) > 0 || p.low).sort((x, y) => x.name.localeCompare(y.name)); return `${top('Stock')}<main>
      <h2>Tayyar cheezein</h2>${pl.length ? `<section class="card" style="background:var(--k);color:#fff;gap:6px"><div style="display:flex;justify-content:space-between"><span>Stock mein lagi raqam</span><b>Rs ${money(st.c)}</b></div><div style="display:flex;justify-content:space-between"><span>Bikne par milegi</span><b>Rs ${money(st.v)}</b></div><div style="display:flex;justify-content:space-between;align-items:center"><span>Is mein munafa</span><span style="font:700 34px/1 'Barlow Condensed',sans-serif;color:${st.v < st.c ? '#FFB4AB' : 'var(--y)'}">Rs ${money(st.v - st.c)}</span></div>${st.no ? `<span style="font-size:14px">${st.no} cheez ki laagat nahi likhi, is liye munafa zyada nazar aa raha hai.</span>` : ''}</section>
      <div class="list">${pl.map((p) => `${RowEd('prodstock', p.id)}<span><b>${esc(p.name)}</b><span class="sub" style="display:block">Laagat ${money(lines$(p.costs))} · Rate ${money(num(p.item.rate))}${p.low && num(p.ready) <= p.low ? ' · <span class="neg">Kam hai</span>' : ''}</span></span><span style="display:flex;align-items:center;gap:10px"><span class="amt">${num(p.ready)}</span>${PEN()}</span></button>`).join('')}</div>` : '<p class="note">Agar aap cheezein bana kar ya khareed kar rakhte hain to yahan daalein. Sirf order par kaam karte hain to is ki zaroorat nahi.</p>'}
      <div class="two"><button class="btn blue sm" data-act="addstock">+ Stock mein dalein</button><button class="btn yellow sm" data-act="sell" ${inStock().length ? '' : 'disabled style="opacity:.45"'}>Stock se bechein</button></div>
      <h2>Kacha maal</h2>${buy.length ? `<section class="card" style="gap:4px"><h2>Khareedna hai <span class="sub">(booked orders ke liye)</span></h2>${buy.map((x) => `<div class="row"><b>${esc(x.n)}</b><span class="amt neg">${x.q} ${esc(x.u)}</span></div>`).join('')}<button class="btn yellow sm" style="margin-top:8px" data-act="sendbuy">List WhatsApp par bhejein</button></section>` : ''}<button class="btn blue" data-act="addmat">+ Naya maal</button><div class="list">${db.mats.map((m) => `<div class="row"><button style="border:0;background:none;padding:0;text-align:start;flex:1" data-act="editmat" data-v="${m.id}"><b>${esc(m.name)}</b><span class="sub" style="display:block">Rate ${money(m.rate)}${m.low && m.qty <= m.low ? ' · <span class="neg">Kam hai</span>' : ''}</span></button><span style="display:flex;align-items:center;gap:6px"><button class="ib tint" data-act="mat" data-s="-1" data-v="${m.id}" aria-label="${esc(m.name)} nikala">−</button><span class="amt" style="min-width:58px;text-align:center">${m.qty} ${esc(m.unit)}</span><button class="ib tint" data-act="mat" data-s="1" data-v="${m.id}" aria-label="${esc(m.name)} aya">+</button></span></div>`).join('') || none('Jaali, pipe, lakri, jo maal rakhte hain yahan likhein')}</div><p class="note">Order "Ban raha" hote hi us ka maal yahan se khud kam ho jata hai. Laagat mein cheez ka naam aur naap wohi rakhein jo yahan hai.</p></main>`; },
    sell: () => { const d = view.a, l = inStock().sort((x, y) => x.name.localeCompare(y.name)), q = (d.q || '').toLowerCase(); const t = sellSum(d);
      return { html: `${top('Stock se bechein')}<main>${l.length > 6 ? `<input type="text" id="q" value="${esc(d.q || '')}" placeholder="Cheez dhoondein" aria-label="Dhoondein">` : ''}<div class="list" id="res">`, res: l.filter((p) => !q || p.name.toLowerCase().includes(q)).map((p) => `<div class="row" style="flex-wrap:wrap"><span style="flex:1;min-width:0"><b>${esc(p.name)}</b><span class="sub" style="display:block">Stock mein ${p.ready}</span></span><span style="display:flex;align-items:center;gap:6px"><button class="ib tint" data-act="sq" data-s="-1" data-v="${p.id}" aria-label="${esc(p.name)} kam">−</button><b style="min-width:30px;text-align:center;font-size:19px">${d.n[p.id] || 0}</b><button class="ib tint" data-act="sq" data-s="1" data-v="${p.id}" aria-label="${esc(p.name)} zyada">+</button></span>${d.n[p.id] ? `<label class="fld" style="width:100%">Rate (1 ka)<input type="text" ${NUM} data-sr="${p.id}" value="${esc(d.r[p.id] == null ? p.item.rate : d.r[p.id])}"></label>` : ''}</div>`).join('') || none('Stock mein kuch nahi'), end: `</div>
        <section class="card"><div class="two"><label class="fld">Customer (na likhein to Counter)<input type="text" data-sf="name" value="${esc(d.name || '')}" list="ppl" autocomplete="off"></label><label class="fld">Mobile<input type="tel" data-sf="mobile" value="${esc(d.mobile || '')}" autocomplete="off"></label><label class="fld">Riayat (discount)<input type="text" ${NUM} data-sf="disc" value="${esc(d.disc || '')}"></label><label class="fld">Kitni raqam mili<input type="text" ${NUM} data-sf="got" value="${esc(d.got == null ? '' : d.got)}" placeholder="Khali = poori"></label></div><datalist id="ppl">${alive('c').map((p) => `<option value="${esc(p.name)}">`).join('')}</datalist></section>
        <section class="card" style="background:var(--k);color:#fff;gap:6px;font-size:17px" id="stot">${sellTot(t)}</section><button class="btn green" data-act="dosell">Bech diya</button></main>` }; },
    workers: () => `${top('Karigar')}<main><button class="btn blue" data-act="addworker">+ Naya karigar</button><div class="list">${alive('w').map((p) => { const b = Math.round(balance(p)); return `<button class="row" data-person="${p.id}"><span><b>${esc(U(p.name))}</b><span class="sub" style="display:block">${!b ? 'Hisaab clear' : b > 0 ? 'Is ko dena hai' : 'Peshgi le rakhi hai'}</span></span><span class="amt ${b > 0 ? 'neg' : 'pos'}">${b ? money(Math.abs(b)) : ''}</span></button>`; }).join('') || none('Karigar ka naam likhein, phir us ka kaam aur raqam yahan rahe gi')}</div><p class="note">Order "Tayyar" hone par app khud karigar ki mazdoori poochhe gi. Mazdoori order ki laagat mein pehle se shamil hai, is liye isay kharchay mein dobara na likhein.</p></main>`,
    galla: () => {
      if (!db.galla) return `${top('Galla')}<main><section class="card"><h2>Abhi galle mein kitni raqam hai?</h2><p class="note">Ek dafa gin kar likhein. Us ke baad app khud hisaab rakhe gi.</p><button class="btn green" data-act="gopen">Raqam likhein</button></section></main>`;
      const d = view.a.d || today(), l = flow().filter((x) => x.date === d).reverse(), i = sum(l.filter((x) => x.a > 0), (x) => x.a), o = -sum(l.filter((x) => x.a < 0), (x) => x.a);
      return `${top('Galla')}<main><section class="card" style="background:var(--k);color:#fff;gap:2px"><span>Abhi itni raqam honi chahiye</span><span style="font:700 54px/1 'Barlow Condensed',sans-serif;color:var(--y)">Rs ${money(inHand())}</span></section>
        <div class="two"><button class="btn green sm" data-act="cash" data-v="1">+ Raqam aayi</button><button class="btn line sm" data-act="cash" data-v="-1">− Raqam nikali</button></div><button class="btn line sm" data-act="count">Gin kar milayein</button>
        <div style="display:flex;align-items:center;justify-content:space-between"><button class="ib tint" data-act="gday" data-v="-1" aria-label="Pichla din">${ic('back')}</button><b style="font-size:18px">${d === today() ? 'Aaj' : dmy(d)}</b><button class="ib tint nxt" data-act="gday" data-v="1" aria-label="Agla din">${ic('back')}</button></div>
        <div class="two"><div class="card" style="gap:0"><span class="sub">Aayi</span><span class="mono pos">${money(i)}</span></div><div class="card" style="gap:0"><span class="sub">Gayi</span><span class="mono neg">${money(o)}</span></div></div>
        <div class="list">${l.map((x) => `<button class="row" ${x.to}><b>${esc(x.t)}</b><span style="display:flex;align-items:center;gap:10px"><span class="amt ${x.a < 0 ? 'neg' : 'pos'}">${x.a < 0 ? '-' : '+'}${money(Math.abs(x.a))}</span>${PEN()}</span></button>`).join('') || none('Is din koi len den nahi')}</div><p class="note">Order ki wasooli, khata, karigar aur kharcha khud shamil hota hai.</p></main>`;
    },
    catalog: () => { const l = db.products; return `${top('Catalog')}<main>${l.length ? `<p class="note">Jo products customer ko dikhane hain un par nishaan rakhein. Zyada se zyada 20. Tasveer product mein lagayein, wohi yahan aaye gi.</p><div class="list">${l.map((p, i) => `<label class="row"><span style="display:flex;gap:12px;align-items:center;min-width:0"><input type="checkbox" data-pc="${p.id}" ${i < 20 ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--g);flex:none">${p.photos[0] ? `<img data-img="${p.photos[0]}" alt="" style="width:46px;height:46px;object-fit:cover;border-radius:10px;flex:none">` : ''}<span><b>${esc(p.name)}</b>${p.photos[0] ? '' : '<span class="sub neg" style="display:block">Tasveer nahi</span>'}</span></span><span class="amt">${money(num(p.item.rate))}</span></label>`).join('')}</div><button class="btn yellow" data-act="mkcatalog" data-v="1">Rate ke sath bhejein</button><button class="btn line" data-act="mkcatalog" data-v="">Rate ke baghair bhejein</button>` : none('Pehle Products mein cheezein, tasveer aur rate likhein') + '<button class="btn blue" data-root="products">Products kholein</button>'}</main>`; },
    sona: () => { const g = db.gold, l = alive().map((p) => [p, goldBal(p.id)]).filter((x) => x[1].length), od = {}; real().forEach((o) => !o.cancel && o.pays.forEach((p) => { if (p.gold && p.date.startsWith(today().slice(0, 7))) od[p.gold.k] = (od[p.gold.k] || 0) + Sona.ratti(p.gold); })); const side = (t, sg) => { const r = l.flatMap(([p, b]) => b.filter(([, w]) => w * sg > 0).map(([k, w]) => `<button class="row" data-person="${p.id}"><span><b>${esc(U(p.name))}</b><span class="sub" style="display:block">${KIND[p.kind]} · ${Sona.kn(k)}</span></span><span class="amt ${sg > 0 ? 'pos' : 'neg'}">${Sona.wt(Math.abs(w))}</span></button>`)); return `<h2>${t}</h2><div class="list">${r.join('') || none('Kuch nahi')}</div>`; };
      return `${top('Sone ka khata')}<main><div class="list">${g ? Sona.K.filter(([k]) => Sona.rate(g, k)).map(([k, n]) => `<div class="row"><b>${n}</b><span class="amt">${money(Sona.rate(g, k))}</span></div>`).join('') + `<div class="row"><span class="sub">Polish ${num(g.pol)} ratti fi tola · Kaat ${num(g.kaat)} ratti fi tola</span></div>` : none('Rate abhi nahi likha')}</div><button class="btn blue" data-act="setrate">Rate, polish aur kaat likhein</button>${side('Sona lena hai', 1)}${side('Sona dena hai', -1)}${Object.keys(od).length ? `<h2>Is mahine purana sona mila</h2><div class="list">${Object.entries(od).map(([k, w]) => `<div class="row"><b>${Sona.kn(k)}</b><span class="amt">${Sona.wtg(w)}</span></div>`).join('')}</div>` : ''}<p class="note">Karigar ko sona dein to us ke khatay mein "Sona diya" likhein, zewar wapas aaye to "Sona mila".</p></main>`; },

    settings: () => { const s = db.shop, lk = L.st === 'paid'; return `${top('Settings')}<main>
      <div class="list"><button class="row" data-act="edshop" ${lk ? 'disabled' : ''}><span class="sub">Karobar ka naam${lk ? ' (lock)' : ''}</span><b>${esc(U(s.name))}</b></button><button class="row" data-act="edcat"><span class="sub">Kaam${db.orders.length || lk ? ' (lock)' : ''}</span><b>${esc(catName())}</b></button>
      <button class="row" data-act="edinfo"><span class="sub">Mobile</span><b>${esc(s.mobile)}</b></button><button class="row" data-act="edinfo"><span class="sub">Pata</span><b>${s.address ? esc(U(s.address)) : 'Likhein'}</b></button><button class="row" data-act="edgmail" ${lk ? 'disabled' : ''}><span class="sub">Gmail${lk ? ' (lock)' : ''}</span><b>${esc(s.gmail)}</b></button><button class="row" data-act="edpay"><span class="sub">JazzCash / Easypaisa</span><b>${esc(s.pay ? s.pay.no : 'Likhein')}</b></button><button class="row" data-act="lang"><span class="sub">Zaban</span><b>${db.lang === 'ur' ? 'اردو' : 'Roman Urdu'}</b></button><button class="row" data-act="logo"><span class="sub">Logo</span><b>${s.logo ? 'Badlein' : 'Lagayein'}</b></button></div>
      <div class="list"><button class="row" data-go="license"><span><b>License</b></span><span class="amt ${L.st === 'end' ? 'neg' : 'pos'}">${L.st === 'paid' ? (L.p.x ? dmy(L.p.x) + ' tak' : 'Lifetime') : L.st === 'demo' ? 'Demo ' + L.left + ' din' : 'Khatam'}</span></button>
      <button class="row" data-go="backup"><span><b>Backup</b></span><span class="amt">${lastBk() ? dmy(iso(lastBk())) : 'Abhi nahi hua'}</span></button><button class="row" data-go="trash"><span><b>Delete aur tabdeeli ka record</b></span><span class="amt">${db.trash.length || ''}</span></button><button class="row" data-go="saved"><span><b>Save ki hui cheezein</b></span><span class="amt">${db.saved.extras.length + db.saved.costs.length + db.saved.fields.length + db.saved.naap.length}</span></button></div>
      <div class="list"><button class="row" data-act="setpin"><span><b>Hisaab ka PIN</b><span class="sub" style="display:block">Laagat, munafa aur khata chhupayein</span></span><span class="amt ${db.pin ? 'pos' : ''}">${db.pin ? 'Laga hua' : 'Band'}</span></button><button class="row" data-act="setremind"><span><b>Delivery ki yaad dehani</b></span><span class="amt">${db.remind} din pehle</span></button></div>
      <button class="btn line" data-act="help">Zahi Tech se madad</button><p class="note" style="text-align:center">Zahi Order ${esc(CFG.VERSION)}${CFG.TEST ? ' · TEST' : ''}<br>Zahi Tech · 0301-8820444</p></main>`; },
    trash: () => { const t = db.trash.slice().reverse(), g = db.log.slice().reverse().slice(0, 100), tm = (x) => { const d = new Date(x); return dmy(iso(x)) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }; return `${top('Delete aur tabdeeli')}<main><h2>Delete kiya hua</h2><p class="note">30 din tak wapas la sakte hain, us ke baad khud khatam ho jata hai.</p><div class="list">${t.map((x) => `<div class="row"><span><b>${esc(x.name)}</b><span class="sub" style="display:block">${tm(x.at)}</span></span><button class="btn tint sm" style="width:auto" data-act="untrash" data-v="${x.id}">Wapas layein</button></div>`).join('') || none('Kuch delete nahi kiya')}</div><h2>Tabdeeli ka record</h2><div class="list">${g.map((x) => `<div class="row"><span>${esc(x.t)}<span class="sub" style="display:block">${tm(x.at)}</span></span></div>`).join('') || none('Abhi koi tabdeeli nahi')}</div></main>`; },
    saved: () => `${top('Save ki hui cheezein')}<main>${[['fields', 'Apne khanay'], ['extras', 'Mazeed cheezein'], ['costs', 'Laagat ki cheezein'], ...(isNaap() ? [['naap', 'Naap ke khanay']] : [])].map(([k, t]) => `<h2>${t}</h2><div class="list">${db.saved[k].map((x, i) => `<div class="row"><b>${esc(x.name || x)}</b><button class="ib neg" data-act="rmsaved" data-k="${k}" data-v="${i}" aria-label="Hatayein">${ic('x', 20)}</button></div>`).join('') || none('Kuch nahi')}</div>`).join('')}</main>`,
    license: () => `${top('License')}<main>${L.st === 'paid' ? `<section class="card" style="background:var(--g);color:#fff;gap:4px"><span style="font-size:23px;font-weight:700">Licensed</span><span>${L.p.x ? dmy(L.p.x) + ' tak' : 'Lifetime'}. Sirf is mobile aur is Gmail par.</span></section>`
      : `<section class="card" style="background:var(--y);gap:4px"><span style="font-size:22px;font-weight:700">${L.st === 'demo' ? 'Demo: ' + L.left + ' din baqi' : 'Muddat khatam'}</span><span>${L.st === 'demo' ? 'Demo mein sab kuch chalta hai.' : 'Purana hisaab, khata aur wasooli chalti rahegi. Naya order license ke baad banega.'}</span></section>`}
      <section class="card"><div><div class="sub">Aap ka Device Code</div><div class="mono">${dev}</div></div>
      ${L.st === 'paid' ? '' : `<button class="btn blue" data-act="reqwa">Zahi Tech ko WhatsApp karein</button><button class="btn line sm" data-act="reqcopy">Message copy karein</button>`}</section>
      <section class="card"><label class="fld">License key<textarea id="key" rows="3" placeholder="Zahi Tech ka bheja hua message yahan paste karein"></textarea></label><button class="btn green" data-act="usekey">License lagayein</button></section>
      ${CFG.TEST && !CFG.PUBLIC_KEY ? `<section class="card"><h2>Sirf test ke liye</h2><p class="note">${db.testKey ? 'Key Maker jura hua hai.' : 'Pehle Key Maker ka Public Code yahan jorein.'}</p><button class="btn line sm" data-act="pair">Key Maker jorein</button></section>` : ''}
      ${L.st === 'paid' ? '<button class="btn line neg" data-act="giveback">License wapas karein (mobile badalna hai)</button>' : ''}</main>`,
    backup: () => `${top('Backup')}<main>${gOn() ? `<section class="card"><h2>Khudkar backup</h2>${db.drive ? `<div><div class="sub">${esc(db.drive.email)}</div><b class="${db.drive.stop ? 'neg' : 'pos'}">${db.drive.stop ? 'Ruka hua hai' : db.drive.at ? 'Aakhri: ' + dmy(iso(db.drive.at)) : 'Abhi pehla backup hona hai'}</b></div>${db.drive.stop === 'dev' ? '<p class="note">Yeh Gmail doosre mobile par bhi chal raha hai. Isi mobile se backup rakhna hai to dobara login karein.</p>' : db.drive.stop ? '<p class="note">Google ne ijazat band kar di. Dobara login karein.</p>' : '<p class="note">Internet milte hi naya hisaab khud Drive mein chala jata hai.</p>'}<div class="two"><button class="btn green sm" data-act="dsync">Abhi backup karein</button><button class="btn line sm" data-act="glogin">Dobara login</button></div>` : '<p class="note">Gmail se login karein, phir backup khud hota rahe ga.</p><button class="btn green" data-act="glogin">Gmail se login</button>'}</section>` : ''}<section class="card"><div><div class="sub">Aakhri backup file</div><div class="mono">${db.shared ? dmy(iso(db.shared)) : 'Abhi nahi hua'}</div></div><p class="note">Button dabayein aur <b>Drive</b> chunein, taake file aap ke Gmail mein mehfooz ho. Har 3 din baad karein.</p><button class="btn green" data-act="dobackup">Abhi backup bhejein</button></section>
      <section class="card"><h2>Backup wapas layein</h2><p class="note">Is mobile ka maujooda hisaab hat kar backup wala aa jaye ga.</p><button class="btn line" data-act="restore">Backup file chunein</button></section></main>`,
  };
  const sellSum = (d) => { const l = Object.entries(d.n).filter(([, n]) => n > 0).map(([id, n]) => ({ p: db.products.find((x) => x.id === id), n })).filter((x) => x.p).map((x) => ({ ...x, r: num(d.r[x.p.id] == null ? x.p.item.rate : d.r[x.p.id]) })), t = sum(l, (x) => x.n * x.r) - num(d.disc); return { l, t, got: d.got == null || d.got === '' ? t : num(d.got) }; };
  const sellTot = (t) => `<div style="display:flex;justify-content:space-between;align-items:center"><span>Total (${sum(t.l, (x) => x.n)} cheezein)</span><span style="font:700 36px/1 'Barlow Condensed',sans-serif;color:var(--y)">Rs ${money(t.t)}</span></div>${Math.round(t.t - t.got) ? `<div style="display:flex;justify-content:space-between"><span>${t.got > t.t ? 'Zyada mili' : 'Udhaar'}</span><b>${money(Math.abs(t.t - t.got))}</b></div>` : ''}`;
  const shopping = () => { const m = {}; real().filter((o) => !o.cancel && o.st === 0).forEach((o) => Object.entries(needs(o)).forEach(([n, q]) => { const k = n.toLowerCase(); m[k] = m[k] || { n, q: 0 }; m[k].q += q; })); return Object.entries(m).map(([k, x]) => { const s = db.mats.find((y) => y.name.toLowerCase() === k); return { n: x.n, u: s ? s.unit : '', q: r3(x.q - (s ? Math.max(0, s.qty) : 0)) }; }).filter((x) => x.q > 0); };
  const monthBar = (m) => { const [y, n] = m.split('-').map(Number); return `<div style="display:flex;align-items:center;justify-content:space-between"><button class="ib tint" data-act="month" data-v="-1" aria-label="Pichla mahina">${ic('back')}</button><b style="font-size:18px">${MON[n - 1]} ${y}</b><button class="ib tint nxt" data-act="month" data-v="1" aria-label="Agla mahina">${ic('back')}</button></div>`; };
  const media = (o, ed) => `${o.photos.length ? `<div class="three">${o.photos.map((id) => `<div style="position:relative"><button style="border:0;padding:0;width:100%;background:none" data-act="zoom" data-v="${id}" aria-label="Tasveer kholein"><img data-img="${id}" alt="Order ki tasveer" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px;background:var(--l)"></button>${ed ? `<button class="ib red" style="position:absolute;right:4px;top:4px" data-act="rmphoto" data-v="${id}" aria-label="Tasveer hatayein">${ic('x', 18)}</button>` : ''}</div>`).join('')}</div>` : ''}${o.voice ? `<div style="display:flex;align-items:center;gap:6px"><audio controls data-aud="${o.voice}" style="flex:1;min-width:0"></audio>${ed ? `<button class="ib neg" data-act="rmvoice" aria-label="Awaaz hatayein">${ic('x')}</button>` : ''}</div>` : ''}`;

  const render = () => {
    if (draft && (view.n === 'form' || view.n === 'pform')) regold(draft);
    const r = V[view.n]();
    $app.innerHTML = typeof r === 'string' ? r : r.html + r.res + r.end;
    if (view.n === 'form' || view.n === 'pform') totals();
    urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; pics();
  };
  const pics = () => {
    $app.querySelectorAll('[data-img],[data-aud]').forEach(async (e) => { const b = await kv.get('m:' + (e.dataset.img || e.dataset.aud)); if (b) { const u = URL.createObjectURL(b); urls.push(u); e.src = u; } });
  };
  const keep = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };
  const totals = () => {
    if (isGold()) { regold(draft); draft.items.forEach((i, n) => { const e = document.getElementById('gp' + n); if (e && i.g) e.innerHTML = goldBox(i.g); }); }
    if (draft.prod) {
      const c = lines$(draft.costs), rt = num(draft.items[0].rate), m = rt - c;
      document.getElementById('tot').innerHTML = `<div style="display:flex;justify-content:space-between"><span>Laagat</span><b>${money(c)}</b></div><div style="display:flex;justify-content:space-between"><span>Rate</span><b>${money(rt)}</b></div><div style="display:flex;justify-content:space-between;align-items:center"><span>Munafa${c && rt ? ' (' + Math.round(m / c * 100) + '%)' : ''}</span><span style="font:700 36px/1 'Barlow Condensed',sans-serif;color:${m < 0 ? '#FFB4AB' : 'var(--y)'}">Rs ${money(m)}</span></div>`;
      return;
    }
    const au = document.getElementById('auto'); if (au) au.querySelectorAll('.row').forEach((e) => { const x = draft.items[+e.querySelector('button').dataset.v]; e.querySelector('.sub[style]').textContent = num(x.qty) + ' x ' + money(lines$(x.costs)); e.querySelector('.amt').textContent = money(lines$(x.costs) * num(x.qty)); });
    const d = draft, i = itemsAmt(d), t = i + num(d.kiraya), c = cost(d), pd = d.id && !d.quote ? paid(d) : num(d.adv);
    document.getElementById('tot').innerHTML = `<div style="display:flex;justify-content:space-between"><span>Total</span><b>${money(t)}</b></div><div style="display:flex;justify-content:space-between"><span>Mila</span><b>${money(pd)}</b></div><div style="display:flex;justify-content:space-between;align-items:center"><span>Baqaya</span><span id="baq" style="font:700 36px/1 'Barlow Condensed',sans-serif;color:var(--y)">Rs ${money(t - pd)}</span></div>${c && !hide() ? `<div style="display:flex;justify-content:space-between;font-size:15px"><span>Laagat ${money(c)} · munafa (sirf aap ko)</span><b id="mun">${money(i - c)}</b></div>` : ''}`;
  };

  // ---------- order form ----------
  const newItem = (x = {}) => ({ id: uid(), name: '', l: '', w: '', h: '', u: 'ft', qty: '1', rate: '', f: {}, acc: [], costs: [], ...(isGold() ? { g: { k: '22', t: '', m: '', r: '', gr: '', pol: String(num(db.gold && db.gold.pol) || ''), mk: '', nag: '', nw: '', pc: '1', rate: String(Sona.rate(db.gold, '22') || '') } } : {}), ...JSON.parse(JSON.stringify(x)) });
  const fromProd = (p) => ({ ...newItem(p.item), costs: JSON.parse(JSON.stringify(p.costs)), pid: p.id, qty: '1' }); // laagat ki copy, taake purane order na badlein
  const openProd = (p) => { more = {}; draft = p ? { prod: true, id: p.id, name: p.name, items: [newItem(p.item)], costs: JSON.parse(JSON.stringify(p.costs)), photos: [...p.photos], voice: '' } : { prod: true, name: '', items: [newItem()], costs: [], photos: [], voice: '' }; go('pform'); };
  const canWrite = () => { if (L.st !== 'end') return true; UI.toast('Muddat khatam. Naya order license ke baad banega', true); go('license'); return false; };
  const startNew = (p) => { if (!canWrite()) return; more = {}; draft = { name: '', mobile: '', items: [p ? fromProd(p) : newItem()], extras: [], costs: [], pays: [], kiraya: '', discount: '', adv: '', date: iso(Date.now() + 7 * DAY), worker: '', urgent: false, note: '', photos: [], voice: '' }; go('form'); };
  const setPath = (p, v) => { let o = draft; const a = p.split('.'), k = a[0] === 'items' ? (a[2] === 'f' ? ['items', a[1], 'f', a.slice(3).join('.')] : a) : a; k.slice(0, -1).forEach((x) => { o = o[x]; }); o[k[k.length - 1]] = v; draft.touched = true; };
  const saveOrder = async (quote) => {
    const d = draft; regold(d);
    if (!d.name.trim()) return UI.toast('Customer ka naam likhein', true);
    if (d.items.some((i) => !i.name.trim())) return UI.toast('Cheez ka naam likhein', true);
    if (d.items.some((i) => num(i.qty) <= 0)) return UI.toast('Tadaad likhein', true);
    if (d.items.some((i) => i.g && !Sona.ratti(i.g))) return UI.toast('Zewar ka wazan likhein', true);
    if (d.items.some((i) => i.g && !num(i.g.rate))) return UI.toast('Sone ka rate likhein', true);
    if (itemsAmt(d) < 0) return UI.toast('Riayat total se zyada hai', true);
    const fresh = !d.id, wasQuote = d.quote;
    if (fresh && !canWrite()) return;
    const p = findPerson('c', d.name, d.mobile), { name, mobile, adv, touched, fixed, ...o } = d; if (fixed) p.fixed = 1;
    o.items.forEach((x) => { delete x.nonaap; if (!x.naap) return; delete x.naap.auto; delete x.naap.keep; if (!x.naap.ed) return; delete x.naap.ed; p.naap = p.naap || []; const c = JSON.parse(JSON.stringify(x.naap)), j = p.naap.findIndex((y) => y.id === c.id); if (j < 0) p.naap.push(c); else p.naap[j] = c; });
    o.person = p.id; o.quote = quote;
    if (fresh) { o.id = uid(); o.no = ++db.seq; o.st = 0; o.made = today(); }
    if (fresh || wasQuote) { if (!quote && num(adv)) o.pays = [{ id: uid(), amount: num(adv), date: today(), note: 'Advance' }]; if (quote) o.adv = adv; if (!quote) o.made = today(); }
    const i = db.orders.findIndex((x) => x.id === o.id);
    if (!fresh && (o.ready || []).length && o.st > 1 && !o.cancel) {
      moveReady(o, 1); const rd = canReady(o); if (!rd) { moveReady(o, -1); return UI.toast('Itne tayyar maal nahi rakhe', true); } o.ready = rd; moveReady(o, -1);
    }
    if (!fresh && !wasQuote) jot(`Order ${o.no} badla: total Rs ${money(total(o))}`);
    if (o.used && o.st > 0 && !(o.ready || []).length && !o.cancel) takeMat(o);
    if (i < 0) db.orders.push(o); else db.orders[i] = o;
    const old = fresh ? [] : draft.oldMedia || []; delete o.oldMedia;
    await save();
    for (const m of old) if (!o.photos.includes(m) && o.voice !== m) await kv.del('m:' + m);
    draft = null; // form ki jagah order dikhayein
    if (hist.length && hist[hist.length - 1][0].n === 'order') hist.pop();
    view = { n: 'order', a: { id: o.id } }; render(); window.scrollTo(0, 0);
    UI.toast(quote ? 'Quotation ban gayi' : fresh || wasQuote ? 'Order book ho gaya' : 'Save ho gaya');
  };
  const editOrder = (o, asOrder) => {
    more = {}; const p = person(o.person);
    draft = { ...JSON.parse(JSON.stringify(o)), name: p.name, mobile: p.mobile || '', adv: o.adv || '', oldMedia: [...o.photos, o.voice].filter(Boolean) };
    go('form'); if (asOrder) UI.toast('Advance likh kar "Order book karein" dabayein');
  };
  let rec = null;
  const voice = async () => {
    if (rec) return rec.stop();
    let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return UI.toast('Mic ki ijazat dein', true); }
    const parts = [], d = draft; rec = new MediaRecorder(s);
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.onstop = async () => { s.getTracks().forEach((t) => t.stop()); const b = new Blob(parts, { type: rec.mimeType }); rec = null; const id = uid(); await kv.set('m:' + id, b); d.voice = id; d.touched = true; if (draft === d && view.n === 'form') keep(); };
    rec.start(); document.getElementById('vlabel').textContent = 'Rokein'; setTimeout(() => rec && rec.state === 'recording' && rec.stop(), 60000);
  };

  // ---------- receipt aur yaad dehani ----------
  const receipt = async (o) => {
    const p = person(o.person), lines = o.items.map((i) => (i.g ? { t: `${i.name} ${Sona.kn(i.g.k)}`, s: ['Rate fi tola: ' + money(num(i.g.rate)), ...goldRows(i.g).map(([t, a]) => t + ': ' + money(a)), num(i.qty) > 1 ? num(i.qty) + ' x ' + money(num(i.rate)) : '', num(i.g.pc) > 1 ? num(i.g.pc) + ' adad' : '', i.acc.join(', ')].filter(Boolean).join('\n'), a: num(i.qty) * num(i.rate) } : { t: i.name + (sizeTxt(i) ? ' ' + sizeTxt(i) : ''), s: `${num(i.qty)} x ${money(num(i.rate))}` + (i.f.Rang || i.acc.length || i.naap ? ' · ' + [i.naap && 'Naap: ' + i.naap.n, i.f.Rang, ...i.acc].filter(Boolean).join(', ') : ''), a: num(i.qty) * num(i.rate) }));
    o.extras.forEach((e) => lines.push({ t: e.name, a: e.amount }));
    if (num(o.kiraya)) lines.push({ t: 'Delivery kiraya', a: num(o.kiraya) });
    if (num(o.discount)) lines.push({ t: 'Riayat', a: -num(o.discount) });
    const og = o.pays.filter((x) => x.gold);
    const blob = await drawReceipt({ parts: og.length && !o.quote ? [...og.map((x) => [x.note + ' ' + Sona.wt(Sona.ratti(x.gold)), x.amount]), ...(paid(o) - sum(og, (x) => x.amount) ? [['Raqam mili', paid(o) - sum(og, (x) => x.amount)]] : [])] : [], shop: db.shop, pay: !o.quote && !o.cancel && due(o) > 0 && db.shop.pay, cage: db.shop.cat === 'pinjra', noLabel: o.quote ? 'Quotation' : 'Order No', no: o.no, date: o.st === 3 ? o.delivered : o.made, name: p.name, lines, total: total(o), paid: o.quote ? num(o.adv) : paid(o), paidLabel: o.quote ? 'Advance' : o.pays.length > 1 ? 'Kul mila' : 'Advance mila', baqaya: o.quote ? total(o) - num(o.adv) : due(o), foot: o.cancel ? ['Order', 'Cancel'] : o.st === 3 ? ['Deliver ho gaya', dmy(o.delivered)] : o.date ? ['Delivery ki tareekh', dmy(o.date)] : null });
    const u = URL.createObjectURL(blob);
    if (await Z.UI.sheetHtml(`<h2>Receipt tayyar hai</h2><img src="${u}" alt="Receipt" style="width:100%;border-radius:12px"><button class="btn yellow" data-y>WhatsApp par bhejein</button><button class="btn plain" data-x>Band karein</button>`)) await Z.shareFile('receipt-' + o.no + '.png', blob, 'Receipt ' + o.no, p.mobile || '');
    URL.revokeObjectURL(u);
  };
  UI.sheetHtml = (h, read) => new Promise((ok) => {
    const w = document.createElement('div'); w.className = 'sheetwrap'; w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${h}</div>`;
    const open = UI.sheetOpen, close = UI.closeSheet, end = (v) => { UI.sheetOpen = open; UI.closeSheet = close; w.remove(); ok(v); };
    UI.sheetOpen = () => true; UI.closeSheet = () => end(false);
    w.onclick = (e) => { if (e.target === w || e.target.closest('[data-x]')) end(false); else if (e.target.closest('[data-forgot]')) { w.dataset.forgot = '1'; end(read(w)); } else if (e.target.closest('[data-y]')) end(read ? read(w) : true); };
    document.body.append(w); (w.querySelector('input') || w.querySelector('button')).focus();
  });
  const remind = async (p, amt, no) => {
    if (!p.mobile) return UI.toast('Is customer ka mobile number likhein', true);
    const t = `Assalam o Alaikum ${p.name},\n${db.shop.name} ki taraf se yaad dehani.\n${no ? 'Order No: ' + no + '\n' : ''}Baqaya: Rs ${money(amt)}\n${db.shop.pay ? db.shop.pay.via + ': ' + db.shop.pay.no + (db.shop.pay.name ? ' (' + db.shop.pay.name + ')' : '') + '\n' : ''}Shukriya\n${db.shop.mobile}`;
    const how = await UI.pick('Kaise bhejein?', [['wa', 'WhatsApp'], ['sms', 'SMS']]);
    if (how === 'wa') Z.waText(p.mobile, t); else if (how) location.href = 'sms:+' + Z.intl(p.mobile) + '?body=' + encodeURIComponent(t);
  };

  // ---------- backup ----------
  const doBackup = async () => {
    const m = {}; for (const o of [...db.orders, ...db.products]) for (const id of [...o.photos, o.voice].filter(Boolean)) { const b = await kv.get('m:' + id); if (b) m[id] = await Z.toB64(b); }
    const blob = new Blob([JSON.stringify({ zahi: 'order', v: 1, at: Date.now(), db, media: m })], { type: 'application/json' });
    if (await Z.shareFile('zahi-order-' + today() + '.json', blob, 'Zahi Order backup')) { db.shared = Date.now(); await save(); keep(); UI.toast('Backup file bhej di'); }
  };
  const putDb = async (b) => {
    const { trial, released, lic, testKey, drive, lang } = db;
    for (const [id, u] of Object.entries(b.media || {})) await kv.set('m:' + id, await (await fetch(u)).blob());
    db = Object.assign(blank(), b.db); migrate();
    db.trial = trial ? Math.min(trial, db.trial || trial) : db.trial; db.released = [...new Set([...released, ...db.released])]; db.seen = Date.now();
    if (lic) db.lic = lic; if (testKey) db.testKey = testKey; db.drive = drive; db.lang = lang;
    await save(); await checkLic();
  };
  const restore = async () => {
    const t = await Z.readFile('.json,application/json,text/plain,application/octet-stream', true); if (!t) return;
    let b; try { b = JSON.parse(t); } catch (e) { /* neeche */ }
    if (!b || b.zahi !== 'order' || !b.db || !b.db.shop) return UI.toast('Yeh Zahi Order ki backup file nahi', true);
    if (!(await UI.confirm(U(b.db.shop.name), `${b.db.orders.length} order, ${dmy(iso(b.at))} ka backup. Wapas layein?`, 'Wapas layein'))) return;
    await putDb(b);
    root('home'); UI.toast('Hisaab wapas aa gaya');
  };

  // ---------- Google Drive ----------
  const lastBk = () => Math.max(db.shared || 0, (db.drive && db.drive.at) || 0);
  const MAIN = 'zahi-order.json', DEMO = 'demo.json';
  let syncing = false;
  const sync = async (loud) => {
    const d = db.drive; if (!d || syncing || !db.shop || (!loud && (!d.dirty || d.stop || !navigator.onLine))) return;
    syncing = true;
    try {
      const f = await Drive.list(d.email), old = f.find((x) => x.name === MAIN);
      if (old && !d.mine) { const o = await (await Drive.get(old.id, d.email)).json(); if (o.dev !== dev) { d.stop = 'dev'; await kv.set('db', db); if (view.n === 'backup') keep(); if (loud) UI.toast('Yeh Gmail doosre mobile par chal raha hai', true); return; } }
      const have = new Set(f.map((x) => x.name));
      for (const o of [...db.orders, ...db.products]) for (const id of [...o.photos, o.voice].filter(Boolean)) if (!have.has('m-' + id)) { const b = await kv.get('m:' + id); if (b) await Drive.put('m-' + id, b, null, d.email); }
      d.dirty = 0; const at = Date.now();
      await Drive.put(MAIN, new Blob([JSON.stringify({ zahi: 'order', v: 1, at, dev, db })], { type: 'application/json' }), old && old.id, d.email);
      d.at = at; d.mine = 0; d.stop = ''; await kv.set('db', db); if (loud) UI.toast('Backup ho gaya'); if (view.n === 'backup') keep();
    } catch (e) {
      d.dirty = 1; if (e.code === 'login' || e.code === 403) d.stop = 'login'; await kv.set('db', db);
      if (loud) UI.toast(navigator.onLine ? 'Backup nahi hua. Dobara login karein' : 'Internet nahi hai', true); if (view.n === 'backup') keep();
    } finally { syncing = false; }
  };
  const glogin = async () => {
    let em; try { em = await Drive.login(); } catch (e) {
      if (e.code === 'cancel' && (CFG.GOOGLE || db.shop)) return UI.toast('Login mukammal nahi hua', true);
      if (!navigator.onLine) return UI.toast('Login ke liye internet chahiye', true);
      console.warn('google', e.code, e.message);
      // Google login na chale (setup baqi, ya mobile mein Play Services nahi) to grahak ruke nahi
      if (!db.shop) { view.a.typed = 1; render(); return UI.toast('Google login nahi hua. Gmail likh dein', true); }
      return UI.toast('Google login nahi hua (' + (e.code || '') + ')', true);
    }
    if (db.shop && L.st === 'paid' && db.shop.gmail !== em) { Drive.logout(); return UI.toast('License ' + db.shop.gmail + ' ka hai. Usi se login karein', true); }
    let f; try { f = await Drive.list(em); } catch (e) { return UI.toast('Google Drive nahi khuli. Ijazat ka nishaan laga kar dobara login karein', true); }
    // demo ki tareekh Drive mein, taake dobara install se naya demo na mile
    const t = f.find((x) => x.name === DEMO); let start = 0;
    if (t) start = (await (await Drive.get(t.id, em)).json()).start || 0;
    if (start) db.trial = db.trial ? Math.min(db.trial, start) : start; else { if (!db.trial) db.trial = Date.now(); await Drive.put(DEMO, new Blob([JSON.stringify({ start: db.trial })], { type: 'application/json' }), null, em); }
    const m = f.find((x) => x.name === MAIN), drive = { email: em, at: 0, dirty: 1, mine: 1, stop: '' };
    if (m) {
      const b = await (await Drive.get(m.id, em)).json();
      if (b.db && b.db.shop && (!db.shop || b.db.bid !== db.bid || b.at > (db.drive ? db.drive.at : 0) + 1000)) {
        const v = await UI.pick('Is Gmail ka purana hisaab mila', [['get', `Wapas layein: ${U(b.db.shop.name)}, ${b.db.orders.length} order, ${dmy(iso(b.at))}`], ['no', db.shop ? 'Nahi, is mobile wala hisaab rakhein' : 'Nahi, naya shuru karein']]); if (!v) return;
        if (v === 'get') {
          UI.toast('Hisaab aa raha hai'); db.drive = drive; await putDb(b); db.shop.gmail = em; await save(); await checkLic(); root('home'); UI.toast('Hisaab wapas aa gaya');
          for (const x of f.filter((y) => y.name.startsWith('m-'))) { const k = 'm:' + x.name.slice(2); if (!(await kv.get(k))) await kv.set(k, await (await Drive.get(x.id, em)).blob()); }
          keep(); return sync();
        }
        await Drive.rename(m.id, 'purana-' + today() + '-' + uid() + '.json', em); // purana mitaya nahi jata
      }
    }
    db.drive = drive;
    if (!db.shop) { view.a.gmail = em; await kv.set('db', db); return go('reg2', { gmail: em }); }
    db.shop.gmail = em; await save(); await checkLic(); keep(); await sync(true);
  };
  window.addEventListener('online', () => sync());

  // ---------- PDF aur Excel ----------
  const inPeriod = () => { const a = view.a, m = a.m || today().slice(0, 7); return a.day ? [(d) => d === today(), dmy(today())] : [(d) => (d || '').startsWith(m), MON[+m.slice(5) - 1] + ' ' + m.slice(0, 4)]; };
  const best = (test) => {
    const os = real().filter((o) => o.st === 3 && !o.cancel && test(o.delivered)), it = {}, cu = {};
    os.forEach((o) => { const p = person(o.person), k = (cu[p.id] = cu[p.id] || { n: p.name, q: 0, a: 0 }); k.q++; k.a += itemsAmt(o); o.items.forEach((i) => { const pr = i.pid && db.products.find((x) => x.id === i.pid), n = pr ? pr.name : i.name, z = (it[n.toLowerCase()] = it[n.toLowerCase()] || { n, q: 0, a: 0 }); z.q += num(i.qty); z.a += num(i.qty) * num(i.rate); }); });
    const top5 = (o, f) => Object.values(o).sort((a, b) => f(b) - f(a) || b.a - a.a).slice(0, 5);
    return { items: top5(it, (x) => x.q), people: top5(Object.fromEntries(Object.entries(cu).filter(([, x]) => x.n !== 'Counter')), (x) => x.a) };
  };
  const pdf = async () => {
    const [t, name] = inPeriod(), x = report(t), b = book(), bs = best(t), os = real().filter((o) => o.st === 3 && !o.cancel && t(o.delivered));
    return makePdf({ shop: db.shop.name, title: 'Hisaab: ' + name, big: [['Sale (' + x.n + ' order)', 'Rs ' + money(x.sale)], ['Laagat', 'Rs ' + money(x.lag)], ['Kharcha', 'Rs ' + money(x.kh)], ['Damage aur nuqsan', 'Rs ' + money(x.nq)], ['Net profit', 'Rs ' + money(x.net), 1]], tables: [
      { t: 'Orders', w: [1, 1.5, 2.4, 2.6, 1.4, 1.4, 1.4], rows: [['No', 'Tareekh', 'Customer', 'Cheez', 'Raqam', 'Laagat', 'Munafa'], ...os.map((o) => [String(o.no), dmy(o.delivered), person(o.person).name, qty(o) + ' ' + o.items[0].name + (o.items.length > 1 ? ' +' + (o.items.length - 1) : ''), itemsAmt(o), cost(o), itemsAmt(o) - cost(o)])] },
      { t: 'Kharcha aur nuqsan', w: [1.5, 4, 1.5, 1.5], rows: [['Tareekh', 'Kis cheez ka', 'Qism', 'Raqam'], ...db.exp.filter((e) => t(e.date)).map((e) => [dmy(e.date), e.name, e.kind === 'k' ? 'Kharcha' : 'Nuqsan', e.amount])] },
      { t: 'Sab se zyada bikne wali cheezein', w: [4, 1.5, 1.5], rows: [['Cheez', 'Tadaad', 'Sale'], ...bs.items.map((i) => [i.n, i.q, i.a])] },
      { t: 'Lena hai (aaj tak)', w: [4, 2, 1.5], rows: [['Naam', 'Mobile', 'Raqam'], ...b.lena.map(([p, a]) => [p.name, p.mobile || '', a])] }, { t: 'Dena hai (aaj tak)', w: [4, 2, 1.5], rows: [['Naam', 'Mobile', 'Raqam'], ...b.dena.map(([p, a]) => [p.name, p.mobile || '', a])] }] });
  };
  const xlsx = () => makeXlsx([
    { name: 'Orders', rows: [['No', 'Book', 'Delivery', 'Deliver hua', 'Halat', 'Customer', 'Mobile', 'Cheezein', 'Total', 'Mila', 'Baqaya', 'Laagat', 'Munafa', 'Karigar'], ...real().map((o) => [o.no, dmy(o.made), dmy(o.date), dmy(o.delivered), o.cancel ? 'Cancel' : ST[o.st], person(o.person).name, person(o.person).mobile || '', o.items.map((i) => i.qty + ' ' + i.name + ' ' + sizeTxt(i)).join(', '), total(o), paid(o), due(o), cost(o), o.cancel ? 0 : itemsAmt(o) - cost(o), o.worker || ''])] },
    { name: 'Wasooli', rows: [['Tareekh', 'Order', 'Customer', 'Raqam', 'Note'], ...real().flatMap((o) => o.pays.map((p) => [dmy(p.date), o.no, person(o.person).name, p.amount, p.note || '']))] },
    { name: 'Khata', rows: [['Naam', 'Qism', 'Mobile', 'Lena', 'Dena'], ...db.people.map((p) => { const v = Math.round(balance(p)), l = (p.kind === 'c') === v > 0; return [p.name, KIND[p.kind], p.mobile || '', v && l ? Math.abs(v) : 0, v && !l ? Math.abs(v) : 0]; })] },
    { name: 'Len den', rows: [['Tareekh', 'Naam', 'Qism', 'Raqam', 'Note'], ...db.ledger.filter((l) => person(l.person)).map((l) => [dmy(l.date), person(l.person).name, KIND[person(l.person).kind], l.amount, l.note || ''])] },
    { name: 'Kharcha', rows: [['Tareekh', 'Qism', 'Naam', 'Raqam'], ...db.exp.map((e) => [dmy(e.date), e.kind === 'k' ? 'Kharcha' : 'Nuqsan', e.name, e.amount])] },
    { name: 'Products', rows: [['Naam', 'Size', 'Laagat', 'Rate', 'Munafa', 'Tayyar'], ...db.products.map((p) => [p.name, sizeTxt(p.item), lines$(p.costs), num(p.item.rate), num(p.item.rate) - lines$(p.costs), num(p.ready)])] },
    { name: 'Maal', rows: [['Naam', 'Stock', 'Naap', 'Rate'], ...db.mats.map((m) => [m.name, m.qty, m.unit, m.rate])] }]);

  // ---------- buttons ----------
  const cur = () => db.orders.find((o) => o.id === view.a.id);
  const upd = async (msg) => { await save(); keep(); if (msg) UI.toast(msg); };
  const remember = (k, o) => { const a = db.saved[k], i = a.findIndex((x) => (x.name || x) === (o.name || o)); if (i < 0) a.push(o); else a[i] = o; };
  const matForm = (m = {}) => UI.form(m.id ? 'Maal badlein' : 'Naya maal', [{ k: 'name', l: 'Naam', v: m.name, req: 1 }, { k: 'unit', l: 'Naap (ft, kg, adad)', v: m.unit || 'ft' }, { k: 'qty', l: 'Kitna hai', v: m.qty, t: 'num' }, { k: 'rate', l: 'Rate', v: m.rate, t: 'num' }, { k: 'low', l: 'Kitna reh jaye to warning', v: m.low, t: 'num' }], 'Save karein', '', m.id && 'Delete karein');
  const pickProd = (l) => UI.pick('Product chunein', l.map((p) => [p.id, p.name + ' · Rs ' + money(num(p.item.rate))]));
  // maal ka rate badle to products ki laagat bhi badle
  const syncRate = async (name, rate) => {
    const hit = db.products.filter((p) => p.costs.some((c) => c.name === name && num(c.rate) !== rate)); if (!hit.length || !rate) return;
    if (await UI.confirm(name + ' ka rate badal gaya', hit.length + ' product ki laagat bhi naye rate se kar dein? Purane order nahi badlenge.', 'Haan, badal dein')) { hit.forEach((p) => p.costs.forEach((c) => { if (c.name === name) c.rate = rate; })); await save(); UI.toast(hit.length + ' product ki laagat badal gayi'); }
  };
  const setLang = () => window.Lang && Lang.set(db.lang === 'ur');
  const sure = (nm) => UI.confirm('Delete karein?', nm + '. 30 din tak Settings se wapas la sakte hain.', 'Delete', true);
  const drop = async (k, x, nm) => { if (!(await sure(nm))) return; db[k] = db[k].filter((y) => y !== x); bin(k, nm, x); await upd('Delete ho gaya'); };
  const wtF = (g) => [['t', 'Tola'], ['m', 'Masha'], ['r', 'Ratti'], ['gr', 'Ya gram mein']].map(([k, l]) => ({ k, l, v: (g && k !== 'gr' && num(g[k])) || '', t: 'num' }));
  const wtV = (r) => { const s = r.gr ? Sona.split(Sona.fromGram(r.gr)) : r; return { t: String(num(s.t) || ''), m: String(num(s.m) || ''), r: String(num(s.r) || '') }; };
  const goldW = async (t, g, sub) => { const r = await UI.form(t, wtF(g), 'Aage chalein', sub, '', true); if (!r) return null; const v = wtV(r); if (!Sona.ratti(v)) { UI.toast('Wazan likhein', true); return null; } return { ...v, gr: '' }; };
  const A = {
    back,
    reg1: () => { const g = document.getElementById('gmail').value.trim().toLowerCase(); if (!/^[^\s@]+@gmail\.com$/.test(g)) return UI.toast('Sahi Gmail likhein', true); view.a.gmail = g; go('reg2', { gmail: g }); },
    cat: (v) => go('reg3', { ...view.a, cat: v }),
    reg3: async () => {
      const g = (i) => { const e = document.getElementById('r-' + i); return e ? e.value.trim() : ''; }, a = view.a;
      if (a.cat === 'other' && !g('catName')) return UI.toast('Apne kaam ka naam likhein', true);
      if (!g('name')) return UI.toast('Karobar ka naam likhein', true);
      if (Z.digits(g('mobile')).length < 10) return UI.toast('Sahi mobile number likhein', true);
      db.shop = { gmail: a.gmail, cat: a.cat, catName: g('catName'), name: g('name'), owner: g('owner'), mobile: g('mobile'), address: g('address'), logo: '' };
      if (!db.trial) db.trial = Date.now(); db.bid = uid();
      await save(); await checkLic(); root('home'); sync();
    },
    new: () => startNew(), newprod: () => openProd(), editprod: (v) => openProd(db.products.find((p) => p.id === v)), orderprod: (v) => startNew(db.products.find((p) => p.id === v)),
    dena: () => { root('khata'); view.a.dena = 1; render(); }, stage: (v) => { root('orders'); view.a.tab = v; render(); }, exp: (v) => go('exp', { k: v }),
    tab: (v) => { view.a.tab = v; view.a.max = 0; keep(); }, morerows: () => { view.a.max = (view.a.max || 60) + 60; keep(); },
    ktab: (v) => { view.a.dena = v; keep(); }, etab: (v) => { view.a.k = v; keep(); }, rtab: (v) => { view.a.day = v; keep(); },
    month: (v) => { const [y, m] = (view.a.m || today().slice(0, 7)).split('-').map(Number); view.a.m = iso(new Date(y, m - 1 + +v, 1)).slice(0, 7); keep(); },
karat: (v, e) => { const g = draft.items[+e.dataset.n].g; g.k = v; g.rate = String(Sona.rate(db.gold, v) || ''); draft.touched = true; keep(); },
    setrate: async () => {
      const g = db.gold || {}, r = await UI.form('Aaj ka rate (fi tola)', [{ k: 'r24', l: 'Sona 24K, 1 tola', v: g.r24 || '', t: 'num', req: 1 }, { k: 'ag', l: 'Chandi 1 tola (agar kaam karte hain)', v: g.ag || '', t: 'num' }, { k: 'pol', l: 'Polish: ratti fi tola', v: g.pol || '', t: 'num' }, { k: 'kaat', l: 'Purane sone ki kaat: ratti fi tola', v: g.kaat || '', t: 'num' }], 'Save karein', '22K, 21K aur 18K ka rate khud ban jaye ga. Purane order nahi badlenge.'); if (!r) return false;
      if (g.r24 && g.r24 !== r.r24) jot(`Sone ka rate Rs ${money(g.r24)} se Rs ${money(r.r24)}`); db.gold = { ...r, at: today() };
      db.products.forEach((p) => { if (!p.item.g) return; p.item.g.rate = String(Sona.rate(db.gold, p.item.g.k)); const d = { prod: 1, items: [p.item], costs: p.costs }; regold(d); p.costs = d.costs; }); await upd('Rate save ho gaya'); return true;
    },
    oldgold: async (v) => {
      const o = cur(), x = v && o.pays.find((p) => p.id === v), g0 = x ? x.gold : null, k = g0 ? g0.k : await UI.pick('Purana sona kitne karat ka hai?', Sona.K); if (!k) return;
      const r = await UI.form('Purana sona: ' + Sona.kn(k), [...wtF(g0), { k: 'kaat', l: 'Kaat (ratti fi tola)', v: g0 ? g0.kaat : (db.gold || {}).kaat || '', t: 'num' }, { k: 'rate', l: 'Rate fi tola', v: g0 ? g0.rate : Sona.rate(db.gold, k) || '', t: 'num', req: 1 }, { k: 'date', l: 'Tareekh', v: x ? x.date : today(), t: 'date' }], 'Bill se kam karein', 'Kaat nikal kar jo sona bache ga us ki qeemat bill se kam ho gi.', x && 'Delete karein', true); if (!r) return;
      const nm = `Order ${o.no} ka purana sona${x ? ' Rs ' + money(x.amount) : ''}`; if (r.del) { if (!(await sure(nm))) return; o.pays = o.pays.filter((p) => p !== x); bin('pay', nm, { o: o.id, x }); return upd('Delete ho gaya'); }
      const g = { k, ...wtV(r), kaat: r.kaat, rate: r.rate }, c = Sona.old(g); if (!c.w) return UI.toast('Wazan likhein', true);
      const n = { amount: c.total, date: r.date || today(), note: 'Purana sona ' + Sona.kn(k), gold: g }; if (x) { jot(`${nm} se Rs ${money(c.total)}`); Object.assign(x, n); } else o.pays.push({ id: uid(), ...n });
      await upd(`Saaf sona ${Sona.wt(c.net)} = Rs ${money(c.total)}`);
    },
    gold2w: () => { const p = alive('w').find((x) => x.name.toLowerCase() === cur().worker.trim().toLowerCase()) || findPerson('w', cur().worker); go('person', { id: p.id, no: cur().no }); },
    goldgl: async (v) => {
      const k = await UI.pick('Kitne karat ka?', Sona.K); if (!k) return; const r = await UI.form((+v > 0 ? 'Sona diya: ' : 'Sona mila: ') + Sona.kn(k), [...wtF(), { k: 'date', l: 'Tareekh', v: today(), t: 'date' }, { k: 'note', l: 'Note', v: view.a.no ? 'Order ' + view.a.no : '' }], 'Save karein', '', '', true); if (!r) return;
      const w = Sona.ratti(wtV(r)); if (!w) return UI.toast('Wazan likhein', true); db.gl.push({ id: uid(), person: view.a.id, k, w: w * +v, date: r.date || today(), note: r.note }); await upd('Likh diya');
    },
    edgl: async (v) => {
      const x = db.gl.find((y) => y.id === v), nm = `${person(x.person).name} · sona ${Sona.wt(Math.abs(x.w))} ${Sona.kn(x.k)}`, r = await UI.form('Sone ka len den badlein', [...wtF(Sona.split(Math.abs(x.w))), { k: 'date', l: 'Tareekh', v: x.date, t: 'date' }, { k: 'note', l: 'Note', v: x.note }], 'Save karein', '', 'Delete karein', true); if (!r) return;
      if (r.del) return drop('gl', x, nm); const w = Sona.ratti(wtV(r)); if (!w) return UI.toast('Wazan likhein', true); jot(`${nm} se ${Sona.wt(w)}`); Object.assign(x, { w: w * Math.sign(x.w), date: r.date || x.date, note: r.note }); await upd('Badal diya');
    },
    naap: async (v) => {
      const i = draft.items[+v], p = known(draft), m = new Map(); ((p && p.naap) || []).forEach((x) => m.set(x.id, x)); draft.items.forEach((x) => { if (x.naap && (x.naap.ed || !m.has(x.naap.id))) m.set(x.naap.id, x.naap); });
      let c = 'new'; if (m.size) { c = await UI.pick('Naap chunein', [...[...m.values()].map((x) => [x.id, U(naapTxt(x))]), ['new', '+ Naya naap'], ...(i.naap ? [['edit', 'Yeh naap badlein'], ['off', 'Naap hatayein']] : [])]); if (!c) return; }
      delete i.nonaap; if (c === 'off') { i.naap = null; i.nonaap = 1; } else if (c === 'new' || c === 'edit') { const r = await naapForm(c === 'edit' ? i.naap : null); if (!r) return; i.naap = { ...r, ed: 1 }; draft.items.forEach((x) => { if (x.naap && x.naap.id === r.id) x.naap = { ...r, ed: 1 }; }); } else i.naap = JSON.parse(JSON.stringify(m.get(c)));
      draft.touched = true; keep();
    },
    addnaap: async () => { const p = person(view.a.id), r = await naapForm(); if (r) { (p.naap = p.naap || []).push(r); await upd('Naap save ho gaya'); } },
    ednaap: async (v) => { const p = person(view.a.id), x = p.naap.find((y) => y.id === v), r = await naapForm({ ...x, del: 'Delete karein' }); if (!r) return; const nm = `${p.name} · naap ${x.n}`; if (r.del) { if (!(await sure(nm))) return; p.naap = p.naap.filter((y) => y !== x); bin('naap', nm, { p: p.id, x }); return upd('Delete ho gaya'); } jot(nm + ' badla'); Object.assign(x, r); await upd('Badal diya'); },
    parchi: async () => {
      const o = cur(), ph = []; for (const id of o.photos.slice(0, 2)) { const b = await kv.get('m:' + id); if (b) ph.push(await Z.toB64(b)); }
      const w = alive('w').find((x) => x.name.toLowerCase() === (o.worker || '').trim().toLowerCase());
      const items = o.items.map((i) => ({ t: (i.g ? '' : num(i.qty) + ' ') + i.name + (i.g ? ' ' + Sona.kn(i.g.k) : ''), rows: [...(i.g ? [['Wazan', Sona.wtg(Sona.ratti(i.g))], ...(num(i.g.nw) ? [['Nag ka wazan', num(i.g.nw) + ' ratti']] : []), ...(num(i.g.pc) > 1 ? [['Adad', i.g.pc]] : [])] : []), ...(sizeTxt(i) ? [['Size', sizeTxt(i)]] : []), ...Object.entries(i.f || {}).filter(([, v]) => v), ...(i.acc.length ? [['Sath', i.acc.join(', ')]] : [])], naap: i.naap ? naapRows(i.naap.v) : [], who: i.naap ? i.naap.n + (i.naap.note ? ' · ' + i.naap.note : '') : '' }));
      const blob = await drawParchi({ shop: db.shop.name, no: o.no, date: o.date, name: person(o.person).name, worker: o.worker, urgent: o.urgent, items, extras: o.extras.map((e) => e.name), note: o.note, ph }), u = URL.createObjectURL(blob);
      if (await UI.sheetHtml(`<h2>Karigar ki parchi</h2><img src="${u}" alt="Parchi" style="width:100%;border-radius:12px"><button class="btn yellow" data-y>WhatsApp par bhejein</button><button class="btn plain" data-x>Band karein</button>`)) await Z.shareFile('parchi-' + o.no + '.png', blob, 'Parchi ' + o.no, (w && w.mobile) || '');
      URL.revokeObjectURL(u);
    },
    readymsg: () => { const o = cur(), p = person(o.person), b = due(o); if (!p.mobile) return UI.toast('Is customer ka mobile number likhein', true); Z.waText(p.mobile, `Assalam o Alaikum ${p.name},\nAap ka order tayyar hai.\nOrder No: ${o.no}\n${o.items.map((i) => (i.g ? '' : num(i.qty) + ' ') + i.name).join(', ')}\n${b > 0 ? 'Baqaya: Rs ' + money(b) + '\n' : ''}Jab chahein aa kar le jayein.\n${db.shop.name}\n${db.shop.mobile}`); },
    again: () => { if (!canWrite()) return; const o = cur(), p = person(o.person); more = {}; const items = JSON.parse(JSON.stringify(o.items)); items.forEach((i) => { i.id = uid(); const nn = i.naap && (p.naap || []).find((x) => x.id === i.naap.id); if (nn) i.naap = JSON.parse(JSON.stringify(nn)); else if (i.naap) i.naap.keep = 1; if (i.g) i.g.rate = String(Sona.rate(db.gold, i.g.k) || i.g.rate); }); draft = { name: p.name, mobile: p.mobile || '', items, extras: JSON.parse(JSON.stringify(o.extras)), costs: JSON.parse(JSON.stringify(o.costs)), pays: [], kiraya: o.kiraya, discount: '', adv: '', date: iso(Date.now() + 7 * DAY), worker: o.worker, urgent: false, note: o.note, photos: [], voice: '', lock: o.lock }; go('form'); },
    next: async (v) => {
      const o = db.orders.find((x) => x.id === v); let msg = '';
      if (o.st === 0) {
        const rd = canReady(o);
        if (rd && (await UI.confirm('Tayyar maal se dein?', 'Yeh cheezein bani hui rakhi hain. Haan karein to order seedha Tayyar ho jaye ga.', 'Haan, tayyar se'))) { o.ready = rd; moveReady(o, -1); o.st = 2; return upd('Tayyar maal se de diya'); }
        if (takeMat(o)) msg = 'Maal stock se kam ho gaya';
      }
      if (o.st === 1 && isGold() && !(o.ready || []).length) for (const i of o.items.filter((x) => x.g)) {
        const r = await goldW(i.name + ' ka asal wazan', i.g, 'Ban kar jo wazan nikla wohi likhein. Qeemat khud theek ho jaye gi.'); if (!r) return; Object.assign(i.g, r); regold(o); if ((o.used || []).length) takeMat(o);
      }
      if (o.st === 1 && (o.worker || alive('w').length)) {
        const r = await UI.form('Kis ne banaya?', [{ k: 'w', l: 'Karigar', v: o.worker, list: alive('w').map((p) => p.name) }, { k: 'a', l: 'Us ki mazdoori', v: labour(o) || '', t: 'num' }], 'Tayyar', 'Khud banaya ho to khali chhor dein.');
        if (!r) return; o.worker = r.w;
        if (r.w && r.a) { db.ledger.push({ id: uid(), person: findPerson('w', r.w).id, amount: r.a, date: today(), note: `Order ${o.no} · ${qty(o)} ${o.items[0].name}`, order: o.id, n: qty(o) }); msg = U(r.w) + ' ke khatay mein Rs ' + money(r.a); }
      }
      if (o.st === 2 && isGold() && o.lock === 'deliver') {
        if (!db.gold || db.gold.at !== today()) { UI.toast('Pehle aaj ka rate likhein', true); if (!(await A.setrate())) return; }
        const was = total(o); o.items.forEach((i) => { if (i.g) i.g.rate = String(Sona.rate(db.gold, i.g.k)); }); regold(o); if (total(o) !== was) jot(`Order ${o.no}: delivery ke din ka rate, total Rs ${money(was)} se Rs ${money(total(o))}`);
      }
      if (o.st === 2) {
        const b = due(o), r = await UI.form('Deliver kar diya?', [{ k: 'got', l: 'Abhi kitni raqam mili', v: b > 0 ? b : '', t: 'num' }, { k: 'date', l: 'Tareekh', v: today(), t: 'date' }], 'Deliver', b > 0 ? 'Baqaya Rs ' + money(b) + '. Kuch na mila ho to 0 likhein.' : '');
        if (!r) return; if (r.got) o.pays.push({ id: uid(), amount: r.got, date: r.date || today(), note: 'Delivery par' }); o.delivered = r.date || today();
      }
      o.st++; await upd(msg || (o.st === 3 ? 'Deliver ho gaya' : ST[o.st]));
    },
    prev: async () => {
      const o = cur();
      if (o.st === 3) o.delivered = '';
      else if (o.st === 2 && (o.ready || []).length) { moveReady(o, 1); o.ready = []; o.st = 1; }
      else if (o.st === 2) db.ledger = db.ledger.filter((l) => l.order !== o.id);
      if (o.st === 1) giveMat(o);
      o.st--; await upd('Wapas: ' + ST[o.st]);
    },
    addworker: async () => { const r = await UI.form('Naya karigar', [{ k: 'name', l: 'Naam', req: 1 }, { k: 'mobile', l: 'Mobile', t: 'tel' }, { k: 'old', l: 'Peshgi le rakhi hai (agar hai)', t: 'num' }]); if (!r) return; const p = findPerson('w', r.name, r.mobile); if (r.old) db.ledger.push({ id: uid(), person: p.id, amount: -r.old, date: today(), note: 'Purani peshgi', old: 1 }); await save(); go('person', { id: p.id }); },
    wsend: () => { const p = person(view.a.id), b = Math.round(balance(p)); if (!p.mobile) return UI.toast('Karigar ka mobile number likhein', true); const l = db.ledger.filter((x) => x.person === p.id).slice(-15); Z.waText(p.mobile, `${db.shop.name}\n${p.name} ka hisaab\n\n${l.map((x) => `${dmy(x.date)}  ${x.note || (x.amount < 0 ? 'Raqam di' : 'Kaam')}: ${x.amount < 0 ? '-' : '+'}${money(Math.abs(x.amount))}`).join('\n')}\n\n${b < 0 ? 'Peshgi baqi' : 'Dena baqi'}: Rs ${money(Math.abs(b))}`); },
    refund: async () => { const p = person(view.a.id), r = await UI.form('Raqam wapas ki', [{ k: 'amount', l: 'Raqam', v: Math.abs(balance(p)), t: 'num', req: 1 }, { k: 'date', l: 'Tareekh', v: today(), t: 'date' }]); if (r) { db.ledger.push({ id: uid(), person: p.id, amount: r.amount, date: r.date || today(), note: 'Raqam wapas ki', cash: 1 }); await upd('Likh diya'); } },
    sell: () => { if (canWrite()) go('sell', { n: {}, r: {} }); },
    sq: (v, e) => { const d = view.a, p = db.products.find((x) => x.id === v), n = (d.n[v] || 0) + +e.dataset.s; if (n > num(p.ready)) return UI.toast('Sirf ' + p.ready + ' rakhe hain', true); d.n[v] = Math.max(0, n); keep(); },
    dosell: async () => {
      const d = view.a, t = sellSum(d); if (!canWrite()) return; if (!t.l.length) return UI.toast('Cheez chunein', true); if (t.l.some((x) => !x.r)) return UI.toast('Rate likhein', true); if (t.t < 0) return UI.toast('Riayat total se zyada hai', true); if (t.l.some((x) => x.n > num(x.p.ready))) return UI.toast('Itna stock nahi', true);
      const nm = (d.name || '').trim(); if (t.got > t.t + 0.5) return UI.toast('Raqam total se zyada hai', true); if (Math.round(t.t - t.got) > 0 && !nm) return UI.toast('Udhaar ke liye customer ka naam likhein', true);
      const o = { id: uid(), no: ++db.seq, person: findPerson('c', nm || 'Counter', d.mobile || '').id, items: t.l.map((x) => ({ ...fromProd(x.p), qty: String(x.n), rate: String(x.r) })), extras: [], costs: [], pays: t.got ? [{ id: uid(), amount: t.got, date: today(), note: 'Counter' }] : [], kiraya: '', discount: String(num(d.disc) || ''), date: '', made: today(), delivered: today(), worker: '', urgent: false, note: '', photos: [], voice: '', st: 3, quote: false, counter: 1, ready: t.l.map((x) => ({ p: x.p.id, q: x.n })) };
      if (isGold()) { let less = 0; regold(o); o.items.forEach((i, n) => { const df = t.l[n].r - num(i.rate); if (df > 0) i.g.mk = String(num(i.g.mk) + df); else less -= df * t.l[n].n; }); if (less) o.discount = String(num(o.discount) + less); regold(o); }
      moveReady(o, -1); db.orders.push(o); await save(); view = { n: 'order', a: { id: o.id } }; render(); window.scrollTo(0, 0); UI.toast('Bik gaya');
    },
    addstock: async (v) => {
      if (!v) { if (!db.products.length) { UI.toast('Pehle us cheez ka product banayein'); return openProd(); } v = await UI.pick('Kaunsi cheez?', [...db.products.slice().sort((x, y) => x.name.localeCompare(y.name)).map((p) => [p.id, p.name + (num(p.ready) ? ' · ' + p.ready : '')]), ['new', '+ Naya product']]); if (!v) return; if (v === 'new') return openProd(); }
      const p = db.products.find((x) => x.id === v), how = isGold() ? 'made' : await UI.pick(p.name + ' kahan se aaya?', [['made', 'Khud banaya'], ['buy', 'Bana hua khareeda']]); if (!how) return;
      if (how === 'made') return A.made(v);
      if (p.costs.some((c) => !c.buy)) return UI.toast('Is product ki laagat banane wali likhi hai. Khareedi hui cheez ka alag product banayein', true);
      const r = await UI.form(p.name + ' khareeda', [{ k: 'q', l: 'Kitne aaye', t: 'num', req: 1 }, { k: 'c', l: 'Khareed ka rate (1 ka)', v: lines$(p.costs) || '', t: 'num', req: 1 }, { k: 's', l: 'Kis se liya (supplier)', list: alive('s').map((x) => x.name) }, { k: 'p', l: 'Abhi kitni raqam di', t: 'num' }], 'Stock mein dalein', 'Naqad diya ho to raqam likhein, baqi supplier ke khatay mein udhaar ho gi.'); if (!r) return;
      const t = r.q * r.c; if (r.p > t + 0.5) return UI.toast('Raqam total se zyada hai', true); if (r.p < t && !r.s) return UI.toast('Raqam baqi hai to supplier ka naam likhein', true);
      const was = Math.max(0, num(p.ready)), avg = (was * lines$(p.costs) + t) / (was + r.q), n = `${p.name} ${r.q} adad`; p.costs = [{ buy: 1, name: 'Khareed', qty: 1, rate: +avg.toFixed(2) }]; p.ready = was + r.q;
      if (r.s) { const w = findPerson('s', r.s); db.ledger.push({ id: uid(), person: w.id, amount: t, date: today(), note: n }); if (r.p) db.ledger.push({ id: uid(), person: w.id, amount: -r.p, date: today(), note: 'Raqam di' }); } else db.cash.push({ id: uid(), date: today(), amount: -r.p, note: n });
      await upd('Stock mein: ' + p.ready);
    },
    prodstock: async (v) => {
      const p = db.products.find((x) => x.id === v), c = lines$(p.costs), was = num(p.ready), r = await UI.form(p.name, [{ k: 'q', l: 'Gin kar kitne nikle', v: was, t: 'num' }, { k: 'n', l: 'Kam nikle to nuqsan mein likhein', t: 'check', v: 1 }, { k: 'low', l: 'Kitna reh jaye to warning', v: p.low || '', t: 'num' }], 'Save karein', 'App ke hisaab se ' + was + ' hone chahiye.'); if (!r) return;
      if (r.q !== was) jot(`Stock ${p.name}: ${was} se ${r.q}`); p.ready = r.q; if (r.low) p.low = r.low; else delete p.low;
      if (r.q < was && r.n && c) { db.exp.push({ id: uid(), kind: 'n', name: `${p.name} ${r3(was - r.q)} kam nikle`, amount: Math.round((was - r.q) * c), date: today() }); return upd(`Nuqsan Rs ${money((was - r.q) * c)} likh diya`); }
      await upd('Save ho gaya');
    },
    made: async (v) => {
      const p = db.products.find((x) => x.id === v), l1 = lines$(p.costs.filter((c) => isLab(c.name)));
      const r = await UI.form(p.name + ' bana kar rakha', [{ k: 'q', l: 'Kitne banaye', t: 'num', req: 1 }, { k: 'w', l: 'Karigar (khud banaya to khali)', list: alive('w').map((x) => x.name) }, { k: 'a', l: 'Mazdoori (1 ki)', v: l1 || '', t: 'num' }], 'Save karein', 'Maal stock se khud kam ho jaye ga.'); if (!r) return;
      takeMat({ items: [{ costs: p.costs, qty: r.q }], costs: [] }); p.ready = num(p.ready) + r.q;
      if (r.w && r.a) db.ledger.push({ id: uid(), person: findPerson('w', r.w).id, amount: r.a * r.q, date: today(), note: r.q + ' ' + p.name, n: r.q });
      await upd('Stock mein: ' + p.ready);
    },
    counter: async (v) => {
      if (!canWrite()) return; const p = db.products.find((x) => x.id === v); if (!num(p.ready)) return UI.toast('Stock mein nahi. Pehle stock mein dalein', true);
      const r = await UI.form('Counter sale: ' + p.name, [{ k: 'q', l: 'Tadaad (rakhe hain ' + p.ready + ')', v: 1, t: 'num', req: 1 }, { k: 'rate', l: 'Rate (1 ka)', v: p.item.rate, t: 'num', req: 1 }, { k: 'name', l: 'Customer (na likhein to Counter)' }, { k: 'mobile', l: 'Mobile', t: 'tel' }, { k: 'udh', l: 'Poori raqam nahi mili', t: 'check' }, { k: 'got', l: 'Kitni mili (upar nishaan ho to)', t: 'num' }], 'Bech diya'); if (!r) return;
      if (r.q > p.ready) return UI.toast('Sirf ' + p.ready + ' rakhe hain', true); if (r.udh && !r.name) return UI.toast('Udhaar ke liye customer ka naam likhein', true);
      const got = r.udh ? r.got : r.q * r.rate, o = { id: uid(), no: ++db.seq, person: findPerson('c', r.name || 'Counter', r.mobile).id, items: [{ ...fromProd(p), qty: String(r.q), rate: String(r.rate) }], extras: [], costs: [], pays: got ? [{ id: uid(), amount: got, date: today(), note: 'Counter' }] : [], kiraya: '', discount: '', date: '', made: today(), delivered: today(), worker: '', urgent: false, note: '', photos: [], voice: '', st: 3, quote: false, counter: 1, ready: [{ p: p.id, q: r.q }] };
      if (o.items[0].g) { regold(o); const df = r.rate - num(o.items[0].rate); if (df > 0) o.items[0].g.mk = String(num(o.items[0].g.mk) + df); else if (df < 0) o.discount = String(-df * r.q); regold(o); }
      moveReady(o, -1); db.orders.push(o); await save(); go('order', { id: o.id }); UI.toast('Bik gaya');
    },
    sendbuy: () => Z.waText('', 'Maal ki list:\n' + shopping().map((x) => `${x.n}: ${x.q} ${x.u}`).join('\n')),
    gopen: async () => { const r = await UI.form('Galla shuru karein', [{ k: 'a', l: 'Abhi kitni raqam hai', t: 'num' }]); if (r) { db.galla = { open: r.a, at: Date.now() }; await upd(); } },
    cash: async (v) => { const r = await UI.form(+v > 0 ? 'Raqam aayi' : 'Raqam nikali', [{ k: 'a', l: 'Raqam', t: 'num', req: 1 }, { k: 'n', l: 'Kis liye', req: 1, list: +v > 0 ? ['Apni jeb se dali'] : ['Ghar ke liye', 'Maal khareeda', 'Bank mein jama'] }]); if (r) { db.cash.push({ id: uid(), date: today(), amount: r.a * +v, note: r.n }); view.a.d = ''; await upd('Likh diya'); } },
    count: async () => { const r = await UI.form('Gin kar milayein', [{ k: 'a', l: 'Asal mein kitni raqam nikli', t: 'num' }], 'Milayein', 'App ke hisaab se Rs ' + money(inHand()) + ' honi chahiye.'); if (!r) return; const d = r.a - inHand(); if (Math.round(d)) db.cash.push({ id: uid(), date: today(), amount: d, note: 'Ginti ka farq' }); view.a.d = ''; await upd(!Math.round(d) ? 'Galla bilkul barabar hai' : 'Farq Rs ' + money(d) + ' likh diya'); },
    edcash: async (v) => { const x = db.cash.find((c) => c.id === v), r = await UI.form('Raqam badlein', [{ k: 'a', l: x.amount < 0 ? 'Raqam nikali' : 'Raqam aayi', v: Math.abs(x.amount), t: 'num', req: 1 }, { k: 'date', l: 'Tareekh', v: x.date, t: 'date' }, { k: 'note', l: 'Kis liye', v: x.note }], 'Save karein', '', 'Delete karein'); if (!r) return; const nm = `${x.note} Rs ${money(Math.abs(x.amount))}`; if (r.del) return drop('cash', x, nm); jot(`Galla: ${nm} se Rs ${money(r.a)}`); Object.assign(x, { amount: r.a * Math.sign(x.amount), date: r.date || x.date, note: r.note }); await upd('Badal diya'); },
    gday: (v) => { const n = iso(Date.parse(view.a.d || today()) + +v * DAY); if (n <= today()) view.a.d = n; keep(); },
    mkcatalog: async (v) => {
      const ids = [...$app.querySelectorAll('[data-pc]:checked')].map((x) => x.dataset.pc); if (!ids.length) return UI.toast('Kam az kam 1 product chunein', true); if (ids.length > 20) return UI.toast('20 se zyada na chunein', true);
      const l = []; for (const id of ids) { const p = db.products.find((x) => x.id === id), b = p.photos[0] && (await kv.get('m:' + p.photos[0])); l.push({ name: p.name, sub: [p.item.g ? Sona.kn(p.item.g.k) + ' ' + Sona.wt(Sona.ratti(p.item.g)) : '', sizeTxt(p.item), p.item.f.Rang].filter(Boolean).join(', '), stock: num(p.ready) > 0, rate: v ? num(p.item.rate) : 0, img: b ? await Z.toB64(b) : '' }); }
      const blob = await drawCatalog(db.shop, l, today()), u = URL.createObjectURL(blob);
      if (await UI.sheetHtml(`<h2>Catalog tayyar hai</h2><img src="${u}" alt="Catalog" style="width:100%;border-radius:12px"><button class="btn yellow" data-y>WhatsApp par bhejein</button><button class="btn plain" data-x>Band karein</button>`)) await Z.shareFile('catalog-' + today() + '.png', blob, 'Catalog', '');
      URL.revokeObjectURL(u);
    },
    relock: () => { unlocked = false; keep(); },
    setremind: async () => { const v = await UI.pick('Kitne din pehle yaad dilaye?', [1, 2, 3, 5, 7].map((n) => [n, n + ' din pehle'])); if (v) { db.remind = +v; await upd(); } },
    setpin: async () => {
      if (db.pin && (await UI.pick('Hisaab ka PIN', [['new', 'PIN badlein'], ['off', 'PIN hatayein']]).then((v) => { if (v === 'off') db.pin = null; return v !== 'new'; }))) return upd();
      const r = await UI.form('Naya PIN', [{ k: 'p', l: 'PIN (4 hindse)', t: 'password', req: 1 }, { k: 'q', l: 'Dobara', t: 'password', req: 1 }], 'Lagayein', 'Order aur receipt sab ko dikhenge. Laagat, munafa, khata aur galla PIN se khulenge.'); if (!r) return;
      if (!/^\d{4}$/.test(r.p) || r.p !== r.q) return UI.toast('4 hindse, dono jagah ek jaise likhein', true); db.pin = await Z.lock({ ok: 1 }, r.p, 100000); unlocked = true; await upd('PIN lag gaya');
    },
    additem: () => { draft.items.push(newItem()); autoNaap(); draft.touched = true; keep(); }, rmitem: (v) => { draft.items.splice(+v, 1); keep(); },
    iname: (v, e) => { draft.items[+e.dataset.n].name = v; draft.touched = true; keep(); },
    acc: (v, e) => { const a = draft.items[+e.dataset.n].acc, i = a.indexOf(v); if (i < 0) a.push(v); else a.splice(i, 1); draft.touched = true; keep(); },
    more: (v) => { more[v] = !more[v]; keep(); },
    addfield: async () => { const r = await UI.form('Apna khana', [{ k: 'name', l: 'Khanay ka naam', req: 1, ph: 'Jaise: Taalay ka number' }]); if (r) { if (!cat().fields.includes(r.name)) remember('fields', r.name); await upd(); } },
    saveprod: async (v) => {
      const i = draft.items[+v]; if (!i.name.trim()) return UI.toast('Pehle cheez ka naam likhein', true);
      const q = num(i.qty) || 1, one = draft.items.length === 1, c = [...(i.costs || []), ...(one ? draft.costs.map((x) => ({ ...x, qty: +(num(x.qty) / q).toFixed(3) })) : [])];
      const r = await UI.form('Product bana lein', [{ k: 'name', l: 'Product ka naam', v: i.name + (sizeTxt(i) ? ' ' + sizeTxt(i) : ''), req: 1 }], 'Save karein', c.length ? '1 ki laagat Rs ' + money(lines$(c)) + ' sath save hogi.' : 'Laagat baad mein Products mein likh sakte hain.'); if (!r) return;
      const { id, qty: qq, costs: cc, pid, ...it } = i; db.products.push({ id: uid(), name: r.name, item: JSON.parse(JSON.stringify(it)), costs: JSON.parse(JSON.stringify(c)), photos: [], ready: 0 }); await save(); UI.toast('Product ban gaya'); keep();
    },
    useprod: async (v) => {
      const l = db.products.slice().sort((x, y) => x.name.localeCompare(y.name));
      const id = await pickProd(l); if (!id) return; const n = +v, old = draft.items[n], it = fromProd(l.find((p) => p.id === id)); it.id = old.id; if (num(old.qty) > 1) it.qty = old.qty; draft.items[n] = it; autoNaap(); draft.touched = true; keep();
    },
    rmauto: (v) => { draft.items[+v].costs = []; draft.touched = true; keep(); },
    percent: async () => { const c = lines$(draft.costs); if (!c) return UI.toast('Pehle laagat likhein', true); const r = await UI.form('Munafa % se rate', [{ k: 'p', l: 'Laagat par kitna % munafa', t: 'num', req: 1, v: 40 }], 'Rate lagayein', 'Laagat Rs ' + money(c)); if (!r) return; draft.items[0].rate = String(Math.ceil(c * (1 + r.p / 100) / 10) * 10); draft.touched = true; keep(); },
    storeprod: async () => {
      const d = draft, i = d.items[0]; if (!i.name.trim()) return UI.toast('Cheez ka naam likhein', true); if (i.g && !Sona.ratti(i.g)) return UI.toast('Zewar ka wazan likhein', true); if (!num(i.rate)) return UI.toast(i.g ? 'Sone ka rate likhein' : 'Bechne ka rate likhein', true);
      const { id, qty: qq, costs: cc, ...it } = i, p = { id: d.id || uid(), name: d.name.trim() || i.name + (sizeTxt(i) ? ' ' + sizeTxt(i) : ''), item: it, costs: d.costs, photos: d.photos };
      const was = db.products.find((x) => x.id === p.id); if (was) { p.ready = was.ready; if (was.low) p.low = was.low; }
      const n = db.products.findIndex((x) => x.id === p.id); if (n < 0) db.products.push(p); else db.products[n] = p;
      draft = null; hist.pop(); view = { n: 'products', a: {} }; if (!hist.length) hist.push([{ n: 'home', a: {} }, 0]); await save(); render(); window.scrollTo(0, 0); UI.toast('Product save ho gaya');
    },
    delprod: async () => { if (await UI.confirm('Product delete karein?', 'Purane orders par koi asar nahi parega.', 'Delete', true)) { const p = db.products.find((x) => x.id === draft.id); db.products = db.products.filter((x) => x !== p); draft = null; await save(); for (const m of p.photos) await kv.del('m:' + m); back(); } },
    addextra: async () => { const s = db.saved.extras, r = await UI.form('Cheez add karein', [{ k: 'name', l: 'Cheez ya baat', req: 1, list: s.map((x) => x.name), ph: 'Jaise: Extra taala' }, { k: 'amount', l: 'Raqam (na ho to khali)', t: 'num' }, { k: 'r', l: 'Agli dafa ke liye yaad rakhein', t: 'check' }], 'Add karein'); if (!r) return; const o = s.find((x) => x.name === r.name); draft.extras.push({ name: r.name, amount: r.amount || (o ? o.amount : 0) }); if (r.r) { remember('extras', { name: r.name, amount: r.amount }); await save(); } draft.touched = true; keep(); },
    addcost: async () => { const s = [...db.mats, ...db.saved.costs], r = await UI.form('Kharcha add karein', [{ k: 'name', l: 'Cheez', req: 1, list: [...new Set([...s.map((x) => x.name), ...cat().costs])], ph: 'Jaise: ' + cat().costs[0] }, { k: 'qty', l: draft.prod ? 'Miqdaar (1 product ki)' : 'Miqdaar (poore order ki)', t: 'num', v: 1 }, { k: 'rate', l: 'Rate', t: 'num', ph: 'Khali ho to save wala rate' }, { k: 'r', l: 'Agli dafa ke liye yaad rakhein', t: 'check' }], 'Add karein'); if (!r) return; const o = s.find((x) => x.name === r.name), rate = r.rate || (o ? num(o.rate) : 0); if (!rate) return UI.toast('Rate likhein', true); draft.costs.push({ name: r.name, qty: r.qty || 1, rate }); if (r.r) { remember('costs', { name: r.name, rate }); await save(); } draft.touched = true; keep(); },
    rmline: (v, e) => { draft[e.dataset.k].splice(+v, 1); draft.touched = true; keep(); },
    photo: async () => { if (draft.photos.length >= 6) return UI.toast('6 tasveerein kaafi hain', true); const f = await Z.readFile('image/*'); if (!f) return; try { const id = uid(); await kv.set('m:' + id, await (await fetch(await Z.shrink(f, 1280))).blob()); draft.photos.push(id); draft.touched = true; keep(); } catch (e) { UI.toast('Tasveer nahi khuli', true); } },
    rmphoto: (v) => { draft.photos = draft.photos.filter((x) => x !== v); draft.touched = true; keep(); }, voice, rmvoice: () => { draft.voice = ''; draft.touched = true; keep(); },
    zoom: async (v) => { const b = await kv.get('m:' + v); if (!b) return; const u = URL.createObjectURL(b); await UI.sheetHtml(`<img src="${u}" alt="Order ki tasveer" style="width:100%;border-radius:12px"><button class="btn line" data-x>Band karein</button>`); URL.revokeObjectURL(u); },
    saveorder: () => saveOrder(false), savequote: () => saveOrder(true), edit: () => editOrder(cur()), confirmquote: () => canWrite() && editOrder(cur(), true),
    receipt: () => receipt(cur()),
    pay: async () => { const o = cur(), r = await UI.form('Wasooli likhein', [{ k: 'amount', l: 'Raqam mili', v: due(o) > 0 ? due(o) : '', t: 'num', req: 1 }, { k: 'date', l: 'Tareekh', v: today(), t: 'date' }, { k: 'note', l: 'Note', ph: 'Cash, JazzCash' }]); if (r) { o.pays.push({ id: uid(), amount: r.amount, date: r.date || today(), note: r.note }); await upd('Wasooli likh di'); } },
    edpay1: async (v) => { const o = cur(), x = o.pays.find((p) => p.id === v); if (x.gold) return A.oldgold(v); const r = await UI.form('Wasooli badlein', [{ k: 'amount', l: 'Raqam mili', v: x.amount, t: 'num', req: 1 }, { k: 'date', l: 'Tareekh', v: x.date, t: 'date' }, { k: 'note', l: 'Note', v: x.note }], 'Save karein', '', 'Delete karein'); if (!r) return; const nm = `Order ${o.no} ki wasooli Rs ${money(x.amount)}`; if (r.del) { if (!(await sure(nm))) return; o.pays = o.pays.filter((p) => p !== x); bin('pay', nm, { o: o.id, x }); return upd('Delete ho gaya'); } jot(`${nm} se Rs ${money(r.amount)}`); Object.assign(x, { amount: r.amount, date: r.date || x.date, note: r.note }); await upd('Badal diya'); },
    orddates: async () => { const o = cur(), r = await UI.form('Tareekhein badlein', [{ k: 'made', l: 'Order kab book hua', v: o.made, t: 'date', req: 1 }, { k: 'date', l: 'Delivery tareekh', v: o.date, t: 'date' }, ...(o.st === 3 ? [{ k: 'delivered', l: 'Kab deliver hua', v: o.delivered, t: 'date', req: 1 }] : [])]); if (r) { Object.assign(o, r); jot(`Order ${o.no} ki tareekh badli`); await upd('Badal diya'); } },
    pickcust: async () => { const id = await UI.pick('Customer chunein', alive('c').filter((p) => p.name !== 'Counter').sort(byName).map((p) => [p.id, U(p.name) + (p.mobile ? ' · ' + p.mobile : '') + (p.fixed ? ' · Permanent' : '')])); if (!id) return; const p = person(id); draft.name = p.name; draft.mobile = p.mobile || ''; draft.touched = true; autoNaap(); keep(); },
    ptab: (v) => { view.a.k = v; keep(); },
    remind: () => { const o = cur(); return due(o) > 0 ? remind(person(o.person), due(o), o.no) : UI.toast('Koi baqaya nahi'); }, remindp: () => { const p = person(view.a.id); return remind(p, balance(p)); },
    cancel: async () => { const o = cur(), a = paid(o); if (await UI.confirm('Order cancel karein?', a ? 'Mila hua Rs ' + money(a) + ' khatay mein "dena hai" ban jaye ga.' : '', 'Cancel karein', true)) { o.cancel = true; if ((o.ready || []).length) { moveReady(o, 1); o.ready = []; } else if ((o.used || []).length && o.st === 1 && (await UI.confirm('Maal wapas stock mein daalein?', 'Agar maal abhi istemal nahi hua.', 'Haan, wapas'))) giveMat(o); await upd('Order cancel'); } },
    delorder: async () => {
      const o = cur(), nm = `${o.quote ? 'Quotation' : 'Order'} ${o.no} · ${person(o.person).name}`, w = db.ledger.filter((l) => l.order === o.id), pd = o.quote ? 0 : paid(o), out = [];
      if (pd) out.push(`mili hui raqam Rs ${money(pd)} hisaab se nikal jaye gi`); if ((o.used || []).length) out.push('maal stock mein wapas'); if ((o.ready || []).length) out.push('tayyar maal wapas'); if (w.length) out.push('karigar ki mazdoori bhi hat jaye gi');
      if (!(await UI.confirm('Order delete karein?', (out.length ? 'Is ke sath: ' + out.join(', ') + '. ' : '') + '30 din tak Settings se wapas la sakte hain.', 'Delete', true))) return;
      const used = o.used || []; (o.ready || []).length && moveReady(o, 1); giveMat(o); o.used = used; db.ledger = db.ledger.filter((l) => l.order !== o.id); db.orders = db.orders.filter((x) => x !== o); bin('order', nm, { o, w }); await save(); await back(); UI.toast('Order delete ho gaya');
    },
    delperson: async () => {
      const p = person(view.a.id); if (goldBal(p.id).length) return UI.toast('Pehle sone ka hisaab clear karein', true); const has = db.orders.some((o) => o.person === p.id), b = Math.round(balance(p)), l = db.ledger.filter((x) => x.person === p.id);
      if (has && b) return UI.toast('Pehle hisaab clear karein ya ghalat order delete karein', true);
      if (!(await UI.confirm(p.name + ' ko delete karein?', has ? 'Naam list se hat jaye ga, purane order mehfooz rahenge.' : l.length ? 'Is ka len den bhi hat jaye ga. 30 din tak wapas la sakte hain.' : '30 din tak wapas la sakte hain.', 'Delete', true))) return;
      if (has) p.gone = 1; else { db.people = db.people.filter((x) => x !== p); db.ledger = db.ledger.filter((x) => x.person !== p.id); }
      bin('person', KIND[p.kind] + ': ' + p.name, { p, l: has ? [] : l }); await save(); await back(); UI.toast('Delete ho gaya');
    },
    untrash: async (v) => {
      const t = db.trash.find((x) => x.id === v), d = t.data;
      if (t.kind === 'order') { if (!person(d.o.person)) return UI.toast('Pehle is ka customer wapas layein', true); db.orders.push(d.o); db.ledger.push(...d.w); moveReady(d.o, -1); (d.o.used || []).forEach((u) => { const m = db.mats.find((x) => x.id === u.m); if (m) m.qty = r3(m.qty - u.q); }); }
      else if (t.kind === 'person') { const p = person(d.p.id); if (p) delete p.gone; else db.people.push(d.p); db.ledger.push(...d.l); }
      else if (t.kind === 'pay') { const o = db.orders.find((x) => x.id === d.o); if (!o) return UI.toast('Pehle order wapas layein', true); o.pays.push(d.x); }
      else if (t.kind === 'naap') { const p = person(d.p); if (!p) return UI.toast('Pehle is ka customer wapas layein', true); (p.naap = p.naap || []).push(d.x); }
      else if ((t.kind === 'ledger' || t.kind === 'gl') && !person(d.person)) return UI.toast('Pehle khata wapas layein', true);
      else db[t.kind].push(d);
      db.trash = db.trash.filter((x) => x !== t); jot('Wapas laya: ' + t.name); await upd('Wapas aa gaya');
    },
    addperson: async (v) => {
      const k = v || (await UI.pick('Kis ka khata?', [['c', 'Customer (is se lena hota hai)'], ['s', 'Supplier (is ko dena hota hai)']])); if (!k) return; const c = k !== 's';
      const r = await UI.form(c ? 'Naya customer' : 'Naya supplier', [{ k: 'name', l: 'Naam', req: 1 }, { k: 'mobile', l: 'Mobile', t: 'tel' }, { k: 'address', l: 'Pata' }, ...(c ? [{ k: 'fixed', l: 'Permanent customer', t: 'check', v: k === 'f' }] : []), { k: 'old', l: 'Purana baqaya (agar hai)', t: 'num' }]); if (!r) return;
      const n = db.people.length, p = findPerson(c ? 'c' : 's', r.name, r.mobile); if (r.address) p.address = r.address; if (r.fixed) p.fixed = 1; if (r.old) db.ledger.push({ id: uid(), person: p.id, amount: r.old, date: today(), note: 'Purana baqaya' });
      await save(); go('person', { id: p.id }); if (db.people.length === n) UI.toast('Yeh naam pehle se tha, usi ka khata khul gaya');
    },
    editperson: async () => { const p = person(view.a.id), r = await UI.form('Badlein', [{ k: 'name', l: 'Naam', v: p.name, req: 1 }, { k: 'mobile', l: 'Mobile', v: p.mobile, t: 'tel' }, { k: 'address', l: 'Pata', v: p.address }, { k: 'note', l: 'Note', v: p.note, t: 'area' }, ...(p.kind === 'c' ? [{ k: 'fixed', l: 'Permanent customer', t: 'check', v: p.fixed }] : [])]); if (!r) return; if (r.name !== p.name || r.mobile !== (p.mobile || '')) jot(`${p.name} ka khata badla: ${r.name} ${r.mobile}`); if (r.fixed) r.fixed = 1; else delete r.fixed, delete p.fixed; Object.assign(p, r); await upd('Badal diya'); },
    ledger: async (v) => { const r = await UI.form(+v < 0 ? 'Raqam likhein' : person(view.a.id).kind === 'w' ? 'Kaam likhein' : 'Udhaar likhein', [{ k: 'amount', l: 'Raqam', t: 'num', req: 1 }, { k: 'date', l: 'Tareekh', v: today(), t: 'date' }, { k: 'note', l: 'Note' }]); if (r) { db.ledger.push({ id: uid(), person: view.a.id, amount: r.amount * +v, date: r.date || today(), note: r.note }); await upd('Likh diya'); } },
    edledger: async (v) => { const x = db.ledger.find((l) => l.id === v), p = person(x.person), r = await UI.form('Len den badlein', [{ k: 'amount', l: 'Raqam', v: Math.abs(x.amount), t: 'num', req: 1 }, { k: 'date', l: 'Tareekh', v: x.date, t: 'date' }, { k: 'note', l: 'Note', v: x.note }], 'Save karein', '', 'Delete karein'); if (!r) return; const nm = `${p.name} · ${x.note || 'Len den'} Rs ${money(Math.abs(x.amount))}`; if (r.del) return drop('ledger', x, nm); jot(`${nm} se Rs ${money(r.amount)}`); Object.assign(x, { amount: r.amount * Math.sign(x.amount), date: r.date || x.date, note: r.note }); await upd('Badal diya'); },
    addexp: async (v) => { const r = await UI.form(v === 'k' ? 'Naya kharcha' : 'Naya nuqsan', [{ k: 'name', l: v === 'k' ? 'Kis cheez ka' : 'Kya nuqsan hua', req: 1, list: [...new Set([...db.exp.filter((e) => e.kind === v).map((e) => e.name), ...(v === 'k' ? ['Bijli', 'Dukaan ka kiraya', 'Petrol', 'Chai pani'] : ['Maal kharab', 'Toot kar wapas aya'])])] }, { k: 'amount', l: 'Raqam', t: 'num', req: 1 }, { k: 'date', l: 'Tareekh', v: today(), t: 'date' }]); if (r) { const e = { id: uid(), kind: v, name: r.name, amount: r.amount, date: r.date || today() }; db.exp.push(e); view.a.m = e.date.slice(0, 7); await upd('Likh diya'); } },
    edexp: async (v) => { const x = db.exp.find((e) => e.id === v), r = await UI.form(x.kind === 'k' ? 'Kharcha badlein' : 'Nuqsan badlein', [{ k: 'name', l: 'Naam', v: x.name, req: 1 }, { k: 'amount', l: 'Raqam', v: x.amount, t: 'num', req: 1 }, { k: 'date', l: 'Tareekh', v: x.date, t: 'date' }, { k: 'n', l: 'Yeh nuqsan hai, kharcha nahi', t: 'check', v: x.kind === 'n' }], 'Save karein', '', 'Delete karein'); if (!r) return; const nm = `${x.name} Rs ${money(x.amount)}`; if (r.del) return drop('exp', x, nm); jot(`Kharcha: ${nm} se ${r.name} Rs ${money(r.amount)}`); Object.assign(x, { name: r.name, amount: r.amount, date: r.date || x.date, kind: r.n ? 'n' : 'k' }); await upd('Badal diya'); },
    addmat: async () => { const r = await matForm(); if (r) { db.mats.push({ id: uid(), ...r }); await upd(); } }, editmat: async (v) => { const m = db.mats.find((x) => x.id === v), r = await matForm(m); if (r && r.del) return drop('mats', m, 'Maal: ' + m.name); if (r) { if (r.qty !== m.qty) jot(`Maal ${m.name}: ${m.qty} se ${r.qty} ${r.unit}`); Object.assign(m, r); await upd(); await syncRate(m.name, m.rate); } },
    mat: async (v, e) => {
      const m = db.mats.find((x) => x.id === v), inn = +e.dataset.s > 0, sup = alive('s').map((p) => p.name);
      const r = await UI.form(m.name + (inn ? ' aya' : ' nikala'), [{ k: 'q', l: 'Kitna (' + m.unit + ')', t: 'num', req: 1 }, ...(inn ? [{ k: 't', l: 'Kul qeemat', t: 'num' }, { k: 's', l: 'Kis se liya (supplier)', list: sup }, { k: 'p', l: 'Abhi kitni raqam di', t: 'num' }] : [])]); if (!r) return;
      if (inn && r.p < r.t && !r.s) return UI.toast('Raqam baqi hai to supplier ka naam likhein', true);
      m.qty = r3(m.qty + (inn ? r.q : -r.q));
      if (inn && r.t) { const n = `${m.name} ${r.q} ${m.unit}`; if (r.s) { const p = findPerson('s', r.s); db.ledger.push({ id: uid(), person: p.id, amount: r.t, date: today(), note: n }); if (r.p) db.ledger.push({ id: uid(), person: p.id, amount: -r.p, date: today(), note: 'Raqam di' }); } else db.cash.push({ id: uid(), date: today(), amount: -r.p, note: n }); m.rate = +(r.t / r.q).toFixed(2); }
      await upd('Stock: ' + m.qty + ' ' + m.unit); if (inn && r.t) await syncRate(m.name, m.rate);
    },
    edshop: async () => { const r = await UI.form('Karobar ka naam', [{ k: 'name', l: 'Naam', v: db.shop.name, req: 1 }]); if (r) { db.shop.name = r.name; await upd(); } },
    edcat: async () => { if (db.orders.length || L.st === 'paid') return UI.toast('Kaam lock hai. Badalne ke liye Zahi Tech se nayi key lein', true); const v = await UI.pick('Aap ka kaam', Object.entries(CATS).map(([k, c]) => [k, c.name])); if (!v) return; if (v === 'other') { const r = await UI.form('Doosra kaam', [{ k: 'n', l: 'Kaam ka naam', req: 1 }]); if (!r) return; db.shop.catName = r.n; } db.shop.cat = v; await upd(); },
    edinfo: async () => { const s = db.shop, r = await UI.form('Rabta', [{ k: 'owner', l: 'Malik ka naam', v: s.owner }, { k: 'mobile', l: 'Mobile', v: s.mobile, t: 'tel', req: 1 }, { k: 'address', l: 'Pata', v: s.address }]); if (r) { Object.assign(s, r); await upd(); } },
    edgmail: async () => { const r = await UI.form('Gmail', [{ k: 'g', l: 'Aap ka Gmail', v: db.shop.gmail, req: 1 }]); if (!r) return; const g = r.g.toLowerCase(); if (!/^[^\s@]+@gmail\.com$/.test(g)) return UI.toast('Sahi Gmail likhein', true); db.shop.gmail = g; await upd(); },
    logo: async () => { const f = await Z.readFile('image/*'); if (!f) return; try { db.shop.logo = await Z.shrink(f, 300, 'image/png'); await upd('Logo lag gaya'); } catch (e) { UI.toast('Tasveer nahi khuli', true); } },
    rmsaved: async (v, e) => { db.saved[e.dataset.k].splice(+v, 1); await upd(); }, help: () => Z.waText('03018820444', 'Zahi Order mein madad chahiye.\n' + db.shop.name + '\n' + dev),
    reqwa: () => Z.waText('03018820444', requestText()), reqcopy: () => Z.copy(requestText()),
    usekey: async () => { const t = document.getElementById('key').value.trim(); if (!t) return UI.toast('Key paste karein', true); const e = await useKey(t); if (e) return UI.toast(e, true); keep(); UI.toast('License lag gaya'); },
    pair: async () => { const r = await UI.form('Key Maker jorein', [{ k: 'c', l: 'Public Code', t: 'area', req: 1 }]); if (!r) return; const m = r.c.replace(/\s/g, '').match(/ZKP1\.([\w-]{43}\.[\w-]{43})/); if (!m) return UI.toast('Public Code ghalat hai', true); db.testKey = m[1]; await checkLic(); await upd('Key Maker jur gaya'); },
    giveback: async () => {
      if (!(await UI.confirm('License wapas karein?', 'Is mobile par app band ho jaye gi. Pehle backup zaroor bhej lein.', 'Wapas karein', true))) return;
      const c = await Z.returnCode(db.lic, dev); db.released.push(L.p.i); db.lic = ''; db.lastReturn = c; await save(); await checkLic(); keep();
      if (await UI.sheetHtml(`<h2>Wapsi Code</h2><div class="mono" id="rc">${c}</div><p>Yeh code Zahi Tech ko bhejein, phir naye mobile ki key milegi.</p><button class="btn green" data-y>WhatsApp par bhejein</button><button class="btn line" data-x>Band karein</button>`)) Z.waText('03018820444', 'Zahi Order license wapas\nDukaan: ' + db.shop.name + '\nMobile: ' + db.shop.mobile + '\nWapsi Code: ' + c);
    },
    dobackup: doBackup, restore, glogin, dsync: () => sync(true),
    edpay: async () => { const p = db.shop.pay || {}, v = await UI.pick('Kis mein raqam mangwate hain?', [['JazzCash', 'JazzCash'], ['Easypaisa', 'Easypaisa'], ['Bank', 'Bank'], ...(p.no ? [['', 'Number hata dein']] : [])]); if (v == null) return; if (!v) { db.shop.pay = null; return upd(); } const r = await UI.form(v, [{ k: 'no', l: v === 'Bank' ? 'Account number' : 'Number', v: p.via === v ? p.no : db.shop.mobile, req: 1 }, { k: 'name', l: 'Account kis naam par hai', v: p.name || db.shop.owner }], 'Save karein', 'Baqaya wali receipt aur yaad dehani par yeh likha aaye ga.'); if (r) { db.shop.pay = { via: v, ...r }; await upd(); } },
    lang: async () => { const v = await UI.pick('Zaban', [['ro', 'Roman Urdu'], ['ur', 'اردو']]); if (v) { db.lang = v; setLang(); await upd(); } },
    share: async () => { const v = await UI.pick('Hisaab bhejein', [['pdf', 'PDF: ' + inPeriod()[1]], ['xlsx', 'Excel: poora hisaab']]); if (!v) return; const f = v === 'pdf' ? await pdf() : xlsx(); await Z.shareFile('zahi-order-hisaab-' + today() + '.' + v, f, 'Zahi Order hisaab'); },
  };

  const gate = async () => {
    if (!hide()) return true;
    const r = await UI.sheetHtml(`<h2>Hisaab ka PIN</h2><label class="fld">PIN<input type="password" id="gpin" inputmode="numeric" maxlength="4" autocomplete="off"></label><button class="btn green" data-y>Kholein</button><button class="btn plain sm" data-forgot>PIN bhool gaye</button><button class="btn plain sm" data-x>Band karein</button>`, (w) => [w.querySelector('#gpin').value, w.dataset.forgot]);
    if (!r) return false;
    if (r[1]) {
      const f = await UI.form('PIN hatayein', L.st === 'paid' ? [{ k: 'x', l: 'Apni license key dobara paste karein', t: 'area', req: 1 }] : [{ k: 'g', l: 'Registration wala Gmail', req: 1 }, { k: 'm', l: 'Registration wala mobile', t: 'tel', req: 1 }], 'PIN hatayein'); if (!f) return false;
      const good = L.st === 'paid' ? f.x.includes(db.lic) : f.g.toLowerCase() === db.shop.gmail && Z.intl(f.m) === Z.intl(db.shop.mobile);
      if (!good) { UI.toast('Yeh durust nahi', true); return false; } db.pin = null; await save(); UI.toast('PIN hat gaya'); return true;
    }
    if (!(await Z.unlock(db.pin, r[0]))) { UI.toast('PIN ghalat hai', true); return false; }
    unlocked = true; return true;
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) away = Date.now(); else if (db && db.pin && unlocked && Date.now() - away > 60000) { unlocked = false; UI.closeSheet(); draft = null; root('home'); } else if (view.n === 'home' && db && db.shop) keep(); });
  let busy = false;
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b || b.closest('.sheetwrap') || busy) return;
    const d = b.dataset;
    try {
      if (db.pin && !unlocked && (SECRET.has(d.root) || SECRET.has(d.go) || d.person || SACT.has(d.act))) { busy = true; if (!(await gate())) return; busy = false; }
      if (d.root) root(d.root); else if (d.go) go(d.go); else if (d.order) go('order', { id: d.order }); else if (d.person) go('person', { id: d.person });
      else if (d.act) { busy = d.act !== 'voice' && d.act !== 'back'; await A[d.act](d.v, b); }
    } catch (x) { console.error(x); UI.toast('Kuch ghalat hua, dobara koshish karein', true); } finally { busy = false; }
  });
  $app.addEventListener('input', (e) => {
    const b = e.target.dataset.b;
    if (b && draft) {
      setPath(b, e.target.type === 'checkbox' ? e.target.checked : e.target.value);
      const gm = b.match(/^items\.(\d+)\.g\.(t|m|r|gr)$/); if (gm) { const g = draft.items[+gm[1]].g, put = (k, x) => { g[k] = x; $app.querySelector(`[data-b="items.${gm[1]}.g.${k}"]`).value = x; }; if (gm[2] === 'gr') { const s = Sona.split(Sona.fromGram(g.gr)); for (const k of 'tmr') put(k, String(s[k] || '')); } else { const w = Sona.ratti(g); put('gr', w ? String(+Sona.gram(w).toFixed(3)) : ''); } }
      if (b === 'name') { const p = db.people.find((q) => q.kind === 'c' && q.mobile && q.name.toLowerCase() === e.target.value.trim().toLowerCase()), m = $app.querySelector('[data-b=mobile]'); if (p && !m.value) { m.value = p.mobile; draft.mobile = p.mobile; } }
      if (isNaap() && (b === 'name' || b === 'mobile')) { autoNaap(); draft.items.forEach((i, n) => { const x = document.getElementById('nb' + n); if (x) x.innerHTML = naapBox(i, n); }); }
      totals();
    }
    const sf = e.target.dataset.sf, sr = e.target.dataset.sr;
    if (sf || sr) { if (sr) view.a.r[sr] = e.target.value; else view.a[sf] = e.target.value; if (sf === 'name') { const p = db.people.find((q) => q.kind === 'c' && q.mobile && q.name.toLowerCase() === e.target.value.trim().toLowerCase()), m = $app.querySelector('[data-sf=mobile]'); if (p && !m.value) m.value = view.a.mobile = p.mobile; } document.getElementById('stot').innerHTML = sellTot(sellSum(view.a)); }
    if (e.target.id === 'q') { view.a.q = e.target.value; document.getElementById('res').innerHTML = V[view.n]().res; pics(); }
  });
  if (Z.P('App')) { Z.P('App').addListener('backButton', () => back()); Z.P('App').addListener('resume', async () => { sync(); await checkLic(); if (view.n === 'home') keep(); }); }

  dev = await Z.deviceCode('ZO'); await load();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (db.shop) { if (!db.bid) db.bid = uid(); await purge(); await save(); await checkLic(); setTimeout(() => sync(), 4000); } else view = { n: 'reg1', a: {} };
  setLang(); render();
})();

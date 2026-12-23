/* Zahi Order: order, laagat, munafa. Sab kuch mobile ke andar, bina internet ke. */
(async function () {
  'use strict';
  const { esc, num, money, dmy, iso, ic, UI, uid, kv, DAY } = Z;
  const CFG = window.CONFIG, TRIAL = 14, ST = ['Booked', 'Ban raha', 'Tayyar', 'Deliver'], NEXT = ['Banana shuru karein', 'Tayyar ho gaya', 'Deliver kar diya'];
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const blank = () => ({ v: 1, shop: null, seq: 100, orders: [], people: [], ledger: [], exp: [], mats: [], products: [], saved: { designs: [], extras: [], costs: [], fields: [] }, trial: 0, lic: '', released: [], seen: 0, shared: 0 });
  const $app = document.getElementById('app');
  let db, dev, L = { st: 'demo', left: TRIAL }, view = { n: 'home', a: {} }, hist = [], draft = null, more = {}, urls = [];

  // ---------- data ----------
  // Purane "save kiye design" ab products hain
  const migrate = () => {
    db.saved.designs.forEach((d) => { const { id, qty: q, costs: c, ...it } = d.item; db.products.push({ id: uid(), name: d.name, item: { ...it, name: it.name || d.name }, costs: d.costs || [], photos: [] }); });
    db.saved.designs = [];
  };
  const load = async () => {
    db = await kv.get('db');
    if (!db) { const t = await Z.loadAuto(); if (t) try { db = JSON.parse(t); } catch (e) { /* kharab copy */ } }
    db = Object.assign(blank(), db || {}); migrate();
  };
  let autoT;
  const save = async () => {
    db.seen = Math.max(db.seen, Date.now());
    try { await kv.set('db', db); } catch (e) { UI.toast('Save nahi hua! Mobile ki storage dekhein', true); throw e; }
    clearTimeout(autoT); autoT = setTimeout(() => Z.saveAuto(JSON.stringify(db)).catch(() => {}), 800);
  };
  const now = () => Math.max(Date.now(), db.seen); // ghari peeche karne se demo na barhe
  const today = () => iso(Date.now());
  const cat = () => CATS[db.shop.cat];
  const catName = () => (db.shop.cat === 'other' ? db.shop.catName : cat().name);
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
  const findPerson = (kind, name, mobile) => {
    const k = Z.intl(mobile), n = name.trim().toLowerCase();
    let p = db.people.find((q) => q.kind === kind && (k ? Z.intl(q.mobile) === k && q.name.toLowerCase() === n : q.name.toLowerCase() === n)) || (k && db.people.find((q) => q.kind === kind && !q.mobile && q.name.toLowerCase() === n));
    if (!p) db.people.push(p = { id: uid(), kind, name: name.trim(), mobile });
    if (mobile) p.mobile = mobile; return p;
  };
  const sizeTxt = (i) => { const s = [i.l, i.w, i.h].filter((v) => String(v || '').trim()); return s.length ? s.join(' x ') + ' ' + i.u : ''; };
  const itemSub = (i) => [sizeTxt(i), ...Object.entries(i.f || {}).filter(([, v]) => v).map(([k, v]) => k + ': ' + v), ...(i.acc || [])].filter(Boolean).join(', ');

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

  const itemCard = (d, i, n) => {
    const C = cat(), fl = [...C.fields, ...db.saved.fields];
    return `<section class="card"><div style="display:flex;justify-content:space-between;align-items:center"><h2>${d.items.length > 1 ? 'Cheez ' + (n + 1) : d.prod ? 'Product' : 'Kya banana hai?'}</h2>${d.items.length > 1 ? `<button class="ib neg" data-act="rmitem" data-v="${n}" aria-label="Cheez hatayein">${ic('x')}</button>` : ''}</div>
        ${!d.prod && db.products.length ? `<button class="btn blue sm" data-act="useprod" data-v="${n}">Mere products se chunein</button>${i.name ? '' : '<div class="sub" style="text-align:center">ya custom order neeche likhein</div>'}` : ''}
        ${C.items.length ? `<div class="chips">${C.items.map((x) => `<button class="chip" data-act="iname" data-n="${n}" data-v="${esc(x)}" aria-pressed="${i.name === x}">${esc(x)}</button>`).join('')}</div>` : ''}
        ${inp('Naam', `items.${n}.name`, i.name, 'placeholder="Upar se chunein ya khud likhein"')}
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) 82px;gap:7px;align-items:end">${inp('Lambai', `items.${n}.l`, i.l, NUM)}${inp('Chaurai', `items.${n}.w`, i.w, NUM)}${inp('Oonchai', `items.${n}.h`, i.h, NUM)}<label class="fld">Naap<select data-b="items.${n}.u" style="padding:8px 6px">${['ft', 'inch', 'cm'].map((u) => `<option ${u === i.u ? 'selected' : ''}>${u}</option>`).join('')}</select></label></div>
        ${d.prod ? '' : `<div class="two">${inp('Tadaad', 'items.' + n + '.qty', i.qty, NUM)}${inp('Rate (1 ka)', 'items.' + n + '.rate', i.rate, NUM)}</div>`}
        <button class="btn tint sm" data-act="more" data-v="${i.id}" aria-expanded="${!!more[i.id]}">${more[i.id] ? 'Tafseel band karein' : 'Mazeed tafseel'}</button>
        ${more[i.id] ? `<div class="two">${fl.map((k, m) => `${inp(k, `items.${n}.f.${k}`, i.f[k], C.opts[k] ? `list="o${n}-${m}"` : '')}${C.opts[k] ? `<datalist id="o${n}-${m}">${C.opts[k].map((v) => `<option value="${esc(v)}">`).join('')}</datalist>` : ''}`).join('').replace(/<\/label><datalist/g, '<datalist').replace(/<\/datalist>/g, '</datalist></label>')}</div>
          ${C.acc.length ? `<div class="sub">Sath ka saman</div><div class="chips">${C.acc.map((x) => `<button class="chip" data-act="acc" data-n="${n}" data-v="${esc(x)}" aria-pressed="${i.acc.includes(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
          <div class="two"><button class="btn line sm" data-act="addfield">+ Apna khana</button>${d.prod ? '' : `<button class="btn line sm" data-act="saveprod" data-v="${n}">Product bana lein</button>`}</div>` : ''}</section>`;
  };
  const lines = (k, a, f) => a.map((x, n) => `<div class="row"><span>${f(x)}</span><span style="display:flex;align-items:center"><span class="amt">${money(k === 'costs' ? num(x.qty) * num(x.rate) : x.amount)}</span><button class="ib neg" data-act="rmline" data-k="${k}" data-v="${n}" aria-label="Hatayein">${ic('x', 20)}</button></span></div>`).join('');
  const costLine = (c) => `<b>${esc(c.name)}</b><span class="sub" style="display:block">${num(c.qty)} x ${money(num(c.rate))}</span>`;

  const V = {
    reg1: () => `<main style="justify-content:center;min-height:100vh;background:var(--g);color:#fff;gap:18px">
      <div style="text-align:center">${ic('ord', 64)}<h1 style="font:700 54px/1 'Barlow Condensed',sans-serif;margin-top:8px">Zahi Order</h1><p style="font-size:18px;margin-top:6px">Banane walon ka hisaab: order, laagat, munafa</p></div>
      <div class="card" style="color:var(--k)"><h2>${TRIAL} din muft chalayein</h2>
      <label class="fld">Aap ka Gmail<input type="email" id="gmail" value="${esc(view.a.gmail || '')}" placeholder="naam@gmail.com" autocomplete="email"></label>
      <p class="note">License isi Gmail par banega, is liye apna sahi Gmail likhein.</p>
      <button class="btn green" data-act="reg1">Aage chalein</button><button class="btn plain sm" data-act="restore">Purana backup wapas layein</button></div>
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
      const soon = real().filter((o) => !o.cancel && o.st < 3 && o.date && o.date <= today()).sort((x, y) => (x.date < y.date ? -1 : 1));
      const old = db.orders.length && Date.now() - (db.shared || db.trial) > 3 * DAY, low = db.mats.filter((m) => m.low && m.qty <= m.low);
      return `<header style="background:var(--g);color:#fff;padding:calc(14px + var(--safe-area-inset-top,env(safe-area-inset-top,0px))) 14px 16px"><div style="display:flex;gap:12px;align-items:center">
        ${db.shop.logo ? `<img src="${esc(db.shop.logo)}" alt="" style="width:50px;height:50px;object-fit:contain;background:#fff;border-radius:12px">` : ''}
        <div style="flex:1;min-width:0"><h1 style="font:700 32px/1.05 'Barlow Condensed',sans-serif">${esc(db.shop.name)}</h1><div style="font-size:14px">${esc(catName())}</div></div>
        <button class="ib" style="background:var(--gd)" data-go="settings" aria-label="Settings">${ic('gear')}</button></div>
        ${L.st === 'paid' ? '' : `<button class="btn yellow sm" style="margin-top:12px;justify-content:space-between" data-go="license"><span>${L.st === 'demo' ? 'Demo: ' + L.left + ' din baqi' : 'License ki muddat khatam'}</span><u>License lagayein</u></button>`}</header>
      <main>${old ? '<button class="warn" data-go="backup">3 din se backup bahar nahi bheja. Abhi backup karein.</button>' : ''}
      <button class="btn blue" style="min-height:58px;font-size:20px" data-act="new">${ic('plus')} Naya order</button>
      <div class="two"><button class="card" style="border:0;text-align:left;gap:0" data-root="khata"><span class="sub">Lena hai</span><span class="pos" style="font:700 31px/1.1 'Barlow Condensed',sans-serif">Rs ${money(sum(b.lena, (x) => x[1]))}</span></button>
      <button class="card" style="border:0;text-align:left;gap:0" data-act="dena"><span class="sub">Dena hai</span><span class="neg" style="font:700 31px/1.1 'Barlow Condensed',sans-serif">Rs ${money(sum(b.dena, (x) => x[1]))}</span></button></div>
      <h2>Order kahan tak pohanche</h2><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px">${ST.map((s, i) => `<button class="s${i}" style="border:0;border-radius:14px;padding:9px 2px 10px" data-act="stage" data-v="${s}"><span style="font:700 33px/1 'Barlow Condensed',sans-serif;display:block">${c[i]}</span><span style="font-size:13px;font-weight:600">${s}</span></button>`).join('')}</div>
      <h2>Aaj ki delivery</h2><div class="list">${soon.map((o) => `<button class="row" data-order="${o.id}"><span><b>${esc(person(o.person).name)}</b><span class="sub" style="display:block">No ${o.no} · ${esc(o.items[0].name)}${o.date < today() ? ' · <span class="neg">' + dmy(o.date) + ' ko deni thi</span>' : ''}</span></span><span class="amt">Rs ${money(due(o))}<span class="sub" style="display:block">baqaya</span></span></button>`).join('') || none('Aaj koi delivery nahi')}</div>
      ${low.length ? `<button class="card" style="border:0;text-align:left" data-go="stock"><b class="neg">Maal kam hai</b><span class="sub">${low.map((m) => esc(m.name) + ' (' + m.qty + ' ' + esc(m.unit) + ')').join(', ')}</span></button>` : ''}
      <div class="three"><button class="btn line sm" data-act="exp" data-v="k">Kharcha</button><button class="btn line sm" data-act="exp" data-v="n">Nuqsan</button><button class="btn line sm" data-go="stock">Maal</button></div></main>${nav('home')}`;
    },

    orders: () => {
      const a = view.a; a.tab = a.tab || 'Chal rahe'; const q = (a.q || '').toLowerCase();
      const ok = { 'Chal rahe': (o) => !o.quote && !o.cancel && o.st < 3, Quotation: (o) => o.quote, Cancel: (o) => o.cancel, Sab: () => true };
      const f = ok[a.tab] || ((o) => !o.quote && !o.cancel && ST[o.st] === a.tab);
      const rows = db.orders.filter((o) => f(o) && (!q || [o.no, person(o.person).name, person(o.person).mobile, ...o.items.map((i) => i.name)].join(' ').toLowerCase().includes(q))).sort((x, y) => y.no - x.no);
      const list = rows.slice(0, a.max || 60).map((o) => `<section class="card" style="gap:9px"><button style="border:0;background:none;padding:0;text-align:left;display:flex;flex-direction:column;gap:8px" data-order="${o.id}">
        <span style="display:flex;justify-content:space-between;gap:10px;width:100%"><span><b style="font-size:18px;font-weight:700">${esc(person(o.person).name)}</b>${o.urgent ? ' <span class="neg" style="font-weight:700">Zaroori</span>' : ''}<span class="sub" style="display:block">No ${o.no} · ${qty(o)} ${esc(o.items[0].name)}${o.items.length > 1 ? ' +' + (o.items.length - 1) : ''}</span></span>${tag(o)}</span>
        <span style="display:flex;justify-content:space-between;width:100%;font-size:15px"><span>${o.st === 3 ? 'Deliver ' + dmy(o.delivered) : o.date ? 'Delivery ' + dmy(o.date) : 'Tareekh nahi'}</span><span>${o.quote ? 'Total' : 'Baqaya'} <b>${money(o.quote ? total(o) : due(o))}</b></span></span></button>
        ${!o.quote && !o.cancel && o.st < 3 ? `<button class="btn tint sm" data-act="next" data-v="${o.id}">${NEXT[o.st]}</button>` : ''}</section>`).join('');
      return { html: `${top('Orders', `<button class="ib" data-act="new" aria-label="Naya order">${ic('plus')}</button>`)}<main><input type="text" id="q" value="${esc(a.q || '')}" placeholder="Naam, number ya cheez dhoondein" aria-label="Dhoondein">
        <div class="chips">${['Chal rahe', ...ST, 'Quotation', 'Cancel', 'Sab'].map((t) => `<button class="chip" data-act="tab" data-v="${t}" aria-pressed="${t === a.tab}">${t}</button>`).join('')}</div><div id="res" style="display:flex;flex-direction:column;gap:12px">`, res: (list || none('Yahan koi order nahi')) + (rows.length > (a.max || 60) ? '<button class="btn line" data-act="morerows">Aur dikhayein</button>' : ''), end: `</div></main>${nav('orders')}` };
    },

    form: () => {
      const d = draft;
      const it = d.items.map((i, n) => itemCard(d, i, n)).join('');
      const auto = d.items.map((i, n) => (i.costs && i.costs.length ? `<div class="row"><span><b>${esc(i.name)}</b> <span class="sub">product se</span><span class="sub" style="display:block">${num(i.qty)} x ${money(lines$(i.costs))}</span></span><span style="display:flex;align-items:center"><span class="amt">${money(lines$(i.costs) * num(i.qty))}</span><button class="ib neg" data-act="rmauto" data-v="${n}" aria-label="Product ki laagat hatayein">${ic('x', 20)}</button></span></div>` : '')).join('');
      return `${top(d.id ? (d.quote ? 'Quotation ' : 'Order ') + d.no : 'Naya order')}<main>
        <section class="card"><div class="two">${inp('Customer ka naam', 'name', d.name, 'list="ppl"')}${inp('Mobile', 'mobile', d.mobile, 'type="tel"')}</div><datalist id="ppl">${db.people.filter((p) => p.kind === 'c').map((p) => `<option value="${esc(p.name)}">`).join('')}</datalist></section>
        ${it}<button class="btn line" data-act="additem">+ Aik aur cheez</button>
        <section class="card" style="gap:4px"><h2>Mazeed raqam ya baat</h2>${lines('extras', d.extras, (e) => `<b>${esc(e.name)}</b>`)}<button class="btn tint sm" style="margin-top:8px" data-act="addextra">+ Cheez add karein</button></section>
        <section class="card" style="gap:4px"><h2>Laagat <span class="sub">(sirf aap ko dikhegi)</span></h2><div id="auto">${auto}</div>${lines('costs', d.costs, costLine)}<button class="btn tint sm" style="margin-top:8px" data-act="addcost">${auto ? '+ Extra kharcha add karein' : '+ Kharcha add karein'}</button></section>
        <section class="card"><div class="two">${inp('Delivery kiraya', 'kiraya', d.kiraya, NUM)}${inp('Riayat (discount)', 'discount', d.discount, NUM)}${d.id && !d.quote ? '' : inp('Advance mila', 'adv', d.adv, NUM)}${inp('Delivery tareekh', 'date', d.date, 'type="date"')}${inp('Karigar', 'worker', d.worker)}</div>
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
        <section class="card"><div style="display:flex;justify-content:space-between;gap:10px"><div><b style="font-size:20px;font-weight:700">${esc(p.name)}</b><div class="sub">${esc(p.mobile)}</div></div>${tag(o)}</div>
        ${o.quote ? '<button class="btn green" data-act="confirmquote">Customer maan gaya, order banayein</button>' : !o.cancel && o.st < 3 ? `<button class="btn green" data-act="next" data-v="${o.id}">${NEXT[o.st]}</button>` : ''}
        <button class="btn yellow" data-act="receipt">${o.quote ? 'Quotation' : 'Receipt'} WhatsApp par bhejein</button></section>
        <div class="list">${o.items.map((i) => `<div class="row"><span><b>${esc(i.name)}</b><span class="sub" style="display:block">${num(i.qty)} x ${money(num(i.rate))}${itemSub(i) ? '<br>' + esc(itemSub(i)) : ''}</span></span><span class="amt">${money(num(i.qty) * num(i.rate))}</span></div>`).join('')}
        ${o.extras.map((e) => `<div class="row"><b>${esc(e.name)}</b><span class="amt">${e.amount ? money(e.amount) : ''}</span></div>`).join('')}${num(o.kiraya) ? `<div class="row"><b>Delivery kiraya</b><span class="amt">${money(num(o.kiraya))}</span></div>` : ''}${num(o.discount) ? `<div class="row"><b>Riayat</b><span class="amt">-${money(num(o.discount))}</span></div>` : ''}
        <div class="row"><b>Total</b><span class="amt">${money(t)}</span></div></div>
        ${o.quote ? '' : `<section class="card"><div style="display:flex;justify-content:space-between;align-items:end"><span class="sub">Baqaya</span><span class="big ${due(o) > 0 ? 'neg' : 'pos'}">Rs ${money(due(o))}</span></div>
        ${o.pays.map((x) => `<div class="row" style="padding:6px 0"><span>${esc(x.note || 'Wasooli')} <span class="sub">${dmy(x.date)}</span></span><span style="display:flex;align-items:center"><span class="amt">${money(x.amount)}</span><button class="ib neg" data-act="rmpay" data-v="${x.id}" aria-label="Raqam hatayein">${ic('x', 18)}</button></span></div>`).join('')}
        <div class="two"><button class="btn blue sm" data-act="pay">Wasooli likhein</button><button class="btn line sm" data-act="remind">Yaad dehani</button></div></section>`}
        <section class="card" style="gap:4px"><h2>Laagat aur munafa <span class="sub">(sirf aap ko)</span></h2>${o.items.filter((i) => lines$(i.costs)).map((i) => `<div class="row"><span>${esc(i.name)} <span class="sub">${num(i.qty)} x ${money(lines$(i.costs))}</span></span><span class="amt">${money(lines$(i.costs) * num(i.qty))}</span></div>`).join('')}${o.costs.map((c) => `<div class="row"><span>${esc(c.name)} <span class="sub">${num(c.qty)} x ${money(num(c.rate))}</span></span><span class="amt">${money(num(c.qty) * num(c.rate))}</span></div>`).join('')}
        <div class="row"><b>Is order ka munafa</b><span class="amt ${pf < 0 ? 'neg' : 'pos'}">${cost(o) ? money(pf) : 'Laagat likhein'}</span></div></section>
        <section class="card" style="gap:6px"><div class="sub">Book: ${dmy(o.made)}${o.date ? ' · Delivery: ' + dmy(o.date) : ''}${o.delivered ? ' · Deliver hua: ' + dmy(o.delivered) : ''}</div>${o.worker ? `<div>Karigar: <b>${esc(o.worker)}</b></div>` : ''}${o.note ? `<div style="white-space:pre-line">${esc(o.note)}</div>` : ''}${media(o)}</section>
        <div class="two">${!o.quote && !o.cancel && o.st > 0 ? '<button class="btn line sm" data-act="prev">Aik qadam wapas</button>' : ''}${o.quote || o.cancel ? '<button class="btn line sm neg" data-act="delorder">Delete karein</button>' : '<button class="btn line sm neg" data-act="cancel">Order cancel</button>'}</div></main>`;
    },

    products: () => {
      const q = (view.a.q || '').toLowerCase(), l = db.products.filter((p) => !q || (p.name + ' ' + p.item.name).toLowerCase().includes(q)).sort((x, y) => x.name.localeCompare(y.name));
      const res = l.map((p) => { const c = lines$(p.costs), m = num(p.item.rate) - c; return `<section class="card" style="gap:10px"><button style="border:0;background:none;padding:0;text-align:left;display:flex;gap:12px;width:100%" data-act="editprod" data-v="${p.id}">${p.photos[0] ? `<img data-img="${p.photos[0]}" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:12px;background:var(--l);flex:none">` : ''}<span style="flex:1;min-width:0"><b style="font-size:18px;font-weight:700">${esc(p.name)}</b><span class="sub" style="display:block">${esc([sizeTxt(p.item), p.item.f.Rang].filter(Boolean).join(' · '))}</span></span><span class="amt" style="font-size:18px">${money(num(p.item.rate))}</span></button>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span style="font-size:15px">${c ? `Laagat ${money(c)} · <b class="${m < 0 ? 'neg' : 'pos'}">Munafa ${money(m)}</b>` : '<span class="neg">Laagat nahi likhi</span>'}</span><button class="btn tint sm" style="width:auto" data-act="orderprod" data-v="${p.id}">Order banayein</button></div></section>`; }).join('');
      return { html: `${top('Products', `<button class="ib" data-act="newprod" aria-label="Naya product">${ic('plus')}</button>`)}<main><button class="btn blue" data-act="newprod">+ Naya product</button>${db.products.length > 5 ? `<input type="text" id="q" value="${esc(view.a.q || '')}" placeholder="Product dhoondein" aria-label="Dhoondein">` : ''}<div id="res" style="display:flex;flex-direction:column;gap:12px">`, res: res || none(q ? 'Is naam ka product nahi' : 'Jo cheez baar baar banti hai, us ka product bana lein. Laagat ek dafa likhein, phir har order mein khud aaye gi.'), end: `</div></main>${nav('products')}` };
    },
    pform: () => { const d = draft; return `${top(d.id ? 'Product badlein' : 'Naya product')}<main>
        <section class="card">${inp('Product ka naam (aap ki pehchaan ke liye)', 'name', d.name, 'placeholder="Jaise: Murghi pinjra 4 khanay"')}<button class="btn line sm" data-act="photo">${ic('cam')} Tasveer</button>${media(d, true)}</section>
        ${itemCard(d, d.items[0], 0)}
        <section class="card" style="gap:4px"><h2>1 product ki laagat</h2>${lines('costs', d.costs, costLine)}<button class="btn tint sm" style="margin-top:8px" data-act="addcost">+ Kharcha add karein</button></section>
        <section class="card">${inp('Bechne ka rate (1 ka)', 'items.0.rate', d.items[0].rate, NUM)}<button class="btn line sm" data-act="percent">Munafa % se rate nikalein</button></section>
        <section class="card" style="background:var(--k);color:#fff;gap:6px;font-size:17px" id="tot"></section>
        <button class="btn green" data-act="storeprod">Product save karein</button>${d.id ? '<button class="btn line sm neg" data-act="delprod">Product delete karein</button>' : ''}</main>`; },

    khata: () => {
      const a = view.a, b = book(), l = a.dena ? b.dena : b.lena;
      return `${top('Khata')}<main><div class="two"><button class="btn ${a.dena ? 'line' : 'green'} sm" data-act="ktab" data-v="" aria-pressed="${!a.dena}">Lena hai</button><button class="btn ${a.dena ? 'green' : 'line'} sm" data-act="ktab" data-v="1" aria-pressed="${!!a.dena}">Dena hai</button></div>
        <div><div class="sub">${a.dena ? 'Kul dena' : 'Kul lena'}</div><div class="big ${a.dena ? 'neg' : 'pos'}">Rs ${money(sum(l, (x) => x[1]))}</div></div>
        <div class="list">${l.map(([p, m]) => `<button class="row" data-person="${p.id}"><span><b>${esc(p.name)}</b><span class="sub" style="display:block">${esc(p.mobile || (p.kind === 's' ? 'Supplier' : 'Customer'))}</span></span><span class="amt">${money(m)}</span></button>`).join('') || none('Sab hisaab clear hai')}</div>
        <button class="btn blue" data-act="addperson">+ Naya khata</button><button class="btn line" data-go="people">Sab customer aur supplier</button></main>${nav('khata')}`;
    },
    people: () => `${top('Customer aur supplier')}<main><div class="list">${db.people.slice().sort((a, b) => a.name.localeCompare(b.name)).map((p) => `<button class="row" data-person="${p.id}"><span><b>${esc(p.name)}</b><span class="sub" style="display:block">${p.kind === 's' ? 'Supplier' : 'Customer'}${p.mobile ? ' · ' + esc(p.mobile) : ''}</span></span><span class="amt">${balance(p) ? money(Math.abs(balance(p))) : 'Clear'}</span></button>`).join('') || none('Abhi koi nahi')}</div></main>`,
    person: () => {
      const p = person(view.a.id), b = Math.round(balance(p)), s = p.kind === 's', lena = s ? b < 0 : b > 0;
      const os = real().filter((o) => o.person === p.id && !(o.cancel && !paid(o))).sort((x, y) => y.no - x.no), ls = db.ledger.filter((l) => l.person === p.id).sort((x, y) => (x.date < y.date ? 1 : -1));
      return `${top(p.name, `<button class="ib" data-act="editperson" aria-label="Badlein">${ic('other')}</button>`)}<main><section class="card"><div><div class="sub">${!b ? 'Hisaab' : lena ? 'In se lena hai' : 'In ko dena hai'}${p.mobile ? ' · ' + esc(p.mobile) : ''}</div><div class="big ${lena || !b ? 'pos' : 'neg'}">${b ? 'Rs ' + money(Math.abs(b)) : 'Clear'}</div></div>
        <div class="two"><button class="btn blue sm" data-act="ledger" data-v="-1">${s ? 'Raqam di' : 'Raqam mili'}</button><button class="btn line sm" data-act="ledger" data-v="1">${s ? 'Udhaar maal liya' : 'Udhaar diya'}</button></div>
        ${!s && b > 0 ? '<button class="btn yellow sm" data-act="remindp">Yaad dehani bhejein</button>' : ''}</section>
        ${os.length ? `<h2>Orders</h2><div class="list">${os.map((o) => `<button class="row" data-order="${o.id}"><span><b>No ${o.no}</b><span class="sub" style="display:block">${esc(o.items[0].name)} · ${o.cancel ? 'Cancel' : ST[o.st]}</span></span><span class="amt">${due(o) ? money(due(o)) : 'Clear'}</span></button>`).join('')}</div>` : ''}
        ${ls.length ? `<h2>Len den</h2><div class="list">${ls.map((l) => `<div class="row"><span><b>${esc(l.note || (l.amount < 0 ? (s ? 'Raqam di' : 'Raqam mili') : s ? 'Udhaar maal' : 'Udhaar'))}</b><span class="sub" style="display:block">${dmy(l.date)}</span></span><span style="display:flex;align-items:center"><span class="amt ${l.amount < 0 ? 'pos' : 'neg'}">${l.amount < 0 ? '-' : '+'}${money(Math.abs(l.amount))}</span><button class="ib neg" data-act="rmledger" data-v="${l.id}" aria-label="Hatayein">${ic('x', 18)}</button></span></div>`).join('')}</div>` : ''}</main>`;
    },

    exp: () => {
      const a = view.a, k = a.k || 'k', m = a.m || today().slice(0, 7), l = db.exp.filter((e) => e.kind === k && e.date.startsWith(m)).sort((x, y) => (x.date < y.date ? 1 : -1));
      return `${top('Kharcha aur nuqsan')}<main><div class="two"><button class="btn ${k === 'k' ? 'green' : 'line'} sm" data-act="etab" data-v="k" aria-pressed="${k === 'k'}">Kharcha</button><button class="btn ${k === 'n' ? 'green' : 'line'} sm" data-act="etab" data-v="n" aria-pressed="${k === 'n'}">Nuqsan</button></div>${monthBar(m)}
        <div class="big ${k === 'n' ? 'neg' : ''}">Rs ${money(sum(l, (e) => e.amount))}</div><button class="btn blue" data-act="addexp" data-v="${k}">+ Naya ${k === 'k' ? 'kharcha' : 'nuqsan'}</button>
        <div class="list">${l.map((e) => `<div class="row"><span><b>${esc(e.name)}</b><span class="sub" style="display:block">${dmy(e.date)}</span></span><span style="display:flex;align-items:center"><span class="amt">${money(e.amount)}</span><button class="ib neg" data-act="rmexp" data-v="${e.id}" aria-label="Hatayein">${ic('x', 18)}</button></span></div>`).join('') || none('Is mahine kuch nahi likha')}</div></main>`;
    },
    report: () => {
      const a = view.a, m = a.m || today().slice(0, 7), r = report((d) => (a.day ? d === today() : d.startsWith(m))), w = Math.max(r.sale, r.lag + r.kh + r.nq, 1);
      const leg = (c, l, v, cl = '') => `<div class="row"><span style="display:flex;gap:11px;align-items:center"><span aria-hidden="true" style="width:16px;height:16px;border-radius:5px;background:${c}"></span>${l}</span><span class="amt ${cl}">${money(v)}</span></div>`;
      return `${top('Munafa report')}<main><div class="two"><button class="btn ${a.day ? 'line' : 'green'} sm" data-act="rtab" data-v="" aria-pressed="${!a.day}">Mahana</button><button class="btn ${a.day ? 'green' : 'line'} sm" data-act="rtab" data-v="1" aria-pressed="${!!a.day}">Aaj</button></div>${a.day ? '' : monthBar(m)}
        <section class="card" style="background:var(--k);color:#fff;gap:2px"><span>${r.net < 0 ? 'Nuqsan mein' : 'Net profit'}</span><span style="font:700 58px/1 'Barlow Condensed',sans-serif;color:${r.net < 0 ? '#FFB4AB' : 'var(--y)'}">Rs ${money(r.net)}</span><span style="font-size:15px">${r.n} order deliver hue</span></section>
        <div><div style="display:flex;justify-content:space-between;font-weight:700;font-size:18px"><span>Sale</span><span>${money(r.sale)}</span></div><div aria-hidden="true" style="margin-top:8px;display:flex;gap:3px;height:32px;border-radius:10px;overflow:hidden;background:var(--l)">${[[r.lag, 'var(--b)'], [r.kh, 'var(--o)'], [r.nq, 'var(--r)'], [Math.max(0, r.net), 'var(--y)']].filter((x) => x[0] > 0).map((x) => `<div style="width:${x[0] / w * 100}%;background:${x[1]}"></div>`).join('')}</div></div>
        <div class="list">${leg('var(--b)', 'Laagat (maal aur mazdoori)', r.lag)}${leg('var(--o)', 'Kharcha', r.kh)}${leg('var(--r)', 'Damage aur nuqsan', r.nq)}${leg('var(--y)', 'Net profit', r.net, r.net < 0 ? 'neg' : '')}</div>
        ${r.noCost ? `<div class="warn">${r.noCost} order ki laagat nahi likhi, is liye munafa zyada nazar aa raha hai.</div>` : ''}
        <p class="note">Sirf deliver hue order sale mein ginay jate hain. Advance aur delivery kiraya munafa mein shamil nahi.</p><button class="btn line" data-act="exp" data-v="k">Kharcha aur nuqsan dekhein</button></main>${nav('report')}`;
    },
    stock: () => `${top('Maal (stock)')}<main><button class="btn blue" data-act="addmat">+ Naya maal</button><div class="list">${db.mats.map((m) => `<div class="row"><button style="border:0;background:none;padding:0;text-align:left;flex:1" data-act="editmat" data-v="${m.id}"><b>${esc(m.name)}</b><span class="sub" style="display:block">Rate ${money(m.rate)}${m.low && m.qty <= m.low ? ' · <span class="neg">Kam hai</span>' : ''}</span></button><span style="display:flex;align-items:center;gap:6px"><button class="ib tint" data-act="mat" data-s="-1" data-v="${m.id}" aria-label="${esc(m.name)} nikala">−</button><span class="amt" style="min-width:58px;text-align:center">${m.qty} ${esc(m.unit)}</span><button class="ib tint" data-act="mat" data-s="1" data-v="${m.id}" aria-label="${esc(m.name)} aya">+</button></span></div>`).join('') || none('Jaali, pipe, lakri, jo maal rakhte hain yahan likhein')}</div><p class="note">Maal ke naam aur rate laagat likhte waqt khud aa jayenge.</p></main>`,

    settings: () => { const s = db.shop, lk = L.st === 'paid'; return `${top('Settings')}<main>
      <div class="list"><button class="row" data-act="edshop" ${lk ? 'disabled' : ''}><span class="sub">Karobar ka naam${lk ? ' (lock)' : ''}</span><b>${esc(s.name)}</b></button><button class="row" data-act="edcat"><span class="sub">Kaam${db.orders.length || lk ? ' (lock)' : ''}</span><b>${esc(catName())}</b></button>
      <button class="row" data-act="edinfo"><span class="sub">Mobile</span><b>${esc(s.mobile)}</b></button><button class="row" data-act="edinfo"><span class="sub">Pata</span><b>${esc(s.address || 'Likhein')}</b></button><button class="row" data-act="edgmail" ${lk ? 'disabled' : ''}><span class="sub">Gmail${lk ? ' (lock)' : ''}</span><b>${esc(s.gmail)}</b></button><button class="row" data-act="logo"><span class="sub">Logo</span><b>${s.logo ? 'Badlein' : 'Lagayein'}</b></button></div>
      <div class="list"><button class="row" data-go="license"><span><b>License</b></span><span class="amt ${L.st === 'end' ? 'neg' : 'pos'}">${L.st === 'paid' ? (L.p.x ? dmy(L.p.x) + ' tak' : 'Lifetime') : L.st === 'demo' ? 'Demo ' + L.left + ' din' : 'Khatam'}</span></button>
      <button class="row" data-go="backup"><span><b>Backup</b></span><span class="amt">${db.shared ? dmy(iso(db.shared)) : 'Abhi nahi hua'}</span></button><button class="row" data-go="saved"><span><b>Save ki hui cheezein</b></span><span class="amt">${db.saved.extras.length + db.saved.costs.length + db.saved.fields.length}</span></button></div>
      <button class="btn line" data-act="help">Zahi Tech se madad</button><p class="note" style="text-align:center">Zahi Order ${esc(CFG.VERSION)}${CFG.TEST ? ' · TEST' : ''}<br>Zahi Tech · 0301-8820444</p></main>`; },
    saved: () => `${top('Save ki hui cheezein')}<main>${[['fields', 'Apne khanay'], ['extras', 'Mazeed cheezein'], ['costs', 'Laagat ki cheezein']].map(([k, t]) => `<h2>${t}</h2><div class="list">${db.saved[k].map((x, i) => `<div class="row"><b>${esc(x.name || x)}</b><button class="ib neg" data-act="rmsaved" data-k="${k}" data-v="${i}" aria-label="Hatayein">${ic('x', 20)}</button></div>`).join('') || none('Kuch nahi')}</div>`).join('')}</main>`,
    license: () => `${top('License')}<main>${L.st === 'paid' ? `<section class="card" style="background:var(--g);color:#fff;gap:4px"><span style="font-size:23px;font-weight:700">Licensed</span><span>${L.p.x ? dmy(L.p.x) + ' tak' : 'Lifetime'}. Sirf is mobile aur is Gmail par.</span></section>`
      : `<section class="card" style="background:var(--y);gap:4px"><span style="font-size:22px;font-weight:700">${L.st === 'demo' ? 'Demo: ' + L.left + ' din baqi' : 'Muddat khatam'}</span><span>${L.st === 'demo' ? 'Demo mein sab kuch chalta hai.' : 'Purana hisaab, khata aur wasooli chalti rahegi. Naya order license ke baad banega.'}</span></section>`}
      <section class="card"><div><div class="sub">Aap ka Device Code</div><div class="mono">${dev}</div></div>
      ${L.st === 'paid' ? '' : `<button class="btn blue" data-act="reqwa">Zahi Tech ko WhatsApp karein</button><button class="btn line sm" data-act="reqcopy">Message copy karein</button>`}</section>
      <section class="card"><label class="fld">License key<textarea id="key" rows="3" placeholder="Zahi Tech ka bheja hua message yahan paste karein"></textarea></label><button class="btn green" data-act="usekey">License lagayein</button></section>
      ${CFG.TEST && !CFG.PUBLIC_KEY ? `<section class="card"><h2>Sirf test ke liye</h2><p class="note">${db.testKey ? 'Key Maker jura hua hai.' : 'Pehle Key Maker ka Public Code yahan jorein.'}</p><button class="btn line sm" data-act="pair">Key Maker jorein</button></section>` : ''}
      ${L.st === 'paid' ? '<button class="btn line neg" data-act="giveback">License wapas karein (mobile badalna hai)</button>' : ''}</main>`,
    backup: () => `${top('Backup')}<main><section class="card"><div><div class="sub">Aakhri backup</div><div class="mono">${db.shared ? dmy(iso(db.shared)) : 'Abhi nahi hua'}</div></div><p class="note">Button dabayein aur <b>Drive</b> chunein, taake file aap ke Gmail mein mehfooz ho. Har 3 din baad karein.</p><button class="btn green" data-act="dobackup">Abhi backup bhejein</button></section>
      <section class="card"><h2>Backup wapas layein</h2><p class="note">Is mobile ka maujooda hisaab hat kar backup wala aa jaye ga.</p><button class="btn line" data-act="restore">Backup file chunein</button></section></main>`,
  };
  const monthBar = (m) => { const [y, n] = m.split('-').map(Number); return `<div style="display:flex;align-items:center;justify-content:space-between"><button class="ib tint" data-act="month" data-v="-1" aria-label="Pichla mahina">${ic('back')}</button><b style="font-size:18px">${MON[n - 1]} ${y}</b><button class="ib tint" data-act="month" data-v="1" aria-label="Agla mahina" style="transform:scaleX(-1)">${ic('back')}</button></div>`; };
  const media = (o, ed) => `${o.photos.length ? `<div class="three">${o.photos.map((id) => `<div style="position:relative"><button style="border:0;padding:0;width:100%;background:none" data-act="zoom" data-v="${id}" aria-label="Tasveer kholein"><img data-img="${id}" alt="Order ki tasveer" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px;background:var(--l)"></button>${ed ? `<button class="ib red" style="position:absolute;right:4px;top:4px" data-act="rmphoto" data-v="${id}" aria-label="Tasveer hatayein">${ic('x', 18)}</button>` : ''}</div>`).join('')}</div>` : ''}${o.voice ? `<div style="display:flex;align-items:center;gap:6px"><audio controls data-aud="${o.voice}" style="flex:1;min-width:0"></audio>${ed ? `<button class="ib neg" data-act="rmvoice" aria-label="Awaaz hatayein">${ic('x')}</button>` : ''}</div>` : ''}`;

  const render = () => {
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
    if (draft.prod) {
      const c = lines$(draft.costs), rt = num(draft.items[0].rate), m = rt - c;
      document.getElementById('tot').innerHTML = `<div style="display:flex;justify-content:space-between"><span>Laagat</span><b>${money(c)}</b></div><div style="display:flex;justify-content:space-between"><span>Rate</span><b>${money(rt)}</b></div><div style="display:flex;justify-content:space-between;align-items:center"><span>Munafa${c && rt ? ' (' + Math.round(m / c * 100) + '%)' : ''}</span><span style="font:700 36px/1 'Barlow Condensed',sans-serif;color:${m < 0 ? '#FFB4AB' : 'var(--y)'}">Rs ${money(m)}</span></div>`;
      return;
    }
    const au = document.getElementById('auto'); if (au) au.querySelectorAll('.row').forEach((e) => { const x = draft.items[+e.querySelector('button').dataset.v]; e.querySelector('.sub[style]').textContent = num(x.qty) + ' x ' + money(lines$(x.costs)); e.querySelector('.amt').textContent = money(lines$(x.costs) * num(x.qty)); });
    const d = draft, i = itemsAmt(d), t = i + num(d.kiraya), c = cost(d), pd = d.id && !d.quote ? paid(d) : num(d.adv);
    document.getElementById('tot').innerHTML = `<div style="display:flex;justify-content:space-between"><span>Total</span><b>${money(t)}</b></div><div style="display:flex;justify-content:space-between"><span>Mila</span><b>${money(pd)}</b></div><div style="display:flex;justify-content:space-between;align-items:center"><span>Baqaya</span><span id="baq" style="font:700 36px/1 'Barlow Condensed',sans-serif;color:var(--y)">Rs ${money(t - pd)}</span></div>${c ? `<div style="display:flex;justify-content:space-between;font-size:15px"><span>Laagat ${money(c)} · munafa (sirf aap ko)</span><b id="mun">${money(i - c)}</b></div>` : ''}`;
  };

  // ---------- order form ----------
  const newItem = (x = {}) => ({ id: uid(), name: '', l: '', w: '', h: '', u: 'ft', qty: '1', rate: '', f: {}, acc: [], costs: [], ...JSON.parse(JSON.stringify(x)) });
  const fromProd = (p) => ({ ...newItem(p.item), costs: JSON.parse(JSON.stringify(p.costs)), pid: p.id, qty: '1' }); // laagat ki copy, taake purane order na badlein
  const openProd = (p) => { more = {}; draft = p ? { prod: true, id: p.id, name: p.name, items: [newItem(p.item)], costs: JSON.parse(JSON.stringify(p.costs)), photos: [...p.photos], voice: '' } : { prod: true, name: '', items: [newItem()], costs: [], photos: [], voice: '' }; go('pform'); };
  const canWrite = () => { if (L.st !== 'end') return true; UI.toast('Muddat khatam. Naya order license ke baad banega', true); go('license'); return false; };
  const startNew = (p) => { if (!canWrite()) return; more = {}; draft = { name: '', mobile: '', items: [p ? fromProd(p) : newItem()], extras: [], costs: [], pays: [], kiraya: '', discount: '', adv: '', date: iso(Date.now() + 7 * DAY), worker: '', urgent: false, note: '', photos: [], voice: '' }; go('form'); };
  const setPath = (p, v) => { let o = draft; const a = p.split('.'), k = a[0] === 'items' ? (a[2] === 'f' ? ['items', a[1], 'f', a.slice(3).join('.')] : a) : a; k.slice(0, -1).forEach((x) => { o = o[x]; }); o[k[k.length - 1]] = v; draft.touched = true; };
  const saveOrder = async (quote) => {
    const d = draft;
    if (!d.name.trim()) return UI.toast('Customer ka naam likhein', true);
    if (d.items.some((i) => !i.name.trim())) return UI.toast('Cheez ka naam likhein', true);
    if (d.items.some((i) => num(i.qty) <= 0)) return UI.toast('Tadaad likhein', true);
    if (itemsAmt(d) < 0) return UI.toast('Riayat total se zyada hai', true);
    const fresh = !d.id, wasQuote = d.quote;
    if (fresh && !canWrite()) return;
    const p = findPerson('c', d.name, d.mobile), { name, mobile, adv, touched, ...o } = d;
    o.person = p.id; o.quote = quote;
    if (fresh) { o.id = uid(); o.no = ++db.seq; o.st = 0; o.made = today(); }
    if (fresh || wasQuote) { if (!quote && num(adv)) o.pays = [{ id: uid(), amount: num(adv), date: today(), note: 'Advance' }]; if (quote) o.adv = adv; if (!quote) o.made = today(); }
    const i = db.orders.findIndex((x) => x.id === o.id);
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
    const p = person(o.person), lines = o.items.map((i) => ({ t: i.name + (sizeTxt(i) ? ' ' + sizeTxt(i) : ''), s: `${num(i.qty)} x ${money(num(i.rate))}` + (i.f.Rang || i.acc.length ? ' · ' + [i.f.Rang, ...i.acc].filter(Boolean).join(', ') : ''), a: num(i.qty) * num(i.rate) }));
    o.extras.forEach((e) => lines.push({ t: e.name, a: e.amount }));
    if (num(o.kiraya)) lines.push({ t: 'Delivery kiraya', a: num(o.kiraya) });
    if (num(o.discount)) lines.push({ t: 'Riayat', a: -num(o.discount) });
    const blob = await drawReceipt({ shop: db.shop, cage: db.shop.cat === 'pinjra', noLabel: o.quote ? 'Quotation' : 'Order No', no: o.no, date: o.st === 3 ? o.delivered : o.made, name: p.name, lines, total: total(o), paid: o.quote ? num(o.adv) : paid(o), paidLabel: o.quote ? 'Advance' : o.pays.length > 1 ? 'Kul mila' : 'Advance mila', baqaya: o.quote ? total(o) - num(o.adv) : due(o), foot: o.cancel ? ['Order', 'Cancel'] : o.st === 3 ? ['Deliver ho gaya', dmy(o.delivered)] : o.date ? ['Delivery ki tareekh', dmy(o.date)] : null });
    const u = URL.createObjectURL(blob);
    if (await Z.UI.sheetHtml(`<h2>Receipt tayyar hai</h2><img src="${u}" alt="Receipt" style="width:100%;border-radius:12px"><button class="btn yellow" data-y>WhatsApp par bhejein</button><button class="btn plain" data-x>Band karein</button>`)) await Z.shareFile('receipt-' + o.no + '.png', blob, 'Receipt ' + o.no, p.mobile || '');
    URL.revokeObjectURL(u);
  };
  UI.sheetHtml = (h) => new Promise((ok) => {
    const w = document.createElement('div'); w.className = 'sheetwrap'; w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${h}</div>`;
    const open = UI.sheetOpen, close = UI.closeSheet, end = (v) => { UI.sheetOpen = open; UI.closeSheet = close; w.remove(); ok(v); };
    UI.sheetOpen = () => true; UI.closeSheet = () => end(false);
    w.onclick = (e) => { if (e.target === w || e.target.closest('[data-x]')) end(false); else if (e.target.closest('[data-y]')) end(true); };
    document.body.append(w); w.querySelector('button').focus();
  });
  const remind = async (p, amt, no) => {
    if (!p.mobile) return UI.toast('Is customer ka mobile number likhein', true);
    const t = `Assalam o Alaikum ${p.name},\n${db.shop.name} ki taraf se yaad dehani.\n${no ? 'Order No: ' + no + '\n' : ''}Baqaya: Rs ${money(amt)}\nShukriya\n${db.shop.mobile}`;
    const how = await UI.pick('Kaise bhejein?', [['wa', 'WhatsApp'], ['sms', 'SMS']]);
    if (how === 'wa') Z.waText(p.mobile, t); else if (how) location.href = 'sms:+' + Z.intl(p.mobile) + '?body=' + encodeURIComponent(t);
  };

  // ---------- backup ----------
  const doBackup = async () => {
    const m = {}; for (const o of [...db.orders, ...db.products]) for (const id of [...o.photos, o.voice].filter(Boolean)) { const b = await kv.get('m:' + id); if (b) m[id] = await Z.toB64(b); }
    const blob = new Blob([JSON.stringify({ zahi: 'order', v: 1, at: Date.now(), db, media: m })], { type: 'application/json' });
    if (await Z.shareFile('zahi-order-' + today() + '.json', blob, 'Zahi Order backup')) { db.shared = Date.now(); await save(); keep(); UI.toast('Backup file bhej di'); }
  };
  const restore = async () => {
    const t = await Z.readFile('.json,application/json,text/plain,application/octet-stream', true); if (!t) return;
    let b; try { b = JSON.parse(t); } catch (e) { /* neeche */ }
    if (!b || b.zahi !== 'order' || !b.db || !b.db.shop) return UI.toast('Yeh Zahi Order ki backup file nahi', true);
    if (!(await UI.confirm(b.db.shop.name, `${b.db.orders.length} order, ${dmy(iso(b.at))} ka backup. Wapas layein?`, 'Wapas layein'))) return;
    const { trial, released, lic, testKey } = db;
    for (const [id, u] of Object.entries(b.media || {})) await kv.set('m:' + id, await (await fetch(u)).blob());
    db = Object.assign(blank(), b.db); migrate();
    db.trial = trial ? Math.min(trial, db.trial || trial) : db.trial; db.released = [...new Set([...released, ...db.released])]; db.seen = Date.now();
    if (lic) db.lic = lic; if (testKey) db.testKey = testKey;
    await save(); await checkLic(); root('home'); UI.toast('Hisaab wapas aa gaya');
  };

  // ---------- buttons ----------
  const cur = () => db.orders.find((o) => o.id === view.a.id);
  const upd = async (msg) => { await save(); keep(); if (msg) UI.toast(msg); };
  const remember = (k, o) => { const a = db.saved[k], i = a.findIndex((x) => (x.name || x) === (o.name || o)); if (i < 0) a.push(o); else a[i] = o; };
  const matForm = (m = {}) => UI.form(m.id ? 'Maal badlein' : 'Naya maal', [{ k: 'name', l: 'Naam', v: m.name, req: 1 }, { k: 'unit', l: 'Naap (ft, kg, adad)', v: m.unit || 'ft' }, { k: 'qty', l: 'Kitna hai', v: m.qty, t: 'num' }, { k: 'rate', l: 'Rate', v: m.rate, t: 'num' }, { k: 'low', l: 'Kitna reh jaye to warning', v: m.low, t: 'num' }]);
  const pickProd = (l) => UI.pick('Product chunein', l.map((p) => [p.id, p.name + ' · Rs ' + money(num(p.item.rate))]));
  // maal ka rate badle to products ki laagat bhi badle
  const syncRate = async (name, rate) => {
    const hit = db.products.filter((p) => p.costs.some((c) => c.name === name && num(c.rate) !== rate)); if (!hit.length || !rate) return;
    if (await UI.confirm(name + ' ka rate badal gaya', hit.length + ' product ki laagat bhi naye rate se kar dein? Purane order nahi badlenge.', 'Haan, badal dein')) { hit.forEach((p) => p.costs.forEach((c) => { if (c.name === name) c.rate = rate; })); await save(); UI.toast(hit.length + ' product ki laagat badal gayi'); }
  };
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
      if (!db.trial) db.trial = Date.now();
      await save(); await checkLic(); root('home');
    },
    new: () => startNew(), newprod: () => openProd(), editprod: (v) => openProd(db.products.find((p) => p.id === v)), orderprod: (v) => startNew(db.products.find((p) => p.id === v)),
    dena: () => { root('khata'); view.a.dena = 1; render(); }, stage: (v) => { root('orders'); view.a.tab = v; render(); }, exp: (v) => go('exp', { k: v }),
    tab: (v) => { view.a.tab = v; view.a.max = 0; keep(); }, morerows: () => { view.a.max = (view.a.max || 60) + 60; keep(); },
    ktab: (v) => { view.a.dena = v; keep(); }, etab: (v) => { view.a.k = v; keep(); }, rtab: (v) => { view.a.day = v; keep(); },
    month: (v) => { const [y, m] = (view.a.m || today().slice(0, 7)).split('-').map(Number); view.a.m = iso(new Date(y, m - 1 + +v, 1)).slice(0, 7); keep(); },
    next: async (v) => {
      const o = db.orders.find((x) => x.id === v);
      if (o.st === 2) {
        const b = due(o), r = await UI.form('Deliver kar diya?', [{ k: 'got', l: 'Abhi kitni raqam mili', v: b > 0 ? b : '', t: 'num' }, { k: 'date', l: 'Tareekh', v: today(), t: 'date' }], 'Deliver', b > 0 ? 'Baqaya Rs ' + money(b) + '. Kuch na mila ho to 0 likhein.' : '');
        if (!r) return; if (r.got) o.pays.push({ id: uid(), amount: r.got, date: r.date || today(), note: 'Delivery par' }); o.delivered = r.date || today();
      }
      o.st++; await upd(o.st === 3 ? 'Deliver ho gaya' : ST[o.st]);
    },
    prev: async () => { const o = cur(); if (o.st === 3) o.delivered = ''; o.st--; await upd('Wapas: ' + ST[o.st]); },
    additem: () => { draft.items.push(newItem()); draft.touched = true; keep(); }, rmitem: (v) => { draft.items.splice(+v, 1); keep(); },
    iname: (v, e) => { draft.items[+e.dataset.n].name = v; draft.touched = true; keep(); },
    acc: (v, e) => { const a = draft.items[+e.dataset.n].acc, i = a.indexOf(v); if (i < 0) a.push(v); else a.splice(i, 1); draft.touched = true; keep(); },
    more: (v) => { more[v] = !more[v]; keep(); },
    addfield: async () => { const r = await UI.form('Apna khana', [{ k: 'name', l: 'Khanay ka naam', req: 1, ph: 'Jaise: Taalay ka number' }]); if (r) { if (!cat().fields.includes(r.name)) remember('fields', r.name); await upd(); } },
    saveprod: async (v) => {
      const i = draft.items[+v]; if (!i.name.trim()) return UI.toast('Pehle cheez ka naam likhein', true);
      const q = num(i.qty) || 1, one = draft.items.length === 1, c = [...(i.costs || []), ...(one ? draft.costs.map((x) => ({ ...x, qty: +(num(x.qty) / q).toFixed(3) })) : [])];
      const r = await UI.form('Product bana lein', [{ k: 'name', l: 'Product ka naam', v: i.name + (sizeTxt(i) ? ' ' + sizeTxt(i) : ''), req: 1 }], 'Save karein', c.length ? '1 ki laagat Rs ' + money(lines$(c)) + ' sath save hogi.' : 'Laagat baad mein Products mein likh sakte hain.'); if (!r) return;
      const { id, qty: qq, costs: cc, pid, ...it } = i; db.products.push({ id: uid(), name: r.name, item: JSON.parse(JSON.stringify(it)), costs: JSON.parse(JSON.stringify(c)), photos: [] }); await save(); UI.toast('Product ban gaya'); keep();
    },
    useprod: async (v) => {
      const l = db.products.slice().sort((x, y) => x.name.localeCompare(y.name));
      const id = await pickProd(l); if (!id) return; const n = +v, old = draft.items[n], it = fromProd(l.find((p) => p.id === id)); it.id = old.id; if (num(old.qty) > 1) it.qty = old.qty; draft.items[n] = it; draft.touched = true; keep();
    },
    rmauto: (v) => { draft.items[+v].costs = []; draft.touched = true; keep(); },
    percent: async () => { const c = lines$(draft.costs); if (!c) return UI.toast('Pehle laagat likhein', true); const r = await UI.form('Munafa % se rate', [{ k: 'p', l: 'Laagat par kitna % munafa', t: 'num', req: 1, v: 40 }], 'Rate lagayein', 'Laagat Rs ' + money(c)); if (!r) return; draft.items[0].rate = String(Math.ceil(c * (1 + r.p / 100) / 10) * 10); draft.touched = true; keep(); },
    storeprod: async () => {
      const d = draft, i = d.items[0]; if (!i.name.trim()) return UI.toast('Cheez ka naam likhein', true); if (!num(i.rate)) return UI.toast('Bechne ka rate likhein', true);
      const { id, qty: qq, costs: cc, ...it } = i, p = { id: d.id || uid(), name: d.name.trim() || i.name + (sizeTxt(i) ? ' ' + sizeTxt(i) : ''), item: it, costs: d.costs, photos: d.photos };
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
    rmpay: async (v) => { if (await UI.confirm('Yeh raqam hatayein?', '', 'Hatayein', true)) { const o = cur(); o.pays = o.pays.filter((p) => p.id !== v); await upd(); } },
    remind: () => { const o = cur(); return due(o) > 0 ? remind(person(o.person), due(o), o.no) : UI.toast('Koi baqaya nahi'); }, remindp: () => { const p = person(view.a.id); return remind(p, balance(p)); },
    cancel: async () => { const o = cur(), a = paid(o); if (await UI.confirm('Order cancel karein?', a ? 'Mila hua Rs ' + money(a) + ' khatay mein "dena hai" ban jaye ga.' : '', 'Cancel karein', true)) { o.cancel = true; await upd('Order cancel'); } },
    delorder: async () => { const o = cur(); if (!o.quote && paid(o)) return UI.toast('Pehle mili hui raqam ka hisaab clear karein', true); if (await UI.confirm('Hamesha ke liye delete karein?', '', 'Delete', true)) { db.orders = db.orders.filter((x) => x !== o); for (const m of [...o.photos, o.voice].filter(Boolean)) await kv.del('m:' + m); await save(); back(); } },
    addperson: async () => { const k = await UI.pick('Kis ka khata?', [['c', 'Customer (is se lena hota hai)'], ['s', 'Supplier (is ko dena hota hai)']]); if (!k) return; const r = await UI.form(k === 'c' ? 'Naya customer' : 'Naya supplier', [{ k: 'name', l: 'Naam', req: 1 }, { k: 'mobile', l: 'Mobile', t: 'tel' }, { k: 'old', l: 'Purana baqaya (agar hai)', t: 'num' }]); if (!r) return; const p = findPerson(k, r.name, r.mobile); if (r.old) db.ledger.push({ id: uid(), person: p.id, amount: r.old, date: today(), note: 'Purana baqaya' }); await save(); go('person', { id: p.id }); },
    editperson: async () => { const p = person(view.a.id), r = await UI.form('Badlein', [{ k: 'name', l: 'Naam', v: p.name, req: 1 }, { k: 'mobile', l: 'Mobile', v: p.mobile, t: 'tel' }]); if (r) { Object.assign(p, r); await upd(); } },
    ledger: async (v) => { const r = await UI.form(+v < 0 ? 'Raqam likhein' : 'Udhaar likhein', [{ k: 'amount', l: 'Raqam', t: 'num', req: 1 }, { k: 'date', l: 'Tareekh', v: today(), t: 'date' }, { k: 'note', l: 'Note' }]); if (r) { db.ledger.push({ id: uid(), person: view.a.id, amount: r.amount * +v, date: r.date || today(), note: r.note }); await upd('Likh diya'); } },
    rmledger: async (v) => { if (await UI.confirm('Yeh hisaab hatayein?', '', 'Hatayein', true)) { db.ledger = db.ledger.filter((x) => x.id !== v); await upd(); } },
    addexp: async (v) => { const r = await UI.form(v === 'k' ? 'Naya kharcha' : 'Naya nuqsan', [{ k: 'name', l: v === 'k' ? 'Kis cheez ka' : 'Kya nuqsan hua', req: 1, list: [...new Set([...db.exp.filter((e) => e.kind === v).map((e) => e.name), ...(v === 'k' ? ['Bijli', 'Dukaan ka kiraya', 'Petrol', 'Chai pani'] : ['Maal kharab', 'Toot kar wapas aya'])])] }, { k: 'amount', l: 'Raqam', t: 'num', req: 1 }, { k: 'date', l: 'Tareekh', v: today(), t: 'date' }]); if (r) { const e = { id: uid(), kind: v, name: r.name, amount: r.amount, date: r.date || today() }; db.exp.push(e); view.a.m = e.date.slice(0, 7); await upd('Likh diya'); } },
    rmexp: async (v) => { if (await UI.confirm('Hatayein?', '', 'Hatayein', true)) { db.exp = db.exp.filter((x) => x.id !== v); await upd(); } },
    addmat: async () => { const r = await matForm(); if (r) { db.mats.push({ id: uid(), ...r }); await upd(); } }, editmat: async (v) => { const m = db.mats.find((x) => x.id === v), r = await matForm(m); if (r) { Object.assign(m, r); await upd(); await syncRate(m.name, m.rate); } },
    mat: async (v, e) => { const m = db.mats.find((x) => x.id === v), s = +e.dataset.s, r = await UI.form(m.name + (s > 0 ? ' aya' : ' nikala'), [{ k: 'q', l: 'Kitna (' + m.unit + ')', t: 'num', req: 1 }]); if (r) { m.qty = +(m.qty + s * r.q).toFixed(3); await upd(); } },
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
    dobackup: doBackup, restore,
  };

  let busy = false;
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b || b.closest('.sheetwrap') || busy) return;
    const d = b.dataset;
    try {
      if (d.root) root(d.root); else if (d.go) go(d.go); else if (d.order) go('order', { id: d.order }); else if (d.person) go('person', { id: d.person });
      else if (d.act) { busy = d.act !== 'voice' && d.act !== 'back'; await A[d.act](d.v, b); }
    } catch (x) { console.error(x); UI.toast('Kuch ghalat hua, dobara koshish karein', true); } finally { busy = false; }
  });
  $app.addEventListener('input', (e) => {
    const b = e.target.dataset.b;
    if (b && draft) {
      setPath(b, e.target.type === 'checkbox' ? e.target.checked : e.target.value);
      if (b === 'name') { const p = db.people.find((q) => q.kind === 'c' && q.mobile && q.name.toLowerCase() === e.target.value.trim().toLowerCase()), m = $app.querySelector('[data-b=mobile]'); if (p && !m.value) { m.value = p.mobile; draft.mobile = p.mobile; } }
      totals();
    }
    if (e.target.id === 'q') { view.a.q = e.target.value; document.getElementById('res').innerHTML = V[view.n]().res; pics(); }
  });
  if (Z.P('App')) { Z.P('App').addListener('backButton', () => back()); Z.P('App').addListener('resume', async () => { await checkLic(); if (view.n === 'home') keep(); }); }

  dev = await Z.deviceCode('ZO'); await load();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (db.shop) { await save(); await checkLic(); } else view = { n: 'reg1', a: {} };
  render();
})();

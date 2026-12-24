/* Dono apps ka mushtarka code: crypto, storage, UI helpers. Koi bundler nahi. */
(function () {
  'use strict';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const DAY = 86400000;

  // ---------- encoding ----------
  const b64u = (buf) => {
    const b = new Uint8Array(buf); let s = '';
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const A32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // I, O, 0, 1 nahi, taake parhne mein ghalti na ho
  const sha = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
  const code = async (s, n) => Array.from((await sha(s)).slice(0, n)).map((b) => A32[b & 31]).join('');
  const dash = (s) => s.match(/.{1,4}/g).join('-');
  const uid = () => Date.now().toString(36) + b64u(crypto.getRandomValues(new Uint8Array(5)));

  // ---------- license signature: ECDSA P-256 ----------
  const EC = { name: 'ECDSA', namedCurve: 'P-256' }, SG = { name: 'ECDSA', hash: 'SHA-256' };
  const genKeys = async () => {
    const k = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']);
    const priv = await crypto.subtle.exportKey('jwk', k.privateKey);
    return { priv, pub: priv.x + '.' + priv.y };
  };
  const sign = async (priv, text) => {
    const k = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: priv.x, y: priv.y, d: priv.d }, EC, false, ['sign']);
    return b64u(await crypto.subtle.sign(SG, k, enc.encode(text)));
  };
  const verify = async (pub, text, sig) => {
    try {
      const [x, y] = pub.split('.');
      const k = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x, y }, EC, false, ['verify']);
      return await crypto.subtle.verify(SG, k, unb64u(sig), enc.encode(text));
    } catch (e) { return false; }
  };
  const makeKey = async (priv, payload) => {
    const body = 'ZO1.' + b64u(enc.encode(JSON.stringify(payload)));
    return body + '.' + (await sign(priv, body));
  };
  const readKey = async (pub, text) => {
    const re = /ZO1\.[\w-]+\.[\w-]+/, m = (text || '').match(re) || (text || '').replace(/\s+/g, '').match(re);
    if (!m) return null;
    const i = m[0].lastIndexOf('.');
    if (!(await verify(pub, m[0].slice(0, i), m[0].slice(i + 1)))) return null;
    try { return { key: m[0], p: JSON.parse(dec.decode(unb64u(m[0].split('.')[1]))) }; } catch (e) { return null; }
  };
  // License wapsi ka saboot: sirf wohi bana sakta hai jis ke paas asal key ho
  const returnCode = async (key, device) => dash(await code('wapsi|' + key + '|' + device, 8));

  // ---------- password se band file ----------
  const passKey = async (pass, salt, iter) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter },
    await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const lock = async (obj, pass, iter = 310000) => {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await passKey(pass, salt, iter), enc.encode(JSON.stringify(obj)));
    return { z: 1, iter, salt: b64u(salt), iv: b64u(iv), d: b64u(d) };
  };
  const unlock = async (box, pass) => {
    try {
      const k = await passKey(pass, unb64u(box.salt), box.iter);
      return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(box.iv) }, k, unb64u(box.d))));
    } catch (e) { return null; }
  };

  // ---------- storage (IndexedDB) ----------
  let idb;
  const open = () => idb || (idb = new Promise((ok, no) => {
    const r = indexedDB.open('zahi', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  }));
  const tx = async (mode, fn) => {
    const d = await open();
    return new Promise((ok, no) => {
      const t = d.transaction('kv', mode), q = fn(t.objectStore('kv'));
      t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error);
    });
  };
  const kv = {
    get: (k) => tx('readonly', (s) => s.get(k)), set: (k, v) => tx('readwrite', (s) => s.put(v, k)),
    del: (k) => tx('readwrite', (s) => s.delete(k)), clear: () => tx('readwrite', (s) => s.clear()),
  };

  // ---------- mobile ke plugins ----------
  const P = (n) => { const C = window.Capacitor; return C && C.isNativePlatform && C.isNativePlatform() && C.Plugins ? C.Plugins[n] : null; };
  const deviceId = async () => {
    if (P('Device')) return (await P('Device').getId()).identifier;
    let id = localStorage.getItem('zdev');
    if (!id) localStorage.setItem('zdev', id = uid());
    return id;
  };
  const deviceCode = async (pre) => pre + '-' + dash(await code('device|' + (await deviceId()), 12));
  const download = (name, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); };
  const toB64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
  // File bahar bhejna. true = bheji gayi / share khula, false = user ne band kar diya
  const shareFile = async (name, blob, title, phone) => {
    const fs = P('Filesystem');
    if (!fs) { download(name, blob); return true; }
    const uri = (await fs.writeFile({ path: name, data: (await toB64(blob)).split(',')[1], directory: 'CACHE' })).uri;
    const wa = P('WaShare');
    if (phone !== undefined && wa) {
      const apps = (await wa.installed()).apps || [];
      let app = apps[0];
      if (apps.length > 1) app = await UI.pick('Kis se bhejein?', apps.map((a) => [a, a === 'com.whatsapp' ? 'WhatsApp' : 'WhatsApp Business']));
      if (apps.length && !app) return false;
      if (app) { try { await wa.send({ uri, phone: intl(phone), app, mime: blob.type }); return true; } catch (e) { /* aam share par jayein */ } }
    }
    try { await P('Share').share({ title, files: [uri] }); return true; } catch (e) { return false; }
  };
  const saveAuto = async (text) => { const fs = P('Filesystem'); if (fs) await fs.writeFile({ path: 'auto.json', data: text, directory: 'DATA', encoding: 'utf8' }); };
  const loadAuto = async () => { const fs = P('Filesystem'); if (!fs) return null; try { return (await fs.readFile({ path: 'auto.json', directory: 'DATA', encoding: 'utf8' })).data; } catch (e) { return null; } };

  // ---------- chhote helpers ----------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => { const n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
  const money = (n) => (Math.round(n) || 0).toLocaleString('en-US');
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (t) => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const dmy = (s) => (s ? s.split('-').reverse().join('-') : '');
  const digits = (s) => String(s || '').replace(/\D/g, '');
  const intl = (s) => { const d = digits(s); return d.startsWith('0092') ? d.slice(2) : d.startsWith('92') ? d : d.startsWith('0') ? '92' + d.slice(1) : d ? '92' + d : ''; };
  const waText = (phone, text) => window.open('https://wa.me/' + intl(phone) + '?text=' + encodeURIComponent(text), '_blank');
  const copy = async (t) => {
    try { await navigator.clipboard.writeText(t); } catch (e) {
      const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove();
    }
    UI.toast('Copy ho gaya');
  };
  const readFile = (accept, asText, capture) => new Promise((ok) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept; if (capture) i.capture = 'environment';
    i.style.display = 'none'; document.body.append(i);
    i.onchange = async () => { const f = i.files[0]; i.remove(); ok(f ? (asText ? await f.text() : f) : null); };
    i.oncancel = () => { i.remove(); ok(null); };
    i.click();
  });
  const shrink = async (file, max, type = 'image/jpeg') => {
    const im = await createImageBitmap(file), k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL(type, 0.8);
  };

  // ---------- icons ----------
  const IC = {
    home: '<path d="M4 11l8-7 8 7v9H4z"/>', ord: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    khata: '<path d="M6 3h13v18H6z"/><path d="M10 8h5M10 12h5M3 7h3M3 17h3"/>', rep: '<path d="M4 20h16M7 20v-7M12 20V6M17 20v-10"/>',
    gear: '<circle cx="12" cy="12" r="3.5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2"/>',
    back: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
    cage: '<path d="M5 20V11a7 7 0 0 1 14 0v9z"/><path d="M9 20V6M15 20V6M12 4V2"/>', weld: '<path d="M4 4v16M20 4v16M4 8h16M4 16h16M9 4v16M15 4v16"/>',
    furn: '<path d="M5 11V6h14v5M3 11h18v6H3zM5 17v3M19 17v3"/>', other: '<path d="M14 6l4 4L8 20H4v-4z"/><path d="M12 8l4 4"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', cam: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>',
    cut: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.8L20 18M8.5 16.2L20 6"/>', ring: '<circle cx="12" cy="15" r="6.5"/><path d="M9 3h6l2 3-5 3.5L7 6z"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
  };
  const ic = (n, s = 24) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;

  // ---------- UI: sheet, toast ----------
  let closeSheet = null;
  const sheet = (html, on) => new Promise((ok) => {
    if (closeSheet) closeSheet(null);
    const back = document.activeElement, w = document.createElement('div');
    w.className = 'sheetwrap'; w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
    const done = (v) => { if (closeSheet !== done) return; closeSheet = null; w.remove(); if (back && back.focus) back.focus(); ok(v); };
    closeSheet = done;
    w.addEventListener('click', (e) => { if (e.target === w || e.target.closest('[data-x]')) return done(null); if (on) on(e, w, done); });
    document.body.append(w);
    const f = w.querySelector('input:not([type=checkbox]):not(.sfil),textarea,button'); if (f) f.focus();
  });
  // lambi list mein talash
  document.addEventListener('input', (e) => { if (!e.target.classList || !e.target.classList.contains('sfil')) return; const q = e.target.value.trim().toLowerCase(); e.target.closest('.sheet').querySelectorAll('[data-v]').forEach((b) => { b.style.display = b.textContent.toLowerCase().includes(q) ? '' : 'none'; }); });
  const UI = {
    toast(t, bad) {
      document.querySelectorAll('.toast').forEach((x) => x.remove());
      const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : ''); d.setAttribute('role', 'status'); d.textContent = t;
      document.body.append(d); setTimeout(() => d.remove(), 3200);
    },
    confirm: (t, sub, yes = 'Haan', danger) => sheet(`<h2>${esc(t)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}<div class="two"><button class="btn line" data-x>Nahi</button><button class="btn ${danger ? 'red' : 'green'}" data-y>${esc(yes)}</button></div>`,
      (e, w, d) => e.target.closest('[data-y]') && d(true)),
    pick: (t, list) => sheet(`<h2>${esc(t)}</h2>${list.length > 8 ? '<input type="text" class="sfil" placeholder="Naam se dhoondein" aria-label="Naam se dhoondein">' : ''}${list.map(([v, l]) => `<button class="btn line" data-v="${esc(v)}">${esc(l)}</button>`).join('')}<button class="btn plain" data-x>Band karein</button>`,
      (e, w, d) => { const b = e.target.closest('[data-v]'); if (b) d(b.dataset.v); }),
    // fields: [{k,l,v,t:'num'|'date'|'tel'|'password'|'check'|'area'|'text', req, list, ph}]
    form: (t, fields, okText = 'Save karein', sub, del, two) => sheet(`<h2>${esc(t)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}${two ? `<div class="two" style="align-items:end">${fields.map(field).join('')}</div>` : fields.map(field).join('')}<div class="two"><button class="btn line" data-x>Band karein</button><button class="btn green" data-ok>${esc(okText)}</button></div>${del ? `<button class="btn plain neg" data-del>${esc(del)}</button>` : ''}`,
      (e, w, d) => {
        if (e.target.closest('[data-del]')) return d({ del: true });
        if (!e.target.closest('[data-ok]')) return;
        const o = {};
        for (const f of fields) {
          const el = w.querySelector(`[data-f="${f.k}"]`);
          o[f.k] = f.t === 'check' ? el.checked : f.t === 'num' ? num(el.value) : el.value.trim();
          if (f.req && !o[f.k]) { el.focus(); el.classList.add('err'); return UI.toast(f.l + ' likhein', true); }
        }
        d(o);
      }),
    sheetOpen: () => !!closeSheet, closeSheet: () => closeSheet && closeSheet(null),
  };
  const field = (f) => {
    if (f.t === 'check') return `<label class="chk"><input type="checkbox" data-f="${f.k}" ${f.v ? 'checked' : ''}>${esc(f.l)}</label>`;
    const type = f.t === 'date' ? 'date' : f.t === 'tel' ? 'tel' : f.t === 'password' ? 'password' : 'text', id = 'dl' + f.k;
    if (f.t === 'area') return `<label class="fld">${esc(f.l)}<textarea rows="3" data-f="${f.k}" placeholder="${esc(f.ph)}">${esc(f.v)}</textarea></label>`;
    return `<label class="fld">${esc(f.l)}<input type="${type}" ${f.t === 'num' || f.t === 'dec' ? 'inputmode="decimal"' : ''} data-f="${f.k}" value="${esc(f.v)}" placeholder="${esc(f.ph)}" ${f.list ? `list="${id}"` : ''} autocomplete="off"></label>${f.list ? `<datalist id="${id}">${f.list.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>` : ''}`;
  };

  window.Z = { DAY, enc, dec, b64u, unb64u, code, dash, uid, genKeys, sign, verify, makeKey, readKey, returnCode, lock, unlock, kv, P, deviceCode, toB64, shareFile, saveAuto, loadAuto, esc, num, money, iso, dmy, digits, intl, waText, copy, readFile, shrink, ic, UI, sha };
})();

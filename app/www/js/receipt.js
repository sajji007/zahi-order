/* Receipt ki tasveer. Lambai cheezon ke hisaab se khud barhti hai. */
(function () {
  const { money, dmy } = Z;
  const G = '#0B6B4F', B = '#1747C9', Y = '#FFC83D', O = '#F26A1B', T = '#E3F3EB', K = '#14213D', M = '#4A556E';
  const F = (w, s) => `${w} ${s}px Outfit, sans-serif`, BC = (s) => `700 ${s}px "Barlow Condensed", sans-serif`;
  const L = 40, W = 560, PX = 36; // safaid card ki jagah
  const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

  // d: {shop, cage, noLabel, no, date, name, lines:[{t,s,a}], total, paid, baqaya, paidLabel, foot:[label, value], discount}
  window.drawReceipt = async (d) => {
    await Promise.all([document.fonts.load(F(700, 30)), document.fonts.load(BC(60))]);
    const logo = d.shop.logo ? await img(d.shop.logo) : null;
    const c = document.createElement('canvas'), x = c.getContext('2d');
    const wrap = (t, font, w) => {
      x.font = font; const out = []; let cur = '';
      for (let word of String(t).split(/\s+/)) {
        while (x.measureText(word).width > w) { let n = word.length; while (x.measureText(word.slice(0, n)).width > w) n--; if (cur) { out.push(cur); cur = ''; } out.push(word.slice(0, n)); word = word.slice(n); }
        const nx = cur ? cur + ' ' + word : word;
        if (x.measureText(nx).width > w) { out.push(cur); cur = word; } else cur = nx;
      }
      if (cur) out.push(cur); return out;
    };
    const paint = (H) => {
      let y;
      const R = L + W - PX, X = L + PX;
      const text = (t, px, py, font, col, al = 'left', max) => {
        x.fillStyle = col; x.textAlign = al; x.font = font;
        if (max) { let s = parseFloat(font.match(/(\d+)px/)[1]); while (x.measureText(t).width > max && s > 19) { s--; x.font = font.replace(/\d+px/, s + 'px'); } if (x.measureText(t).width > max) { while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1); t = t.trimEnd() + '…'; } }
        x.fillText(t, px, py);
      };
      const box = (bx, by, w, h, r, col) => { x.fillStyle = col; x.beginPath(); x.roundRect(bx, by, w, h, r); x.fill(); };
      x.fillStyle = G; x.fillRect(0, 0, 640, H);
      x.save();
      if (d.cage) {
        x.strokeStyle = Y; x.lineWidth = 9; x.beginPath(); x.arc(320, 58, 23, 0, 7); x.stroke(); box(312, 78, 16, 18, 0, Y);
        const top = 94, mid = top + 190;
        x.beginPath(); x.moveTo(L, mid); x.ellipse(320, mid, 280, 190, 0, Math.PI, 0); x.lineTo(L + W, H - 104);
        x.arcTo(L + W, H - 76, L + W - 28, H - 76, 28); x.lineTo(L + 28, H - 76); x.arcTo(L, H - 76, L, H - 104, 28); x.closePath(); x.clip();
        x.fillStyle = '#fff'; x.fillRect(L, 0, W, H);
        x.strokeStyle = O; x.lineWidth = 6;
        for (const e of [-210, -140, -70, 0, 70, 140, 210]) { x.beginPath(); x.moveTo(320, top); x.bezierCurveTo(320 + e * 0.9, top + 14, 320 + e, top + 110, 320 + e, top + 182); x.stroke(); }
        y = top + 180;
      } else {
        x.beginPath(); x.roundRect(L, 36, W, H - 112, 28); x.clip(); x.fillStyle = '#fff'; x.fillRect(L, 0, W, H); y = 36;
      }
      // naam ki patti
      const nm = wrap(d.shop.name, BC(58), W - 56).slice(0, 3), ad = wrap([d.shop.mobile, d.shop.address].filter(Boolean).join(' · '), F(400, 24), W - 56).slice(0, 2);
      const lg = logo ? 96 : 0, hh = 26 + lg + nm.length * 58 + ad.length * 30 + 16;
      x.fillStyle = B; x.fillRect(L, y, W, hh);
      if (logo) {
        x.save(); x.beginPath(); x.arc(320, y + 60, 42, 0, 7); x.fillStyle = '#fff'; x.fill(); x.clip();
        const k = Math.min(84 / logo.width, 84 / logo.height); x.drawImage(logo, 320 - logo.width * k / 2, y + 60 - logo.height * k / 2, logo.width * k, logo.height * k); x.restore();
      }
      let yy = y + 20 + lg;
      nm.forEach((t) => text(t, 320, yy += 52, BC(58), '#fff', 'center'));
      yy += 6; ad.forEach((t) => text(t, 320, yy += 29, F(400, 24), '#fff', 'center'));
      y += hh;
      // customer ki patti
      x.fillStyle = T; x.fillRect(L, y, W, 100);
      [['Customer', d.name, X, 'left', 215], [d.noLabel, d.no, 350, 'center', 110], ['Tareekh', dmy(d.date), R, 'right', 160]].forEach(([l, v, px, al, mw]) => { text(l, px, y + 38, F(400, 21), '#3B5A4E', al, mw); text(String(v), px, y + 72, F(700, 28), K, al, mw); });
      y += 100 + 48;
      text('Cheez', X, y, F(600, 22), B); text('Raqam', R, y, F(600, 22), B, 'right'); y += 14;
      const rule = () => { x.fillStyle = '#DCE9E3'; x.fillRect(X, y, W - 2 * PX, 2); };
      for (const l of d.lines) {
        rule(); y += 10;
        const t = wrap(l.t, F(600, 27), 340), s = l.s ? wrap(l.s, F(400, 22), 350) : [];
        text(money(l.a), R, y + 30, F(600, 27), K, 'right');
        t.forEach((q) => text(q, X, y += 31, F(600, 27), K)); s.forEach((q) => text(q, X, y += 27, F(400, 22), M));
        y += 16;
      }
      // kati hui line
      y += 8;
      x.fillStyle = G; for (const px of [L, L + W]) { x.beginPath(); x.arc(px, y + 8, 18, 0, 7); x.fill(); }
      x.fillStyle = '#8FB8A7'; for (let px = L + 34; px < L + W - 28; px += 11) { x.beginPath(); x.arc(px, y + 8, 2.4, 0, 7); x.fill(); }
      y += 62;
      text('Total', X, y, F(700, 31), K); text('Rs ' + money(d.total), R, y, F(700, 31), K, 'right'); y += 22;
      const w = W - 2 * PX, part = d.total > 0 ? Math.max(0, Math.min(1, d.paid / d.total)) : 1;
      x.save(); x.beginPath(); x.roundRect(X, y, w, 20, 10); x.clip(); x.fillStyle = Y; x.fillRect(X, y, w, 20); x.fillStyle = G; x.fillRect(X, y, w * part, 20); x.restore();
      y += 38;
      box(X, y, 192, 104, 16, G); text(d.paidLabel, X + 18, y + 38, F(400, 22), '#fff', 'left', 156); text(money(d.paid), X + 18, y + 80, F(700, 37), '#fff', 'left', 156);
      box(X + 206, y, w - 206, 104, 16, Y);
      const clear = d.baqaya === 0, adv = d.baqaya < 0;
      text(adv ? 'Aap ka zyada jama' : 'Baqaya', X + 226, y + 38, F(600, 22), K); text(clear ? 'Clear' : 'Rs ' + money(Math.abs(d.baqaya)), X + 226, y + 84, F(800, 45), K, 'left', w - 246);
      y += 104 + 28;
      if (d.pay) { x.fillStyle = T; x.beginPath(); x.roundRect(X, y - 10, w, 78, 16); x.fill(); text(d.pay.via + (d.pay.name ? ' · ' + d.pay.name : ''), X + 18, y + 20, F(400, 21), '#3B5A4E', 'left', w - 36); text(d.pay.no, X + 18, y + 54, F(700, 30), K, 'left', w - 36); y += 92; }
      x.fillStyle = B; x.fillRect(L, y, W, 80);
      if (d.foot) { text(d.foot[0], X, y + 48, F(400, 27), '#fff'); text(d.foot[1], R, y + 48, F(700, 27), '#fff', 'right'); }
      y += 78; x.restore();
      text('Powered by Zahi Tech · 0301-8820444', 320, y + 48, F(500, 23), '#fff', 'center');
      return y + 76;
    };
    c.width = 640; c.height = 10; const H = paint(4000); // pehle lambai napein
    c.width = 1280; c.height = Math.ceil(H) * 2; x.scale(2, 2); paint(Math.ceil(H));
    return new Promise((ok) => c.toBlob(ok, 'image/png'));
  };

  // Rate list: products ki tasveer aur rate. Laagat yahan kabhi nahi aati.
  window.drawCatalog = async (shop, l, date) => {
    await Promise.all([document.fonts.load(F(700, 30)), document.fonts.load(BC(60))]);
    const ims = await Promise.all(l.map((p) => (p.img ? img(p.img) : null)));
    const c = document.createElement('canvas'), x = c.getContext('2d'), any = ims.some(Boolean), CH = any ? 360 : 158, rows = Math.ceil(l.length / 2), H = 190 + rows * (CH + 20) + 70;
    c.width = 1280; c.height = H * 2; x.scale(2, 2);
    const fit = (t, px, py, f, col, max, al = 'left') => { x.font = f; x.fillStyle = col; x.textAlign = al; let s = parseFloat(f.match(/(\d+)px/)[1]); while (x.measureText(t).width > max && s > 18) { s--; x.font = f.replace(/\d+px/, s + 'px'); } if (x.measureText(t).width > max) { while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1); t = t.trimEnd() + '…'; } x.fillText(t, px, py); };
    const box = (a, b, w, h, r, col) => { x.fillStyle = col; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
    x.fillStyle = G; x.fillRect(0, 0, 640, H); x.fillStyle = B; x.fillRect(0, 0, 640, 164);
    fit(shop.name, 320, 66, BC(58), '#fff', 590, 'center'); fit([shop.mobile, shop.address].filter(Boolean).join(' · '), 320, 102, F(400, 24), '#fff', 590, 'center'); fit('Rate list · ' + dmy(date), 320, 140, F(700, 24), Y, 590, 'center');
    l.forEach((p, i) => {
      const last = i === l.length - 1 && l.length % 2, a = last ? 170 : i % 2 ? 330 : 20, b = 184 + Math.floor(i / 2) * (CH + 20); box(a, b, 290, CH, 20, '#fff');
      if (any) { x.save(); x.beginPath(); x.roundRect(a + 10, b + 10, 270, 202, 14); x.fillStyle = T; x.fill(); x.clip(); const m = ims[i]; if (m) { const k = Math.max(270 / m.width, 202 / m.height); x.drawImage(m, a + 145 - m.width * k / 2, b + 111 - m.height * k / 2, m.width * k, m.height * k); } else fit(p.name.slice(0, 1).toUpperCase(), a + 145, b + 140, BC(90), '#8FB8A7', 200, 'center'); x.restore(); }
      const y = b + CH - 146; fit(p.name, a + 18, y + 34, F(700, 25), K, 254); fit(p.sub || ' ', a + 18, y + 62, F(400, 20), M, 254); box(a + 14, y + 78, 262, 54, 12, Y); fit('Rs ' + money(p.rate), a + 145, y + 116, F(800, 32), K, 240, 'center');
    });
    fit('Powered by Zahi Tech · 0301-8820444', 320, H - 26, F(500, 21), '#fff', 600, 'center');
    return new Promise((ok) => c.toBlob(ok, 'image/png'));
  };
})();

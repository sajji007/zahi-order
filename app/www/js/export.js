/* Excel (.xlsx) aur PDF bina kisi library ke. */
(function () {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const zip = (files) => {
    const parts = [], dir = []; let off = 0;
    const head = (sig, n, d, extra) => { const b = new DataView(new ArrayBuffer(sig === 0x02014b50 ? 46 : 30)); let p = 0; const u2 = (v) => { b.setUint16(p, v, true); p += 2; }, u4 = (v) => { b.setUint32(p, v, true); p += 4; }; u4(sig); if (extra != null) u2(20); u2(20); u2(0x800); u2(0); u2(0); u2(0x5d97); u4(crc(d)); u4(d.length); u4(d.length); u2(n.length); u2(0); if (extra != null) { u2(0); u2(0); u2(0); u4(0); u4(extra); } return new Uint8Array(b.buffer); };
    for (const [name, text] of files) { const n = Z.enc.encode(name), d = Z.enc.encode(text), h = head(0x04034b50, n, d); parts.push(h, n, d); dir.push(head(0x02014b50, n, d, off), n); off += h.length + n.length + d.length; }
    const size = dir.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...dir, e.buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  };
  const col = (i) => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + (i % 26));
  const clean = (s) => Z.esc(String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''));
  // sheets: [{name, rows:[[...]]}] pehli line sarkhi
  window.makeXlsx = (sheets) => {
    const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PR = 'http://schemas.openxmlformats.org/package/2006/relationships';
    const sh = (s) => { const w = s.rows[0].map((_, i) => Math.min(45, Math.max(10, ...s.rows.map((r) => String(r[i] == null ? '' : r[i]).length + 2)))); return `${H}<worksheet xmlns="${M}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${w.map((x, i) => `<col min="${i + 1}" max="${i + 1}" width="${x}" customWidth="1"/>`).join('')}</cols><sheetData>${s.rows.map((r, y) => `<row r="${y + 1}">${r.map((v, x) => { const a = `r="${col(x)}${y + 1}"`; return v == null || v === '' ? '' : typeof v === 'number' ? `<c ${a} s="2"><v>${v}</v></c>` : `<c ${a} t="inlineStr" s="${y ? 0 : 1}"><is><t xml:space="preserve">${clean(v)}</t></is></c>`; }).join('')}</row>`).join('')}</sheetData></worksheet>`; };
    return zip([
      ['[Content_Types].xml', `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `${H}<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${H}<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${sheets.map((s, i) => `<sheet name="${clean(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="${PR}">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rIdS" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `${H}<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B6B4F"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="3" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
      ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sh(s)]),
    ]);
  };
  // d: {shop, title, big:[[label, value]], tables:[{t, w:[..hissa], rows:[[...]]}]}
  window.makePdf = async (d) => {
    const F = (w, s) => `${w} ${s}px Outfit, sans-serif`; await document.fonts.load(F(700, 20));
    const pages = [], W = 794, H = 1123, X = 48, IW = W - 2 * X; let c, x, y;
    const end = async () => { x.font = F(400, 13); x.fillStyle = '#4A556E'; x.textAlign = 'center'; x.fillText('Zahi Tech · 0301-8820444', W / 2, H - 28); pages.push(new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.9))).arrayBuffer())); };
    const start = () => { c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; x = c.getContext('2d'); x.scale(2, 2); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); y = 60; };
    const put = (t, px, py, f, col, al, max) => { t = String(t); x.font = f; x.fillStyle = col; x.textAlign = al || 'left'; if (x.measureText(t).width > max) { while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1); t += '…'; } x.fillText(t, px, py); };
    start(); x.fillStyle = '#0B6B4F'; x.fillRect(0, 0, W, 118); put(d.shop, X, 56, F(700, 34), '#fff', 'left', IW); put(d.title, X, 90, F(400, 19), '#fff', 'left', IW); y = 152;
    for (const [l, v, hot] of d.big) { if (hot) { x.fillStyle = '#FFC83D'; x.fillRect(X - 10, y - 20, IW + 20, 34); } put(l, X, y + 3, F(hot ? 700 : 500, 18), '#14213D', 'left', IW * 0.6); put(v, X + IW, y + 3, F(700, 18), '#14213D', 'right', IW * 0.4); y += 34; }
    for (const t of d.tables) {
      if (t.rows.length < 2) continue;
      if (y > H - 170) { await end(); start(); } y += 26; put(t.t, X, y, F(700, 21), '#0B6B4F', 'left', IW); y += 14;
      const s = t.w.reduce((a, b) => a + b, 0), line = (r, h) => { if (h) { x.fillStyle = '#0B6B4F'; x.fillRect(X, y, IW, 28); } let px = X; r.forEach((v, i) => { const w = IW * t.w[i] / s, n = typeof t.rows[1][i] === 'number'; put(typeof v === 'number' ? Z.money(v) : v, n ? px + w - 8 : px + 8, y + 19, F(h ? 600 : 400, 14), h ? '#fff' : '#14213D', n ? 'right' : 'left', w - 14); px += w; }); if (!h) { x.fillStyle = '#DCE9E3'; x.fillRect(X, y + 27, IW, 1); } y += 28; };
      line(t.rows[0], true); for (const r of t.rows.slice(1)) { if (y > H - 80) { await end(); start(); line(t.rows[0], true); } line(r); }
    }
    await end();
    const out = [], pos = []; let len = 0; const add = (v) => { const b = typeof v === 'string' ? Z.enc.encode(v) : v; out.push(b); len += b.length; }, obj = (n, f) => { pos[n] = len; add(n + ' 0 obj\n'); f(); add('\nendobj\n'); };
    add('%PDF-1.4\n'); obj(1, () => add('<</Type/Catalog/Pages 2 0 R>>')); obj(2, () => add(`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => 3 + i * 3 + ' 0 R').join(' ')}]>>`));
    pages.forEach((p, i) => { const n = 3 + i * 3, s = 'q 595 0 0 842 0 0 cm /I Do Q'; obj(n, () => add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents ${n + 1} 0 R/Resources<</XObject<</I ${n + 2} 0 R>>>>>>`)); obj(n + 1, () => add(`<</Length ${s.length}>>stream\n${s}\nendstream`)); obj(n + 2, () => { add(`<</Type/XObject/Subtype/Image/Width ${W * 2}/Height ${H * 2}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.length}>>stream\n`); add(p); add('\nendstream'); }); });
    const at = len, n = 3 + pages.length * 3; add(`xref\n0 ${n}\n0000000000 65535 f \n${pos.slice(1).map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${n}/Root 1 0 R>>\nstartxref\n${at}\n%%EOF`);
    return new Blob(out, { type: 'application/pdf' });
  };
})();

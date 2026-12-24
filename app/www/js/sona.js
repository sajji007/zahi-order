/* Sunar ka hisaab. Har wazan andar RATTI mein: 1 tola = 12 masha = 96 ratti = 11.664 gram.
   Zewar ki qeemat = (saaf sona + polish) x rate + mazdoori + nag. Polish aur kaat: ratti fi tola. */
(function () {
  const num = Z.num, GRAM = 11.664, r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  const ratti = (g) => num(g.t) * 96 + num(g.m) * 8 + num(g.r);
  const split = (w) => { w = r2(w); const t = Math.floor(w / 96), m = Math.floor((w - t * 96) / 8); return { t, m, r: r2(w - t * 96 - m * 8) }; };
  const gram = (w) => w / 96 * GRAM, fromGram = (g) => num(g) / GRAM * 96;
  const wt = (w) => { const s = split(Math.abs(w)); return (w < 0 ? '-' : '') + ([[s.t, 'tola'], [s.m, 'masha'], [s.r, 'ratti']].filter((x) => x[0]).map((x) => x.join(' ')).join(' ') || '0 ratti'); };
  const wtg = (w) => `${wt(w)} (${gram(w).toFixed(2)} gram)`;
  const K = [['24', '24K'], ['22', '22K'], ['21', '21K'], ['18', '18K'], ['ch', 'Chandi']];
  const kn = (k) => (K.find((x) => x[0] === k) || ['', k])[1];
  // aaj ke 24K rate se baqi karat; chandi ka rate alag
  const rate = (G, k) => (k === 'ch' ? num(G && G.ag) : Math.round(num(G && G.r24) * num(k) / 24));
  const price = (g) => {
    const all = ratti(g), net = Math.max(0, all - num(g.nw)), pol = net / 96 * num(g.pol), rt = num(g.rate), gold = net / 96 * rt, polA = pol / 96 * rt;
    return { all, net, pol, gold, polA, total: Math.round(gold + polA + num(g.mk) + num(g.nag)) };
  };
  // purana sona: kaat nikal kar jo bacha us ki qeemat
  const old = (g) => { const w = ratti(g), cut = w / 96 * num(g.kaat), net = Math.max(0, w - cut); return { w, cut, net, total: Math.round(net / 96 * num(g.rate)) }; };
  window.Sona = { ratti, split, gram, fromGram, wt, wtg, K, kn, rate, price, old, r2 };
})();

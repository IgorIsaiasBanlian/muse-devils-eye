/* Onde ficam os olhos e a boca: um palpite, que a pessoa corrige arrastando. */
'use strict';

(function (Muse) {
  const { P } = Muse;
  const M = P / 2;

  /* Brilho em metade do tamanho; -1 onde é fundo. */
  function cinza(img) {
    const d = img.data, g = new Float32Array(M * M);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      const i = (y * 2 * P + x * 2) * 4;
      let v = 0, n = 0;
      for (const p of [i, i + 4, i + P * 4, i + P * 4 + 4]) if (d[p + 3] > 127) { v += 0.3 * d[p] + 0.59 * d[p + 1] + 0.11 * d[p + 2]; n++; }
      g[y * M + x] = n > 1 ? v / n : -1;
    }
    return g;
  }

  /* Quanto cada ponto é mais escuro que a vizinhança (sinal 1) ou mais claro (-1). */
  function destaque(g, raio) {
    const soma = new Float64Array((M + 1) * (M + 1)), conta = new Float64Array((M + 1) * (M + 1)), s = new Float32Array(M * M);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      const v = g[y * M + x], k = (y + 1) * (M + 1) + x + 1;
      soma[k] = (v < 0 ? 0 : v) + soma[k - 1] + soma[k - M - 1] - soma[k - M - 2];
      conta[k] = (v < 0 ? 0 : 1) + conta[k - 1] + conta[k - M - 1] - conta[k - M - 2];
    }
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      if (g[y * M + x] < 0) continue;
      const x0 = Math.max(0, x - raio), x1 = Math.min(M, x + raio + 1), y0 = Math.max(0, y - raio), y1 = Math.min(M, y + raio + 1);
      const area = t => t[y1 * (M + 1) + x1] - t[y0 * (M + 1) + x1] - t[y1 * (M + 1) + x0] + t[y0 * (M + 1) + x0];
      s[y * M + x] = area(soma) / area(conta) - g[y * M + x];
    }
    return s;
  }

  function manchas(s, sinal, minimo) {
    const visto = new Uint8Array(M * M), lista = [];
    for (let i = 0; i < M * M; i++) {
      if (visto[i] || s[i] * sinal < minimo) continue;
      const pilha = [i], m = { n: 0, x: 0, y: 0, forca: 0, x0: M, x1: 0, y0: M, y1: 0 };
      visto[i] = 1;
      while (pilha.length) {
        const k = pilha.pop(), x = k % M, y = k / M | 0;
        m.n++; m.x += x; m.y += y; m.forca += s[k] * sinal;
        m.x0 = Math.min(m.x0, x); m.x1 = Math.max(m.x1, x + 1); m.y0 = Math.min(m.y0, y); m.y1 = Math.max(m.y1, y + 1);
        for (const v of [x ? k - 1 : -1, x < M - 1 ? k + 1 : -1, k - M, k + M]) {
          if (v >= 0 && v < M * M && !visto[v] && s[v] * sinal >= minimo) { visto[v] = 1; pilha.push(v); }
        }
      }
      if (m.n < 5) continue;
      m.x /= m.n; m.y /= m.n; m.forca /= m.n;
      m.l = m.x1 - m.x0; m.a = m.y1 - m.y0;
      lista.push(m);
    }
    return lista;
  }

  /* Dois olhos são duas manchas parecidas, na mesma altura, dos dois lados do meio, na parte de cima. */
  function achar(img, caixa) {
    const g = cinza(img), cx = (caixa.x0 + caixa.x1) / 4, topo = caixa.y0 / 2, l = (caixa.x1 - caixa.x0) / 2, a = (caixa.y1 - caixa.y0) / 2;
    const s = destaque(g, Math.round(l / 7));
    let melhor = null;
    for (const sinal of [1, -1]) {
      const lista = manchas(s, sinal, 22).filter(m => m.l < l * 0.4 && m.a < a * 0.35 && m.n / (m.l * m.a) > 0.4);
      for (const e of lista) for (const d of lista) {
        const vao = d.x - e.x, y = ((e.y + d.y) / 2 - topo) / a;
        if (vao < l * 0.13 || vao > l * 0.65 || y < 0.08 || y > 0.72 || Math.abs(d.y - e.y) > vao * 0.3) continue;
        const par = Math.min(e.n, d.n) / Math.max(e.n, d.n), meio = 1 - Math.min(1, Math.abs((e.x + d.x) / 2 - cx) / (l * 0.28));
        const forma = Math.min(1, Math.min(e.a / e.l, d.a / d.l) * 1.4), tamanho = Math.min(1, Math.min(e.n, d.n) / (l * a * 0.0022));
        const nota = par * meio * forma * tamanho * Math.min(1, (e.forca + d.forca) / 90) * (1 - Math.abs(d.y - e.y) / vao) * (sinal > 0 ? 1 : 0.8);
        if (!melhor || nota > melhor.nota) melhor = { nota, e, d, vao };
      }
    }
    const certo = melhor && melhor.nota > 0.16;
    const olhos = certo ? { ...melhor } : { e: { x: cx - l * 0.15, y: topo + a * 0.36, l: l * 0.1, a: a * 0.09 }, d: { x: cx + l * 0.15, y: topo + a * 0.36, l: l * 0.1, a: a * 0.09 }, vao: l * 0.3 };
    /* Um olho pode ser várias manchas: a íris clara, a pupila escura, o brilho. A marca cobre todas. */
    if (certo) {
      const todas = [...manchas(s, 1, 22), ...manchas(s, -1, 22)].filter(m => m.l < l * 0.4 && m.a < a * 0.35), perto = melhor.vao * 0.34;
      for (const qual of ['e', 'd']) {
        const o = olhos[qual], junto = todas.filter(m => Math.abs(m.x - o.x) < perto && Math.abs(m.y - o.y) < perto && m.x1 - o.x < perto * 1.5 && o.x - m.x0 < perto * 1.5);
        const x0 = Math.min(o.x0, ...junto.map(m => m.x0)), x1 = Math.max(o.x1, ...junto.map(m => m.x1));
        const y0 = Math.min(o.y0, ...junto.map(m => m.y0)), y1 = Math.max(o.y1, ...junto.map(m => m.y1));
        olhos[qual] = { x: (x0 + x1 - 1) / 2, y: (y0 + y1 - 1) / 2, l: x1 - x0, a: y1 - y0 };
      }
    }
    const mx = (olhos.e.x + olhos.d.x) / 2, my = (olhos.e.y + olhos.d.y) / 2;
    /* A boca é a mancha mais forte abaixo do meio deles. */
    let boca = null;
    for (const m of manchas(s, 1, 14)) {
      const dy = (m.y - my) / olhos.vao, dx = Math.abs(m.x - mx) / olhos.vao;
      if (dy < 0.2 || dy > 1.15 || dx > 0.28 || m.l > olhos.vao * 1.3 || m.a > m.l * 1.6) continue;
      const nota = m.forca * Math.sqrt(m.n) * (1 - dx);
      if (!boca || nota > boca.nota) boca = { nota, x: m.x, y: m.y, l: m.l };
    }
    boca = boca || { x: mx, y: my + olhos.vao * 0.55, l: olhos.vao * 0.4 };
    const lado = v => Math.max(6, Math.min(40, v));
    return {
      certo, temOlhos: true, temBoca: true,
      e: { x: olhos.e.x * 2 + 1, y: olhos.e.y * 2 + 1 }, d: { x: olhos.d.x * 2 + 1, y: olhos.d.y * 2 + 1 },
      boca: { x: boca.x * 2 + 1, y: boca.y * 2 + 1 },
      olho: lado(Math.max(olhos.e.l, olhos.d.l) * 2 + 2), olhoAlto: lado(Math.max(olhos.e.a, olhos.d.a) * 2 + 2), bocaLarga: Math.max(8, Math.min(60, boca.l * 2)),
    };
  }

  Object.assign(Muse, { achar });
})(window.Muse);

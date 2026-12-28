/* O rosto: onde ficam os olhos e a boca, para onde eles vão em cada quadro, e os olhos fechados e a boca aberta que os
 * próprios vídeos já trazem desenhados. */
'use strict';

(function (Muse) {
  const { P } = Muse;
  const M = P / 2;

  /* As cores do desenho em metade do tamanho, RGB. O que é fundo fica preto. */
  const metades = new WeakMap();
  function metade(recorte) {
    let rgb = metades.get(recorte);
    if (rgb) return rgb;
    const d = recorte.img.data;
    rgb = new Uint8Array(M * M * 3);
    for (let y = 0, k = 0; y < M; y++) for (let x = 0; x < M; x++, k += 3) {
      let a = 0, b = 0, c = 0, n = 0;
      const p = y * 2 * P + x * 2;
      for (let j = 0; j < 4; j++) {
        const i = p + (j >> 1) * P + (j & 1);
        if (recorte.dentro[i]) { a += d[i * 4]; b += d[i * 4 + 1]; c += d[i * 4 + 2]; n++; }
      }
      if (n > 1) { rgb[k] = a / n; rgb[k + 1] = b / n; rgb[k + 2] = c / n; }
    }
    metades.set(recorte, rgb);
    return rgb;
  }

  /* O brilho em metade do tamanho; -1 onde é fundo. */
  function brilho(recorte) {
    const rgb = metade(recorte), g = new Float32Array(M * M).fill(-1);
    for (let y = 0, k = 0; y < M; y++) for (let x = 0; x < M; x++, k++) if (recorte.dentro[y * 2 * P + x * 2]) g[k] = 0.3 * rgb[k * 3] + 0.59 * rgb[k * 3 + 1] + 0.11 * rgb[k * 3 + 2];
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

  /* O olho inteiro: tudo que foge da cor da pele e está ligado à mancha dele. A sobrancelha e a franja ficam de fora, porque há
   * pele no meio. Onde essa pele está na sombra, só um limite mais exigente as separa. centro e raio em pontos da fonte.
   * null: ele se liga a outra coisa, e não dá para saber onde acaba. */
  function contorno(recorte, pele, centro, raio) {
    for (const limite of [90, 130, 170, 210, 260, 320]) {
      const c = ligados(recorte, pele, centro, raio, limite);
      if (c) return c;
    }
    return null;
  }
  function ligados(recorte, pele, centro, raio, limite, visto = new Set()) {
    const d = recorte.img.data, cx = Math.round(centro.x), cy = Math.round(centro.y), pilha = [], antes = visto.size;
    const c = { x0: P, x1: 0, y0: P, y1: 0 };
    let saiu = false;
    const por = (x, y) => {
      if (x < 0 || y < 0 || x >= P || y >= P || visto.has(y * P + x)) return;
      const p = (y * P + x) * 4;
      if (!recorte.dentro[y * P + x] || Math.abs(d[p] - pele[0]) + Math.abs(d[p + 1] - pele[1]) + Math.abs(d[p + 2] - pele[2]) < limite) return;
      if (Math.abs(x - cx) > raio || Math.abs(y - cy) > raio) { saiu = true; return; }
      visto.add(y * P + x);
      pilha.push([x, y]);
    };
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) por(cx + x, cy + y);
    while (pilha.length) {
      const [x, y] = pilha.pop();
      c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x + 1); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y + 1);
      por(x - 1, y); por(x + 1, y); por(x, y - 1); por(x, y + 1);
    }
    return saiu || visto.size - antes < 20 ? null : { x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2, l: c.x1 - c.x0, a: c.y1 - c.y0 };
  }

  /* A boca fechada: o traço mais largo, ou os dois cantos na mesma linha, entre os olhos e o queixo. O nariz é mais estreito, e
   * o contorno do rosto se liga ao que está fora dele. */
  function tracoDaBoca(recorte, pele, r) {
    const mx = (r.e.x + r.d.x) / 2, my = (r.e.y + r.d.y) / 2, visto = new Set(), partes = [];
    for (let y = Math.max(Math.round(my + r.vao * 0.25), Math.round(my + r.olhoAlto * 0.6)); y < my + r.vao * 1.05; y += 2) {
      for (let x = Math.round(mx - r.vao * 0.4); x <= mx + r.vao * 0.4; x += 2) {
        const antes = visto.size, c = ligados(recorte, pele, { x, y }, r.vao * 0.5, 110, visto);
        if (visto.size > antes && c && Math.abs(c.x - mx) < r.vao * 0.42) partes.push(c);
      }
    }
    let melhor = null;
    for (const a of partes) {
      const linha = partes.filter(b => Math.abs(b.y - a.y) < Math.max(3, r.vao * 0.07));
      const x0 = Math.min(...linha.map(b => b.x - b.l / 2)), x1 = Math.max(...linha.map(b => b.x + b.l / 2));
      const nota = (x1 - x0) * (1 - Math.min(1, Math.abs((x0 + x1) / 2 - mx) / (r.vao * 0.3)));
      if (x1 - x0 < r.vao && (!melhor || nota > melhor.nota)) melhor = { nota, x: (x0 + x1) / 2, y: linha.reduce((v, b) => v + b.y * b.l, 0) / linha.reduce((v, b) => v + b.l, 0) };
    }
    return melhor && melhor.nota > 4 ? { x: melhor.x, y: melhor.y } : null;
  }

  /* Dois olhos são duas manchas parecidas, na mesma altura, dos dois lados do meio, na parte de cima. */
  function acharEm(recorte, caixa) {
    const g = brilho(recorte), cx = (caixa.x0 + caixa.x1) / 4, topo = caixa.y0 / 2, l = (caixa.x1 - caixa.x0) / 2, a = (caixa.y1 - caixa.y0) / 2;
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
    return {
      certo, temOlhos: true, temBoca: true, vao: Math.hypot(olhos.d.x - olhos.e.x, olhos.d.y - olhos.e.y) * 2,
      e: { x: olhos.e.x * 2 + 1, y: olhos.e.y * 2 + 1 }, d: { x: olhos.d.x * 2 + 1, y: olhos.d.y * 2 + 1 },
      boca: { x: boca.x * 2 + 1, y: boca.y * 2 + 1 },
      olho: Math.max(olhos.e.l, olhos.d.l) * 2 + 4, olhoAlto: Math.max(olhos.e.a, olhos.d.a) * 2 + 4, bocaLarga: Math.max(olhos.vao * 0.5, boca.l * 2),
    };
  }

  /* ---- acompanhar ---- */

  const TETO = 60;                    // quanto um ponto pode pesar: um olho que fecha não atrapalha
  const inteiro = Math.round;

  /* Quanto o rosto andou do neutro até cada quadro, em pontos da fonte: [{dx, dy, erro}], pela mancha de rosto que
   * mais se parece. erro: a diferença média de cor que sobrou no miolo do rosto, sem cabelo, olhos nem boca; torto: a do
   * rosto inteiro, que cresce quando a cabeça vira ou se inclina. */
  function seguir(neutro, rosto, recortes) {
    const base = metade(neutro), v = rosto.vao / 2, mx = (rosto.e.x + rosto.d.x) / 4, my = (rosto.e.y + rosto.d.y) / 4, by = rosto.boca.y / 2;
    const pontos = [], passo = Math.max(1, inteiro(v / 14));
    for (let y = inteiro(my - v * 0.7); y <= by + v * 0.45; y += passo) for (let x = inteiro(mx - v * 1.1); x <= mx + v * 1.1; x += passo) {
      if (x >= 0 && y >= 0 && x < M && y < M) pontos.push([x, y, base[(y * M + x) * 3], base[(y * M + x) * 3 + 1], base[(y * M + x) * 3 + 2]]);
    }
    const plano = Int32Array.from(pontos.flat());   // é a conta mais repetida da página
    const custo = (rgb, dx, dy, ate) => {
      let s = 0;
      for (let i = 0; i < plano.length; i += 5) {
        const u = plano[i] + dx, w = plano[i + 1] + dy;
        if (u < 0 || w < 0 || u >= M || w >= M) { s += TETO; continue; }
        const k = (w * M + u) * 3;
        s += Math.min(TETO, (Math.abs(rgb[k] - plano[i + 2]) + Math.abs(rgb[k + 1] - plano[i + 3]) + Math.abs(rgb[k + 2] - plano[i + 4])) / 3);
        if (s > ate) return s;
      }
      return s;
    };
    const longe = o => Math.hypot(o[0] * 2 - rosto.e.x, o[1] * 2 - rosto.e.y) > rosto.olho * 0.75 && Math.hypot(o[0] * 2 - rosto.d.x, o[1] * 2 - rosto.d.y) > rosto.olho * 0.75;
    const miolo = pontos.filter(o => Math.abs(o[0] - mx) < v * 0.6 && o[1] > my - v * 0.1 && o[1] < by - v * 0.15 && longe(o));
    const sobrou = (rgb, dx, dy) => miolo.reduce((s, [x, y, r, g, b]) => {
      const k = ((y + dy) * M + x + dx) * 3;
      return s + (k >= 0 && k < rgb.length ? Math.min(TETO, (Math.abs(rgb[k] - r) + Math.abs(rgb[k + 1] - g) + Math.abs(rgb[k + 2] - b)) / 3) : TETO);
    }, 0) / Math.max(1, miolo.length);
    let de = { dx: 0, dy: 0, s: 0 };
    return recortes.map((rec, i) => {
      if (de.s > pontos.length * 30 && i % 5) return { dx: 0, dy: 0, erro: TETO, torto: TETO };   // o rosto não está neste trecho: olha só de vez em quando
      const rgb = metade(rec);
      let m = { dx: de.dx, dy: de.dy, s: custo(rgb, de.dx, de.dy, Infinity) };
      const olhar = (cx, cy, raio, salto) => {
        for (let dy = cy - raio; dy <= cy + raio; dy += salto) for (let dx = cx - raio; dx <= cx + raio; dx += salto) {
          const s = custo(rgb, dx, dy, m.s);
          if (s < m.s) m = { dx, dy, s };
        }
      };
      olhar(m.dx, m.dy, 4, 1);
      if (m.s > pontos.length * 9) { olhar(0, 0, inteiro(v * 1.6), 3); olhar(m.dx, m.dy, 3, 1); }
      de = m;
      return { dx: m.dx * 2, dy: m.dy * 2, erro: sobrou(rgb, m.dx, m.dy), torto: m.s / pontos.length };
    });
  }

  /* ---- os olhos fechados e a boca aberta que já existem ---- */

  const janelas = r => ({
    olhos: [r.e, r.d].map(o => ({ x0: inteiro(o.x - r.olho * 0.62), x1: inteiro(o.x + r.olho * 0.62), y0: inteiro(o.y - r.olhoAlto * 0.6), y1: inteiro(o.y + r.olhoAlto * 0.62) })),
    boca: [{ x0: inteiro(r.boca.x - r.vao * 0.42), x1: inteiro(r.boca.x + r.vao * 0.42),
      y0: inteiro(Math.max(r.boca.y - r.vao * 0.36, Math.min(r.boca.y - r.vao * 0.15, (r.e.y + r.d.y) / 2 + r.olhoAlto * 0.65))), y1: inteiro(r.boca.y + r.vao * 0.2) }],
  });

  /* Compara um pedaço do rosto num quadro com o mesmo pedaço no neutro: quanto ficou mais ou menos parecido com a pele, e
   * quanto da diferença encosta na borda, o que é sinal de outra coisa passando na frente. */
  function comparar(neutro, rec, onde, j, pele) {
    const a = neutro.img.data, b = rec.img.data;
    let antes = 0, agora = 0, mudou = 0, borda = 0, vermelho = 0, n = 0;
    for (let y = j.y0; y < j.y1; y += 2) for (let x = j.x0; x < j.x1; x += 2) {
      const u = x + onde.dx, v = y + onde.dy;
      if (x < 0 || y < 0 || x >= P || y >= P || u < 0 || v < 0 || u >= P || v >= P) return null;
      const p = (y * P + x) * 4, q = (v * P + u) * 4;
      const dp = Math.abs(a[p] - pele[0]) + Math.abs(a[p + 1] - pele[1]) + Math.abs(a[p + 2] - pele[2]);
      const dq = Math.abs(b[q] - pele[0]) + Math.abs(b[q + 1] - pele[1]) + Math.abs(b[q + 2] - pele[2]);
      const d = Math.abs(a[p] - b[q]) + Math.abs(a[p + 1] - b[q + 1]) + Math.abs(a[p + 2] - b[q + 2]);
      n++;
      antes += dp > 110;
      agora += dq > 110;
      if (d > 110) { mudou++; borda += y - j.y0 < 4 || j.y1 - y < 4 || x - j.x0 < 4 || j.x1 - x < 4; }
      vermelho += dq > 110 && b[q] > b[q + 1] + 30;
    }
    return { antes: antes / n, agora: agora / n, mudou: mudou / n, borda: borda / Math.max(1, mudou), vermelho: vermelho / n };
  }

  /* O rosto foi seguido como um todo, com cabelo e tudo, e pode ter ficado a alguns pontos do lugar. O acerto fino é pelo nariz
   * e pela boca: o encaixe em que menos coisa muda ali. Volta o lugar novo. */
  function encaixar(neutro, rec, onde, j) {
    const a = neutro.img.data, b = rec.img.data, pontos = [];
    for (let y = Math.max(0, j.y0); y < Math.min(P, j.y1); y += 2) for (let x = Math.max(0, j.x0); x < Math.min(P, j.x1); x += 2) pontos.push([x, y, (y * P + x) * 4]);
    let melhor = { s: Infinity };
    for (let ey = -4; ey <= 4; ey++) for (let ex = -4; ex <= 4; ex++) {
      let s = (Math.abs(ex) + Math.abs(ey)) * 40;
      for (const [x, y, p] of pontos) {
        const u = x + onde.dx + ex, v = y + onde.dy + ey, q = (v * P + u) * 4;
        s += u < 0 || v < 0 || u >= P || v >= P ? 180 : Math.min(180, Math.abs(a[p] - b[q]) + Math.abs(a[p + 1] - b[q + 1]) + Math.abs(a[p + 2] - b[q + 2]));
        if (s > melhor.s) break;
      }
      if (s < melhor.s) melhor = { s, dx: onde.dx + ex, dy: onde.dy + ey };
    }
    return { ...onde, dx: melhor.dx, dy: melhor.dy };
  }

  /* A cor mais comum entre os olhos e a boca. */
  function corDaPele(neutro, r) {
    const d = neutro.img.data, conta = new Map(), mx = (r.e.x + r.d.x) / 2, my = (r.e.y + r.d.y) / 2;
    for (let y = inteiro(my + r.vao * 0.1); y < r.boca.y - r.vao * 0.12; y++) for (let x = inteiro(mx - r.vao * 0.35); x < mx + r.vao * 0.35; x++) {
      const p = (y * P + x) * 4, k = (d[p] >> 4) << 8 | (d[p + 1] >> 4) << 4 | d[p + 2] >> 4, c = conta.get(k) || [0, 0, 0, 0];
      c[0]++; c[1] += d[p]; c[2] += d[p + 1]; c[3] += d[p + 2];
      conta.set(k, c);
    }
    const [n, a, b, c] = [...conta.values()].reduce((m, v) => v[0] > m[0] ? v : m, [0, 0, 0, 0]);
    return n ? [a / n, b / n, c / n] : [128, 128, 128];
  }

  /* fontes: {clipe: {quadros: [recorte]}}. Volta {fechados, bocas: [meio aberta, bem aberta], trilhas: {clipe: [...]}},
   * cada achado {clipe, quadro, onde}, ou null quando os vídeos não trazem. */
  function procurar(neutro, rosto, fontes) {
    const pele = corDaPele(neutro, rosto), j = janelas(rosto), trilhas = {}, fechados = [], abertas = [];
    for (const [clipe, f] of Object.entries(fontes)) {
      trilhas[clipe] = seguir(neutro, rosto, f.quadros);
      f.quadros.forEach((rec, quadro) => {
        if (trilhas[clipe][quadro].erro > 13) return;
        const onde = encaixar(neutro, rec, trilhas[clipe][quadro], j.boca[0]);
        const [e, d] = j.olhos.map(o => comparar(neutro, rec, onde, o, pele)), b = comparar(neutro, rec, onde, j.boca[0], pele);
        if (e && d && e.agora < e.antes * 0.62 && d.agora < d.antes * 0.62) fechados.push({ clipe, quadro, onde, nota: (e.agora + d.agora) / (e.antes + d.antes) + onde.torto * 0.02 });
        if (b && b.mudou > 0.04 && b.mudou * b.borda < 0.02 && b.agora > b.antes + 0.02) abertas.push({ clipe, quadro, onde, area: b.agora - b.antes, nota: b.agora - b.antes - onde.torto * 0.012 });
      });
    }
    /* Da boca mais aberta à meio aberta, que cobre perto da metade dela. */
    let bocas = null;
    if (abertas.length) {
      const maior = abertas.reduce((a, b) => b.nota > a.nota ? b : a), falta = a => Math.abs(a.area - maior.area * 0.5) + a.onde.torto * 0.004;
      const meias = abertas.filter(a => a.area < maior.area * 0.75);
      bocas = meias.length ? [meias.reduce((a, b) => falta(b) < falta(a) ? b : a), maior] : [maior];
    }
    /* Onde ela se mexe, para quando o traço da boca fechada não se deixa achar. */
    let meio = null;
    if (bocas) {
      const a = bocas.at(-1), n = neutro.img.data, d = fontes[a.clipe].quadros[a.quadro].img.data, w = j.boca[0];
      let sx = 0, sy = 0, k = 0;
      for (let y = w.y0; y < w.y1; y++) for (let x = w.x0; x < w.x1; x++) {
        const p = (y * P + x) * 4, q = ((y + a.onde.dy) * P + x + a.onde.dx) * 4;
        if (Math.abs(n[p] - d[q]) + Math.abs(n[p + 1] - d[q + 1]) + Math.abs(n[p + 2] - d[q + 2]) > 110) { sx += x; sy += y; k++; }
      }
      if (k) meio = { x: sx / k, y: sy / k };
    }
    return { pele, meio, trilhas, fechados: fechados.length ? fechados.reduce((a, b) => b.nota < a.nota ? b : a) : null, bocas, janelas: j };
  }

  /* O neutro com um pedaço do rosto de outro quadro no lugar do seu: {recorte, onde: [ponto da fonte → 1 se veio de lá]}. */
  function transplantar(neutro, rosto, janelas, pele, achado, doador) {
    const base = neutro.img.data, d = doador.img.data, novo = new ImageData(new Uint8ClampedArray(base), P, P), n = novo.data, onde = new Uint8Array(P * P);
    const { dx, dy } = achado.onde, tom = corDaPele(doador, { ...rosto, e: { x: rosto.e.x + dx, y: rosto.e.y + dy }, d: { x: rosto.d.x + dx, y: rosto.d.y + dy }, boca: { x: rosto.boca.x + dx, y: rosto.boca.y + dy } });
    const folga = Math.max(3, inteiro(rosto.vao * 0.08));
    for (const j of janelas) {
      const muda = [];
      for (let y = Math.max(0, j.y0); y < Math.min(P, j.y1); y++) for (let x = Math.max(0, j.x0); x < Math.min(P, j.x1); x++) {
        const u = x + dx, v = y + dy;
        if (u < 0 || v < 0 || u >= P || v >= P) continue;
        const p = (y * P + x) * 4, q = (v * P + u) * 4, foge = (de, i, cor) => Math.abs(de[i] - cor[0]) + Math.abs(de[i + 1] - cor[1]) + Math.abs(de[i + 2] - cor[2]) > 60;
        if (Math.abs(base[p] - d[q]) + Math.abs(base[p + 1] - d[q + 1]) + Math.abs(base[p + 2] - d[q + 2]) > 60 && (foge(base, p, pele) || foge(d, q, tom))) muda.push([x, y]);
      }
      for (const [x, y] of muda) {
        for (let b = Math.max(j.y0, y - folga); b <= Math.min(j.y1 - 1, y + folga); b++) for (let a = Math.max(j.x0, x - folga); a <= Math.min(j.x1 - 1, x + folga); a++) {
          const u = a + dx, v = b + dy, i = b * P + a;
          if (a < 0 || b < 0 || a >= P || b >= P || onde[i] || u < 0 || v < 0 || u >= P || v >= P) continue;
          onde[i] = 1;
          for (let c = 0; c < 3; c++) n[i * 4 + c] = d[(v * P + u) * 4 + c] + pele[c] - tom[c];
        }
      }
    }
    return { recorte: { img: novo, dentro: neutro.dentro, escuro: neutro.escuro }, onde };
  }

  /* ---- o rosto do personagem ---- */

  const mediana = v => [...v].sort((a, b) => a - b)[v.length >> 1];

  /* Vários quadros votam, cada um descontado do quanto o rosto andou nele: uma mecha ou uma piscada engana um ou outro, e não
   * a maioria. Os olhos são então medidos pelo contorno no próprio neutro. */
  function achar(neutro, caixa, quadros = []) {
    let r = acharEm(neutro, caixa);
    const passo = Math.max(1, quadros.length / 12), amostra = quadros.filter((_, i) => i % passo < 1);
    if (amostra.length > 4) {
      const votos = amostra.map(q => acharEm(q, caixa));
      for (let vez = 0; vez < 2; vez++) {
        const trilha = seguir(neutro, r, amostra), bons = votos.map((v, i) => ({ v, onde: trilha[i] })).filter(({ v, onde }) => v.certo && onde.erro < TETO);
        if (bons.length < 4) break;
        const ponto = qual => ({ x: mediana(bons.map(({ v, onde }) => v[qual].x - onde.dx)), y: mediana(bons.map(({ v, onde }) => v[qual].y - onde.dy)) });
        r = { ...r, certo: true, e: ponto('e'), d: ponto('d'), boca: ponto('boca') };
        for (const k of ['vao', 'olho', 'olhoAlto', 'bocaLarga']) r[k] = mediana(bons.map(({ v }) => v[k]));
      }
    }
    if (r.certo) medir(neutro, r);
    return r;
  }

  /* O centro e o tamanho dos olhos pelo contorno, e o da boca pelo traço. Se só um deles se deixa medir, o tamanho dele vale para os dois. */
  function medir(neutro, r) {
    const pele = corDaPele(neutro, r), perto = r.vao * 0.4, c = { e: contorno(neutro, pele, r.e, perto), d: contorno(neutro, pele, r.d, perto) };
    const bons = ['e', 'd'].filter(q => c[q] && c[q].l > r.vao * 0.12 && c[q].a > r.vao * 0.1);
    if (bons.length) {
      for (const q of bons) r[q] = { x: c[q].x, y: c[q].y };
      r.olho = Math.max(...bons.map(q => c[q].l)) + 4;
      r.olhoAlto = Math.max(...bons.map(q => c[q].a)) + 4;
      r.vao = Math.hypot(r.d.x - r.e.x, r.d.y - r.e.y);
    }
    const traco = tracoDaBoca(neutro, pele, r);
    r.traco = Boolean(traco);
    if (traco) r.boca = traco;
  }

  Object.assign(Muse, { achar, medir, procurar, transplantar });
})(window.Muse);

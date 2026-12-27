/* As poses: as que o Muse já entrega viram laços curtos, e as que ele não entrega são animadas a partir do personagem. */
'use strict';

(function (Muse) {
  const { LADO, CELULAS, TIPO, enquadrar, posicao, reduzir, mapear } = Muse;
  const TAU = 2 * Math.PI, onda = (k, n) => Math.sin(TAU * k / n);

  /* As cores que os enfeites usam, depois das do personagem. */
  const ENFEITES = { tinta: [24, 18, 24], branco: [255, 255, 255], boca: [92, 22, 34], rosa: [255, 105, 150], vermelho: [255, 70, 70], azul: [92, 190, 255], ambar: [255, 186, 74] };

  /* ---- pincéis, sobre os quadradinhos já numerados ---- */

  const pinta = (q, x, y, cor) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < LADO && y < LADO) q[y * LADO + x] = cor; };

  function carimbo(q, x, y, desenho, cor) {
    desenho.forEach((linha, j) => [...linha].forEach((c, i) => { if (c === '#') pinta(q, Math.round(x) + i, Math.round(y) + j, cor); }));
  }
  const CORACAO = ['.#.#.', '#####', '#####', '.###.', '..#..'], CORACAOZINHO = ['#.#', '###', '.#.'];
  const Z = ['####', '..#.', '.#..', '####'], ZINHO = ['###', '.#.', '###'], ALERTA = ['##', '##', '##', '..', '##'];
  const BRILHO = ['..#..', '..#..', '##.##', '..#..', '..#..'], BRILHINHO = ['.#.', '#.#', '.#.'], GOTA = ['.#.', '###', '###', '.#.'];

  /* Cobre um pedaço do rosto com as cores em volta, da borda para dentro. */
  function tapar(q, cx, cy, rx, ry) {
    const falta = new Set();
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      if (x < 0 || y < 0 || x >= LADO || y >= LADO) continue;
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && q[y * LADO + x]) falta.add(y * LADO + x);
    }
    while (falta.size) {
      const agora = [];
      for (const c of falta) {
        const conta = new Map();
        for (const v of [c - 1, c + 1, c - LADO, c + LADO, c - LADO - 1, c - LADO + 1, c + LADO - 1, c + LADO + 1]) {
          if (v >= 0 && v < CELULAS && !falta.has(v) && q[v]) conta.set(q[v], (conta.get(q[v]) || 0) + 1);
        }
        if (conta.size) agora.push([c, [...conta].reduce((a, b) => b[1] > a[1] ? b : a)[0]]);
      }
      if (!agora.length) return;
      for (const [c, cor] of agora) { q[c] = cor; falta.delete(c); }
    }
  }

  /* A cor da pele junto do olho decide a do traço: escuro em pele clara, claro em pele escura. */
  function traco(ctx, q, x, y, rx) {
    const cor = q[Math.max(0, Math.min(CELULAS - 1, Math.round(y) * LADO + Math.round(x + rx + 1)))], c = ctx.cores[cor] || [128, 128, 128];
    return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2] < 75 ? ctx.cor.branco : ctx.cor.tinta;
  }

  function olhos(ctx, q, r, jeito) {
    if (!ctx.rosto.temOlhos || !r) return;
    const cores = [r.e, r.d].map(([x, y]) => traco(ctx, q, x, y, r.rx));
    for (const [x, y] of [r.e, r.d]) tapar(q, x, y, r.rx + 0.9, r.ry + 0.9);
    [r.e, r.d].forEach(([x, y], i) => {
      const w = Math.max(1, Math.round(r.rx)), a = Math.max(1, r.ry * 0.7), cor = cores[i];
      for (let k = -w; k <= w; k++) {
        const curva = a * (1 - (k / (w + 0.4)) ** 2);
        if (jeito === 'x') {
          const m = Math.min(2, Math.max(1, Math.round(Math.min(r.rx, r.ry))));
          if (Math.abs(k) <= m) { pinta(q, x + k, y + k, cor); pinta(q, x + k, y - k, cor); }
        } else {
          pinta(q, x + k, y + (jeito === 'feliz' ? a / 2 - curva : curva - a / 2), cor);
        }
      }
    });
  }

  function boca(ctx, q, r, aberta) {
    if (!ctx.rosto.temBoca || !r || !aberta) return;
    const x = Math.round(r.b[0]), y = Math.round(r.b[1]) - (aberta > 1), w = Math.max(1, Math.round(r.bx * 0.85));
    tapar(q, r.b[0], r.b[1], r.bx + 1, 1.6);
    /* Fileiras cada vez mais estreitas: aberta em cima, redonda embaixo, com a língua na mais aberta. */
    const fileiras = [[], [0, 1], [0, 0, 1], [0, 0, 0, 1]][aberta];
    fileiras.forEach((menos, j) => {
      const m = Math.max(0, w - menos);
      for (let i = -m; i <= m; i++) pinta(q, x + i, y + j, aberta === 3 && j > 1 ? ctx.cor.rosa : ctx.cor.boca);
    });
  }

  function limitesDe(q) {
    let x0 = LADO, x1 = 0, y0 = LADO;
    for (let c = 0; c < CELULAS; c++) if (q[c]) { const x = c % LADO; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, c / LADO | 0); }
    return x1 < x0 ? { x0: 20, x1: 44, y0: 16 } : { x0, x1, y0 };
  }

  /* ---- enfeites, em volta do personagem ---- */

  const enfeite = {
    ondas(ctx, q, b, k, forca) {
      const y = ctx.altoDoRosto, meio = Math.min(13, 9 + forca * 2);
      for (let n = 0; n <= forca; n++) for (const lado of [-1, 1]) {
        const r = 4 + n * 3 + k % 2, x = lado < 0 ? Math.max(14, b.x0 + 1) : Math.min(49, b.x1 - 1);
        for (let g = -45; g <= 45; g += 5) {
          const v = g * Math.PI / 180;
          if (Math.abs(r * Math.sin(v)) <= meio) pinta(q, x + lado * r * Math.cos(v), y + r * Math.sin(v), ctx.cor.azul);
        }
      }
    },
    bolhas(ctx, q, b, k) {
      const x = Math.min(48, b.x1 - 3), y = Math.max(9, b.y0 + 4), vai = k % 4;
      if (vai > 0) pinta(q, x, y + 1, ctx.cor.ambar);
      if (vai > 1) carimbo(q, x + 2, y - 3, ['##', '##'], ctx.cor.ambar);
      if (vai > 2) carimbo(q, x + 5, y - 8, ['.##.', '####', '####', '.##.'], ctx.cor.ambar);
    },
    giro(ctx, q, b, k) {
      const x = Math.min(52, b.x1 + 1), y = Math.max(9, b.y0 + 3);
      for (let n = 0; n < 8; n++) if ((n + 8 - k) % 8 < 5) carimbo(q, x + 4 * Math.cos(n * TAU / 8), y + 4 * Math.sin(n * TAU / 8), ['##', '##'], ctx.cor.ambar);
    },
    coracoes(ctx, q, b, k) {
      const sobe = v => ((k + v) % 8) * 1.4;
      carimbo(q, Math.max(6, b.x0 - 5), b.y0 + 12 - sobe(0), CORACAO, ctx.cor.rosa);
      carimbo(q, Math.min(53, b.x1 + 1), b.y0 + 9 - sobe(4), CORACAO, ctx.cor.rosa);
      carimbo(q, Math.min(51, b.x1 - 4), b.y0 + 2 - sobe(2), CORACAOZINHO, ctx.cor.vermelho);
    },
    alerta(ctx, q, b, k) {
      if (k % 4 < 3) carimbo(q, Math.min(52, b.x1 + 1), Math.max(6, b.y0 - 1), ALERTA, ctx.cor.vermelho);
      carimbo(q, Math.max(9, b.x0 + 1), Math.max(8, b.y0 + 2) + (k % 8) / 2, GOTA, ctx.cor.azul);
    },
    sono(ctx, q, b, k) {
      const x = Math.min(47, b.x1 - 4), y = Math.max(13, b.y0 + 2);
      if (k > 0) carimbo(q, x, y, ZINHO, ctx.cor.azul);
      if (k > 1) carimbo(q, x + 3, y - 6, Z, ctx.cor.azul);
      if (k > 2) carimbo(q, x + 7, y - 12, Z, ctx.cor.branco);
    },
    brilhos(ctx, q, b, k) {
      [[b.x0 - 4, b.y0 + 4, 0], [b.x1, b.y0, 1], [b.x1 + 1, b.y0 + 20, 2], [b.x0 - 5, b.y0 + 22, 3]].forEach(([x, y, v]) => {
        const f = (k + v) % 4;
        if (f < 3) carimbo(q, Math.max(3, Math.min(56, x + (f === 1 ? 0 : 1))), Math.max(3, y), f === 1 ? BRILHO : BRILHINHO, ctx.cor.branco);
      });
    },
  };

  /* ---- os movimentos criados: cada passo diz como o corpo está e o que se pinta depois ---- */

  const MOVIMENTOS = {
    idle: { n: 16, ms: 160, corpo: k => ({ sy: 1 + 0.018 * onda(k, 16), sx: 1 - 0.012 * onda(k, 16) }), depois: (c, q, r, b, k) => { if (k === 11) olhos(c, q, r, 'fechado'); } },
    listening: { n: 8, ms: 160, olhares: 3, tipo: TIPO.volume, corpo: k => ({ sy: 1.03, giro: 2.4 * onda(k, 8) }), depois: (c, q, r, b, k, olhar) => enfeite.ondas(c, q, b, k, olhar) },
    thinking: { n: 8, ms: 240, corpo: k => ({ giro: 3 + 1.6 * onda(k, 8), dx: 0.6 * onda(k, 8) }), depois: (c, q, r, b, k) => { if (k === 6) olhos(c, q, r, 'fechado'); enfeite.bolhas(c, q, b, k); } },
    working: { n: 8, ms: 160, corpo: k => ({ dy: -0.9 * Math.abs(onda(k, 8)), giro: 1.2 * onda(k, 4) }), depois: (c, q, r, b, k) => enfeite.giro(c, q, b, k) },
    speaking: { n: 6, ms: 160, olhares: 4, tipo: TIPO.boca, corpo: k => ({ dy: -0.8 * Math.abs(onda(k, 6)), giro: 1.8 * onda(k, 6) }), depois: (c, q, r, b, k, olhar) => boca(c, q, r, olhar) },
    happy: { n: 8, ms: 80, corpo: k => { const v = Math.abs(onda(k, 8)); return { dy: -5 * v, sy: v < 0.1 ? 0.92 : 1.02, sx: v < 0.1 ? 1.05 : 1 }; }, depois: (c, q, r, b, k) => { olhos(c, q, r, 'feliz'); enfeite.coracoes(c, q, b, k); } },
    boot: { n: 10, ms: 160, tipo: TIPO.para, corpo: k => { const v = Math.min(1, k / 4); return { sy: 0.62 + 0.38 * v + (k === 5 ? 0.06 : 0), sx: 1.18 - 0.18 * v }; }, depois: (c, q, r, b, k) => { if (k < 7) olhos(c, q, r, 'fechado'); if (k > 3 && k < 9) enfeite.brilhos(c, q, b, k); } },
    error: { n: 12, ms: 80, corpo: k => ({ dx: k < 6 ? 1.4 * (k % 2 ? 1 : -1) : 0, sy: 0.97, giro: -1.5 }), depois: (c, q, r, b, k) => { olhos(c, q, r, 'x'); enfeite.alerta(c, q, b, k); } },
    off: { n: 14, ms: 240, tipo: TIPO.para, corpo: k => ({ sy: 1 - 0.07 * Math.min(1, k / 7) - (k > 7 ? 0.01 * (k % 4 > 1) : 0), giro: 2.5 * Math.min(1, k / 7) }), depois: (c, q, r, b, k) => { if (k > 3) olhos(c, q, r, 'fechado'); if (k > 5) enfeite.sono(c, q, b, Math.min(3, (k - 5) >> 1)); } },
  };

  /* Os vídeos do Muse, e o estado da placa em que cada um toca. */
  const CLIPES = { idle: 'idle', waking: 'boot', working: 'working', making_something: 'working', waiting_for_subagents: 'thinking', milestone_level_up: 'happy' };
  /* Quantos quadros cada estado leva, do melhor para o menor arquivo. */
  const NIVEIS = [
    { idle: 32, working: 20, thinking: 20, happy: 18, boot: 16, troca: 20 },
    { idle: 26, working: 16, thinking: 16, happy: 14, boot: 14, troca: 16 },
    { idle: 20, working: 12, thinking: 12, happy: 12, boot: 12, troca: 12 },
    { idle: 16, working: 10, thinking: 8, happy: 8, boot: 10, troca: 8 },
    { idle: 10, working: 6, thinking: 6, happy: 6, boot: 8, troca: 6 },
    { idle: 6, working: 4, thinking: 4, happy: 4, boot: 6, troca: 4 },
  ];

  /* Miniaturas, para comparar quadros depressa. */
  function miniatura(img) {
    const d = img.data, m = new Float32Array(32 * 32 * 3), e = Muse.P / 32;
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) for (let j = 1; j < e; j += 3) for (let i = 1; i < e; i += 3) {
      const p = ((y * e + j) * Muse.P + x * e + i) * 4, a = d[p + 3] > 127 ? 1 / 9 : 0, k = (y * 32 + x) * 3;
      m[k] += d[p] * a; m[k + 1] += d[p + 1] * a; m[k + 2] += d[p + 2] * a;
    }
    return m;
  }
  const diferenca = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };

  /* Até `quantos` quadros de um clipe que emendem sem salto, no ritmo mais solto que ainda parece movimento. */
  function laco(fonte, quantos, repete) {
    const n = fonte.quadros.length;
    if (n <= 1) return { quadros: fonte.quadros, ms: 200 };
    if (!fonte.minis) fonte.minis = fonte.quadros.map(miniatura);
    const passo = Math.max(1, Math.min(3, Math.ceil(n / quantos))), leva = Math.min(quantos, Math.floor(n / passo));
    let de = 0;
    if (repete && leva * passo < n - 1) {
      let melhor = 1e9;
      for (let a = 0; a + leva * passo < n; a++) {
        const v = diferenca(fonte.minis[a], fonte.minis[a + leva * passo]) + a * 1e-4;
        if (v < melhor) { melhor = v; de = a; }
      }
    }
    const quadros = Array.from({ length: leva }, (_, i) => fonte.quadros[de + i * passo]);
    if (!repete) quadros[leva - 1] = fonte.quadros[n - 1];
    return { quadros, ms: passo * fonte.ms };
  }

  /* projeto: {nome, fontes: {clipe: {quadros, ms}}, neutro, caixa, rosto, trocas: {estado: {quadros, ms}}, ajustes, espaco, desistir}.
   * Volta {bytes, origem: {estado: 'muse' | 'criada' | 'sua'}}, ou null se desistir() disse que sim no meio. */
  async function criar(projeto, avisar) {
    const { fontes, neutro, rosto, trocas, ajustes } = projeto, q0 = enquadrar(projeto.caixa, ajustes);
    const respira = () => new Promise(r => setTimeout(r));
    const noRosto = m => {
      const pos = p => posicao(q0, m, p.x, p.y), e = q0.escala / 2;
      return { e: pos(rosto.e), d: pos(rosto.d), b: pos(rosto.boca), rx: rosto.olho * e, ry: rosto.olhoAlto * e, bx: Math.max(1.2, rosto.bocaLarga * e) };
    };
    const altoDoRosto = posicao(q0, {}, 0, rosto.temOlhos ? (rosto.e.y + rosto.d.y) / 2 : projeto.caixa.y0 + (projeto.caixa.y1 - projeto.caixa.y0) * 0.35)[1];
    const reduzidos = new Map(), chaves = new Map();
    const chave = img => { if (!chaves.has(img)) chaves.set(img, chaves.size); return chaves.get(img); };
    const reduz = (img, q, m) => {
      const k = `${chave(img)}|${q.escala}|${q.cx}|${q.pe}|${m.dx || 0}|${m.dy || 0}|${m.sx || 1}|${m.sy || 1}|${m.giro || 0}`;
      if (!reduzidos.has(k)) reduzidos.set(k, reduzir(img, q, m, ajustes.detalhe));
      return reduzidos.get(k);
    };

    for (let nivel = 0; nivel < NIVEIS.length; nivel++) {
      const conta = NIVEIS[nivel], planos = [], origem = {}, toca = Object.fromEntries(Muse.ESTADOS.map(e => [e, []]));
      const mover = (estado, img, q, meuRosto) => {
        const v = MOVIMENTOS[estado];
        planos.push({ estado, tipo: v.tipo || TIPO.repete, olhares: v.olhares && (estado !== 'speaking' || (meuRosto && rosto.temBoca)) ? v.olhares : 1, movimento: v, comRosto: meuRosto,
          passos: Array.from({ length: v.n }, (_, k) => ({ img, q, m: v.corpo(k), ms: v.ms, k })) });
      };
      const tocar = (estado, fonte, quantos, q) => {
        const para = estado === 'boot' || estado === 'off', l = laco(fonte, quantos, !para);
        planos.push({ estado, tipo: para ? TIPO.para : TIPO.repete, olhares: 1, passos: l.quadros.map(img => ({ img, q, m: {}, ms: l.ms })) });
      };
      for (const estado of Muse.ESTADOS) {
        const sua = trocas[estado], daqui = planos.length;
        if (sua) {
          origem[estado] = 'sua';
          const q = enquadrar(sua.caixa, ajustes);
          if (sua.quadros.length > 1) tocar(estado, sua, conta.troca, q); else mover(estado, sua.quadros[0], q, false);
        } else {
          const doMuse = Object.keys(CLIPES).filter(c => CLIPES[c] === estado && fontes[c] && fontes[c].quadros.length > 1);
          origem[estado] = doMuse.length ? 'muse' : 'criada';
          if (!doMuse.length || estado === 'happy') mover(estado, neutro, q0, true);
          for (const c of doMuse) tocar(estado, fontes[c], conta[estado], q0);
        }
        for (let i = daqui; i < planos.length; i++) toca[estado].push(i);
      }

      const todos = [];
      for (const [i, p] of planos.entries()) {
        for (const s of p.passos) { s.rgba = reduz(s.img, s.q, s.m); todos.push(s.rgba); }
        avisar((nivel + (i + 1) / planos.length * 0.7) / NIVEIS.length);
        await respira();
        if (projeto.desistir()) return null;
      }
      const doPersonagem = Muse.paleta(todos, ajustes.cores), cores = [[0, 0, 0], ...doPersonagem], cor = {};
      cores.usadas = cores.length;
      for (const [nome, rgb] of Object.entries(ENFEITES)) { cor[nome] = cores.length; cores.push(rgb); }
      const ctx = { cores, cor, rosto, altoDoRosto };

      const clipes = planos.map(p => {
        const quadros = [], ms = [];
        let antes = null;
        for (const s of p.passos) {
          const q = antes = mapear(s.rgba, cores, antes, ajustes.firmeza);
          ms.push(s.ms);
          for (let olhar = 0; olhar < p.olhares; olhar++) {
            const c = q.slice();
            if (p.movimento) p.movimento.depois(ctx, c, p.comRosto ? noRosto(s.m) : null, limitesDe(q), s.k, p.olhares > 1 ? olhar : 0);
            quadros.push(c);
          }
        }
        return { tipo: p.olhares > 1 ? p.tipo : p.tipo === TIPO.para ? TIPO.para : TIPO.repete, olhares: p.olhares, quadros, ms };
      });
      const avatar = { nome: projeto.nome, paleta: cores, clipes, toca }, bytes = Muse.montar(avatar);
      avisar((nivel + 1) / NIVEIS.length);
      await respira();
      if (bytes.length <= projeto.espaco) return { bytes, origem };
    }
    throw new Error('O avatar não coube na memória da placa. Diminua o número de cores.');
  }

  Object.assign(Muse, { criar, MOVIMENTOS, CLIPES, miniatura, diferenca });
})(window.Muse);

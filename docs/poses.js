/* As poses: as que o Muse já entrega viram laços, e as que ele não entrega são montadas sobre elas, com os olhos e a boca
 * que os próprios vídeos trazem. De uma imagem só, tudo é animado aqui. */
'use strict';

(function (Muse) {
  const { P, LADO, CELULAS, TIPO, enquadrar, posicao, reduzir, mapear, tabela, paleta } = Muse;
  const TAU = 2 * Math.PI, onda = (k, n) => Math.sin(TAU * k / n);

  /* As cores que os enfeites usam, depois das do personagem. */
  const ENFEITES = { tinta: [24, 18, 24], branco: [255, 255, 255], boca: [92, 22, 34], rosa: [255, 105, 150], vermelho: [255, 70, 70], azul: [92, 190, 255], ambar: [255, 186, 74] };

  /* ---- pincéis, sobre os quadradinhos já numerados ---- */

  const MEIO = LADO / 2 - 0.5;
  /* Até onde a linha y da tela redonda se vê, com uma folga da borda. */
  const vista = y => Math.sqrt(Math.max(0, 57 * 57 - (y - MEIO) ** 2));
  const pinta = (q, x, y, cor) => { x = Math.round(x); y = Math.round(y); if (y >= 0 && y < LADO && Math.abs(x - MEIO) < vista(y) + 2) q[y * LADO + x] = cor; };

  /* Um desenho com o canto em (x, y), puxado para dentro da tela redonda. */
  function carimbo(q, x, y, desenho, cor) {
    const l = desenho[0].length, a = desenho.length, cabe = Math.min(vista(y), vista(y + a - 1));
    x = Math.round(Math.max(MEIO - cabe, Math.min(MEIO + cabe - l + 1, x)));
    desenho.forEach((linha, j) => [...linha].forEach((c, i) => { if (c === '#') pinta(q, x + i, Math.round(y) + j, cor); }));
  }
  const CORACAO = ['.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'];
  const CORACAOZINHO = ['.#.#.', '#####', '#####', '.###.', '..#..'];
  const Z = ['########', '########', '.....###', '....###.', '...###..', '..###...', '########', '########'], ZINHO = ['#####', '...#.', '..#..', '.#...', '#####'];
  const ALERTA = ['.##.', '####', '####', '####', '####', '####', '####', '.##.', '.##.', '....', '.##.', '####', '####', '.##.'];
  const BRILHO = ['....#....', '....#....', '...###...', '..#####..', '#########', '..#####..', '...###...', '....#....', '....#....'];
  const BRILHINHO = ['..#..', '..#..', '#####', '..#..', '..#..'], GOTA = ['...#...', '..###..', '..###..', '.#####.', '#######', '#######', '#######', '.#####.'];
  const PONTO = ['.##.', '####', '####', '.##.'], BOLA = ['..####..', '.######.', '########', '########', '########', '########', '.######.', '..####..'];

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
    const cores = [r.e, r.d].map(([x, y]) => traco(ctx, q, x, y, r.rx));
    for (const [x, y] of [r.e, r.d]) tapar(q, x, y, r.rx + 1, r.ry + 1);
    [r.e, r.d].forEach(([x, y], i) => {
      const w = Math.max(2, r.rx * 0.9), a = Math.max(1, r.ry * 0.55), grosso = r.rx > 3.5 ? 2 : 1, cor = cores[i];
      for (let k = -w; k <= w; k += 0.5) for (let g = 0; g < grosso; g++) {
        const curva = a * (1 - (k / w) ** 2);
        if (jeito === 'x') {
          if (Math.abs(k) <= w * 0.8) { pinta(q, x + k + g, y + k * 0.9, cor); pinta(q, x + k + g, y - k * 0.9, cor); }
        } else {
          pinta(q, x + k, y + g + (jeito === 'feliz' ? a / 2 - curva : curva - a / 2), cor);
        }
      }
    });
  }

  /* aberta: 1 ou 2. */
  function boca(ctx, q, r, aberta) {
    const [x, y] = r.b, w = Math.max(2, r.bx * (aberta > 1 ? 0.95 : 0.7)), a = Math.max(2, w * (aberta > 1 ? 0.95 : 0.5));
    tapar(q, x, y, r.bx + 1.5, Math.max(2, a * 0.6));
    for (let j = 0; j <= a; j += 0.5) for (let i = -w; i <= w; i += 0.5) {   // reta em cima, redonda embaixo, com a língua
      if ((i / w) ** 2 + (j / a) ** 2 <= 1) pinta(q, x + i, y - a * 0.3 + j, aberta > 1 && j > a * 0.55 ? ctx.cor.rosa : ctx.cor.boca);
    }
  }

  /* A cabeça na tela: os lados dela na altura do rosto, e o alto. */
  function cabeca(ctx, q) {
    const f = Math.round(ctx.altoDoRosto);
    let x0 = LADO, x1 = 0, y0 = LADO;
    for (let c = 0; c < CELULAS; c++) {
      if (!q[c]) continue;
      const x = c % LADO, y = c / LADO | 0;
      y0 = Math.min(y0, y);
      if (Math.abs(y - f) < 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    }
    return x1 < x0 ? { x0: 40, x1: 80, y0: 20, f } : { x0, x1, y0, f };
  }

  /* ---- enfeites, em volta da cabeça ---- */

  const enfeite = {
    ondas(ctx, q, b, k, forca) {
      for (const lado of [-1, 1]) {
        const maior = 6 + 2 * 6 + 1, borda = lado < 0 ? MEIO - vista(b.f) : MEIO + vista(b.f);
        const x = lado < 0 ? Math.max(b.x0 - 1, borda + maior) : Math.min(b.x1 + 1, borda - maior);
        for (let n = 0; n <= forca; n++) {
          const r = 6 + n * 6 + k % 2;
          for (let g = -48; g <= 48; g += 2) {
            const v = g * Math.PI / 180;
            for (const t of [0, 0.8]) pinta(q, x + lado * (r + t) * Math.cos(v), b.f + (r + t) * Math.sin(v), ctx.cor.azul);
          }
        }
      }
    },
    bolhas(ctx, q, b, k) {
      const vai = k % 4;
      if (vai > 0) carimbo(q, b.x1 - 4, b.f - 10, PONTO, ctx.cor.ambar);
      if (vai > 1) carimbo(q, b.x1 + 1, b.f - 18, PONTO, ctx.cor.ambar);
      if (vai > 2) carimbo(q, b.x1 + 5, b.f - 30, BOLA, ctx.cor.ambar);
    },
    giro(ctx, q, b, k) {
      const y = b.f - 16, x = Math.min(b.x1 + 9, MEIO + vista(y) - 11);
      for (let n = 0; n < 8; n++) if ((n + 8 - k) % 8 < 5) carimbo(q, x + 8 * Math.cos(n * TAU / 8), y + 8 * Math.sin(n * TAU / 8), PONTO, ctx.cor.ambar);
    },
    coracoes(ctx, q, b, k) {
      const sobe = v => ((k + v) % 8) * 2.6;
      carimbo(q, b.x0 - 10, b.f + 8 - sobe(0), CORACAO, ctx.cor.rosa);
      carimbo(q, b.x1 + 2, b.f + 4 - sobe(4), CORACAO, ctx.cor.rosa);
      carimbo(q, b.x1 - 6, b.f - 14 - sobe(2) / 2, CORACAOZINHO, ctx.cor.vermelho);
    },
    alerta(ctx, q, b, k) {
      if (k % 4 < 3) carimbo(q, b.x1 + 5, b.f - 18, ALERTA, ctx.cor.vermelho);
      carimbo(q, b.x0 - 7, b.f - 8 + (k % 8), GOTA, ctx.cor.azul);
    },
    sono(ctx, q, b, k) {
      if (k > 0) carimbo(q, b.x1 + 1, b.f - 8, ZINHO, ctx.cor.azul);
      if (k > 1) carimbo(q, b.x1 + 6, b.f - 20, Z, ctx.cor.azul);
      if (k > 2) carimbo(q, b.x1 + 2, b.f - 33, Z, ctx.cor.branco);
    },
    brilhos(ctx, q, b, k) {
      [[b.x0 - 9, b.f - 12, 0], [b.x1 + 2, b.f - 20, 1], [b.x1 + 4, b.f + 16, 2], [b.x0 - 11, b.f + 20, 3]].forEach(([x, y, v]) => {
        const f = (k + v) % 4;
        if (f < 3) carimbo(q, x + (f === 1 ? 0 : 2), y + (f === 1 ? 0 : 2), f === 1 ? BRILHO : BRILHINHO, ctx.cor.branco);
      });
    },
  };

  /* ---- uma imagem só: cada passo diz como o corpo está e o que se pinta por cima ---- */

  const fecha = (c, q, r, jeito) => { if (r && c.rosto.temOlhos) olhos(c, q, r, jeito); };
  const MOVIMENTOS = {
    idle: { n: 16, ms: 180, corpo: k => ({ sy: 1 + 0.014 * onda(k, 16), sx: 1 - 0.009 * onda(k, 16) }), depois: (c, q, r, b, k) => { if (k === 11) fecha(c, q, r, 'fechado'); } },
    listening: { n: 8, ms: 180, olhares: 3, tipo: TIPO.volume, corpo: k => ({ sy: 1.02, giro: 2 * onda(k, 8) }), depois: (c, q, r, b, k, olhar) => enfeite.ondas(c, q, b, k, olhar) },
    thinking: { n: 8, ms: 240, corpo: k => ({ giro: 3 + 1.4 * onda(k, 8), dx: onda(k, 8) }), depois: (c, q, r, b, k) => { if (k === 6) fecha(c, q, r, 'fechado'); enfeite.bolhas(c, q, b, k); } },
    working: { n: 8, ms: 180, corpo: k => ({ dy: -1.6 * Math.abs(onda(k, 8)), giro: 1.1 * onda(k, 4) }), depois: (c, q, r, b, k) => enfeite.giro(c, q, b, k) },
    speaking: { n: 6, ms: 180, olhares: 3, tipo: TIPO.boca, corpo: k => ({ dy: -1.4 * Math.abs(onda(k, 6)), giro: 1.4 * onda(k, 6) }), depois: (c, q, r, b, k, olhar) => { if (olhar) boca(c, q, r, olhar); } },
    happy: { n: 8, ms: 120, corpo: k => { const v = Math.abs(onda(k, 8)); return { dy: -8 * v, sy: v < 0.1 ? 0.94 : 1.01, sx: v < 0.1 ? 1.04 : 1 }; }, depois: (c, q, r, b, k) => { fecha(c, q, r, 'feliz'); enfeite.coracoes(c, q, b, k); } },
    boot: { n: 10, ms: 180, tipo: TIPO.para, corpo: k => { const v = Math.min(1, k / 4); return { sy: 0.62 + 0.38 * v + (k === 5 ? 0.05 : 0), sx: 1.18 - 0.18 * v }; }, depois: (c, q, r, b, k) => { if (k < 7) fecha(c, q, r, 'fechado'); if (k > 3 && k < 9) enfeite.brilhos(c, q, b, k); } },
    error: { n: 12, ms: 120, corpo: k => ({ dx: k < 6 ? 2.4 * (k % 2 ? 1 : -1) : 0, sy: 0.98, giro: -1.5 }), depois: (c, q, r, b, k) => { fecha(c, q, r, 'x'); enfeite.alerta(c, q, b, k); } },
    off: { n: 14, ms: 240, tipo: TIPO.para, corpo: k => ({ sy: 1 - 0.05 * Math.min(1, k / 7) - (k > 7 ? 0.008 * (k % 4 > 1) : 0), giro: 2 * Math.min(1, k / 7) }), depois: (c, q, r, b, k) => { if (k > 3) fecha(c, q, r, 'fechado'); if (k > 5) enfeite.sono(c, q, b, Math.min(3, (k - 5) >> 1)); } },
  };

  /* Os vídeos do Muse, e o estado da placa em que cada um toca. */
  const CLIPES = { idle: 'idle', waking: 'boot', working: 'working', making_something: 'working', waiting_for_subagents: 'thinking', milestone_level_up: 'happy' };
  /* Do maior para o menor arquivo: quantos quadros cada estado leva, quanto uma cor pode errar antes de mudar e, só no fim, para uma
   * imagem cheia de detalhes, menos cores. */
  const NIVEIS = [
    { idle: 48, outros: 48, boot: 40, firmeza: 0.045 },
    { idle: 48, outros: 48, boot: 32, firmeza: 0.055 },
    { idle: 48, outros: 40, boot: 24, firmeza: 0.055 },
    { idle: 48, outros: 34, boot: 20, firmeza: 0.055 },
    { idle: 48, outros: 30, boot: 18, firmeza: 0.06 },
    { idle: 40, outros: 26, boot: 16, firmeza: 0.06 },
    { idle: 40, outros: 24, boot: 15, firmeza: 0.06 },
    { idle: 40, outros: 22, boot: 14, firmeza: 0.06 },
    { idle: 40, outros: 20, boot: 14, firmeza: 0.06 },
    { idle: 36, outros: 18, boot: 13, firmeza: 0.065 },
    { idle: 30, outros: 15, boot: 12, firmeza: 0.07 },
    { idle: 24, outros: 12, boot: 10, firmeza: 0.08 },
    { idle: 16, outros: 9, boot: 8, firmeza: 0.09 },
    { idle: 10, outros: 6, boot: 6, firmeza: 0.12 },
    { idle: 10, outros: 6, boot: 6, firmeza: 0.12, cores: 16 },
    { idle: 8, outros: 5, boot: 5, firmeza: 0.14, cores: 10 },
    { idle: 6, outros: 4, boot: 4, firmeza: 0.16, cores: 6 },
  ];

  /* Miniaturas, para comparar quadros depressa. */
  const minis = new WeakMap();
  function miniatura(recorte) {
    let m = minis.get(recorte);
    if (m) return m;
    const d = recorte.img.data, e = P / 48;
    m = new Float32Array(48 * 48 * 3);
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) for (let j = 1; j < e; j += 3) for (let i = 1; i < e; i += 3) {
      const p = (y * e + j) * P + x * e + i, k = (y * 48 + x) * 3;
      if (recorte.dentro[p]) { m[k] += d[p * 4] / 9; m[k + 1] += d[p * 4 + 1] / 9; m[k + 2] += d[p * 4 + 2] / 9; }
    }
    minis.set(recorte, m);
    return m;
  }
  const diferenca = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };

  /* O quadro que mais se parece com todos os outros: o jeito normal do personagem. */
  function tipico(quadros) {
    const m = quadros.map(miniatura), soma = m.map(a => m.reduce((s, b) => s + diferenca(a, b), 0));
    return soma.indexOf(Math.min(...soma));
  }

  /* Até `quantos` quadros de um clipe, [{i, dura}], com o clipe inteiro no mesmo tempo: saem os que menos fazem falta,
   * porque quase nada se mexeu neles, e o anterior dura mais. Nenhum dura mais que três. */
  function escolher(quadros, quantos) {
    const fica = quadros.map((_, i) => i), fim = quadros.length;
    while (fica.length > Math.max(2, quantos)) {
      let menor = Infinity, qual = -1;
      for (const teto of [3, fim]) {
        for (let k = 1; k < fica.length; k++) {
          const ate = k + 1 < fica.length ? fica[k + 1] : fim;
          if (ate - fica[k - 1] > teto) continue;
          let falta = 0;
          for (let i = fica[k]; i < ate; i++) falta += diferenca(miniatura(quadros[i]), miniatura(quadros[fica[k - 1]]));
          if (falta < menor) { menor = falta; qual = k; }
        }
        if (qual > 0) break;
      }
      fica.splice(qual, 1);
    }
    return fica.map((i, k) => ({ i, dura: (k + 1 < fica.length ? fica[k + 1] : fim) - i }));
  }

  /* Acordar toca uma vez: até o quadro em que ele já está como no estado parado. */
  function acordar(quadros, neutro) {
    const alvo = miniatura(neutro), d = quadros.map(q => diferenca(miniatura(q), alvo)), piso = Math.min(...d);
    const fim = d.findIndex((v, i) => i > 5 && v < piso * 1.25 + 0.5);
    return quadros.slice(0, fim < 0 ? quadros.length : fim + 1);
  }

  /* O trecho mais calmo do parado, de frente e que emenda: é sobre ele que o personagem fala, ouve e dorme. */
  function calmo(quadros, trilha) {
    const n = quadros.length, bom = trilha.map(o => Math.abs(o.dx) + Math.abs(o.dy) < 9 && o.erro < 5), menor = Math.min(12, n);
    let melhor = null;
    for (let a = 0; a + menor <= n; a++) for (let l = menor; a + l <= n && bom[a + l - 1]; l++) {
      if (!bom.slice(a, a + menor).every(Boolean)) break;
      const nota = diferenca(miniatura(quadros[a]), miniatura(quadros[(a + l) % n])) - l * 0.04;
      if (!melhor || nota < melhor.nota) melhor = { nota, de: a, ate: a + l };
    }
    return melhor || { de: 0, ate: n };
  }

  /* ---- remendos ---- */

  /* O que mudou entre um quadro e ele pintado. */
  function remendo(antes, depois) {
    let x0 = LADO, x1 = -1, y0 = LADO, y1 = -1;
    for (let c = 0; c < CELULAS; c++) if (antes[c] !== depois[c] && depois[c]) { const x = c % LADO, y = c / LADO | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = y; }
    if (x1 < 0) return null;
    const l = x1 - x0 + 1, a = y1 - y0 + 1, cel = new Uint8Array(l * a);
    for (let y = 0; y < a; y++) for (let x = 0; x < l; x++) { const c = (y0 + y) * LADO + x0 + x; if (antes[c] !== depois[c]) cel[y * l + x] = depois[c]; }
    return { x: x0, y: y0, l, a, cel };
  }

  /* O mesmo remendo em outro lugar, sem o que sair da tela. */
  function mover(r, dx, dy) {
    if (!r) return null;
    const x = Math.max(0, r.x + dx), y = Math.max(0, r.y + dy), l = Math.min(LADO, r.x + dx + r.l) - x, a = Math.min(LADO, r.y + dy + r.a) - y;
    if (l < 1 || a < 1) return null;
    if (l === r.l && a === r.a) return { x, y, l, a, cel: r.cel };
    const cel = new Uint8Array(l * a);
    for (let j = 0; j < a; j++) for (let i = 0; i < l; i++) cel[j * l + i] = r.cel[(y - r.y - dy + j) * r.l + x - r.x - dx + i];
    return { x, y, l, a, cel };
  }

  /* Muda quando o mesmo avatar passa a sair diferente daqui: o que ficou pronto no navegador é então refeito. */
  const RECEITA = 1;

  const reduzidos = new WeakMap();    // recorte → {chave, movimentos}: refazer só o rosto ou o nome não reduz tudo de novo
  function reduz(rec, q, m, detalhe) {
    const chave = `${q.escala}|${q.cx}|${q.pe}|${q.chao}|${detalhe}`, k = `${m.dx || 0}|${m.dy || 0}|${m.sx || 1}|${m.sy || 1}|${m.giro || 0}`;
    let r = reduzidos.get(rec);
    if (!r || r.chave !== chave) reduzidos.set(rec, r = { chave, movimentos: new Map() });
    if (!r.movimentos.has(k)) r.movimentos.set(k, reduzir(rec, q, m, detalhe));
    return r.movimentos.get(k);
  }

  /* projeto: {nome, fontes: {clipe: {quadros: [recorte], ms}}, neutro, caixa, rosto, achados, trocas: {estado: {quadros, ms, caixa}},
   * ajustes, espaco, nivel, desistir}. Fica com o maior tamanho que cabe, e começa a procurar pelo `nivel`, que é o que serviu da última vez. Volta {bytes,
   * origem: {estado: 'muse' | 'criada' | 'sua'}, nivel}, ou null se desistir() disse que sim no meio. */
  async function criar(projeto, avisar) {
    const { fontes, neutro, rosto, achados, trocas, ajustes } = projeto, q0 = enquadrar(projeto.caixa, ajustes);
    const respira = () => new Promise(r => setTimeout(r));
    const vivo = fontes.idle && fontes.idle.quadros.length > 1, trilha = achados && achados.trilhas.idle;
    const altoDoRosto = posicao(q0, {}, 0, rosto.temOlhos ? (rosto.e.y + rosto.d.y) / 2 : projeto.caixa.y0 + (projeto.caixa.y1 - projeto.caixa.y0) * 0.35)[1];
    const noRosto = m => {
      const pos = p => posicao(q0, m, p.x, p.y), e = q0.escala / 2;
      return { e: pos(rosto.e), d: pos(rosto.d), b: pos(rosto.boca), rx: rosto.olho * e, ry: rosto.olhoAlto * e, bx: Math.max(2, rosto.bocaLarga * e) };
    };

    /* O rosto de outro quadro, já em quadradinhos: {cel, onde}. */
    const doVideo = (achado, janelas) => {
      const t = Muse.transplantar(neutro, rosto, janelas, achados.pele, achado, fontes[achado.clipe].quadros[achado.quadro]);
      const cel = reduzir(t.recorte, q0, {}, ajustes.detalhe), onde = new Uint8Array(CELULAS);
      for (let i = 0; i < P * P; i++) {
        if (!t.onde[i]) continue;
        const [x, y] = posicao(q0, {}, i % P + 0.5, (i / P | 0) + 0.5);
        if (x >= 0 && y >= 0 && x < LADO && y < LADO) onde[(y | 0) * LADO + (x | 0)] = 1;
      }
      return { cel, onde };
    };
    const usa = { fechados: vivo && rosto.temOlhos && achados && achados.fechados ? doVideo(achados.fechados, achados.janelas.olhos) : null,
      bocas: vivo && rosto.temBoca && achados && achados.bocas ? achados.bocas.map(a => doVideo(a, achados.janelas.boca)) : null };

    let bom = null, naoCabe = -1;     // o melhor que já coube, e o último nível que não
    for (let nivel = projeto.nivel || 0; nivel < NIVEIS.length;) {
      const conta = NIVEIS[nivel], cenas = [], origem = {}, toca = Object.fromEntries(Muse.ESTADOS.map(e => [e, []])), clipes = [], passos = [], remendos = [];
      /* Uma cena são os quadros que se seguem, e o grupo das cores: {grupo, quadros: [{rec, q, m, ms}]}. */
      const cena = (grupo, quadros) => { cenas.push({ grupo, quadros }); return cenas.at(-1); };
      const planos = [];              // {estado, cena, passos: [{k, ms}], tipo, olhares, pinta}
      const doClipe = new Map();      // dois clipes iguais são um só
      const tocar = (estado, grupo, fonte, q, quantos, para = false) => {
        if (doClipe.has(fonte)) { planos.push({ estado, igual: doClipe.get(fonte) }); return; }
        const quadros = para ? acordar(fonte.quadros, neutro) : fonte.quadros;
        const c = cena(grupo, escolher(quadros, quantos).map(({ i, dura }) => ({ rec: quadros[i], q, m: {}, i, ms: dura * fonte.ms })));
        const plano = { estado, cena: c, passos: c.quadros.map((s, k) => ({ k, ms: s.ms })), tipo: para ? TIPO.para : TIPO.repete, olhares: 1 };
        planos.push(plano);
        doClipe.set(fonte, plano);
      };
      const animar = (estado, rec, q, grupo, meuRosto) => {
        const v = MOVIMENTOS[estado], c = cena(grupo, Array.from({ length: v.n }, (_, k) => ({ rec, q, m: v.corpo(k), ms: v.ms })));
        const olhares = v.olhares && (estado !== 'speaking' || (meuRosto && rosto.temBoca)) ? v.olhares : 1;
        planos.push({ estado, cena: c, passos: c.quadros.map((_, k) => ({ k, ms: v.ms })), tipo: olhares === 1 && v.olhares ? TIPO.repete : v.tipo || TIPO.repete, olhares,
          pinta: (ctx, cel, k, olhar) => v.depois(ctx, cel, meuRosto ? noRosto(v.corpo(k)) : null, cabeca(ctx, cel), k, olhar) });
      };

      let parado = null, trecho = null;
      if (vivo) {
        trecho = trilha ? calmo(fontes.idle.quadros, trilha) : { de: 0, ate: fontes.idle.quadros.length };
        tocar('idle', 'eu', fontes.idle, q0, conta.idle);
        parado = planos[0].cena;
      }
      /* Os passos do parado dentro do trecho calmo, com o que se desenha por cima. */
      const sobre = (estado, tipo, olhares, quantos, camadas) => {
        let ks = parado.quadros.map((_, k) => k).filter(k => parado.quadros[k].i >= trecho.de && parado.quadros[k].i < trecho.ate);
        if (ks.length < 4) ks = parado.quadros.map((_, k) => k);
        ks = Array.from({ length: Math.min(quantos, ks.length) }, (_, i) => ks[i]);
        planos.push({ estado, cena: parado, passos: ks.map(k => ({ k, ms: parado.quadros[k].ms })), tipo, olhares, camadas });
      };
      const cobre = {
        listening: () => sobre('listening', TIPO.volume, 3, 99, (c, s) => [c.ondas(s, 0), c.ondas(s, 1), c.ondas(s, 2)]),
        speaking: () => (rosto.temBoca ? sobre('speaking', TIPO.boca, (usa.bocas ? usa.bocas.length : 2) + 1, 99, (c, s) => [null, ...c.bocas(s)]) : animar('speaking', neutro, q0, 'eu', false)),
        error: () => sobre('error', TIPO.repete, 1, 16, (c, s, n) => [c.dorme(s), c.alerta(s, n)]),
        off: () => sobre('off', TIPO.para, 1, 24, (c, s, n) => [n > 2 ? c.dorme(s) : null, n > 6 ? c.sono(s, Math.min(3, (n - 3) >> 2)) : null]),
      };
      for (const estado of Muse.ESTADOS) {
        const sua = trocas[estado];
        if (sua) {
          origem[estado] = 'sua';
          for (let i = planos.length - 1; i >= 0; i--) if (planos[i].estado === estado) { if (estado === 'idle') planos[i].estado = null; else planos.splice(i, 1); }
          const q = enquadrar(sua.caixa, ajustes);
          if (sua.quadros.length > 1) tocar(estado, estado, sua, q, conta.outros, estado === 'boot' || estado === 'off');
          else animar(estado, sua.quadros[0], q, estado, false);
          continue;
        }
        const doMuse = Object.keys(CLIPES).filter(c => CLIPES[c] === estado && fontes[c] && fontes[c].quadros.length > 1);
        origem[estado] = doMuse.length ? 'muse' : 'criada';
        if (estado === 'idle' && vivo) continue;
        for (const c of doMuse) tocar(estado, c, fontes[c], q0, estado === 'boot' ? conta.boot : conta.outros, estado === 'boot');
        if (doMuse.length) continue;
        if (vivo && cobre[estado]) cobre[estado](); else animar(estado, neutro, q0, 'eu', true);
      }

      /* Reduzir, e escolher as cores de cada grupo. */
      const grupos = new Map();
      for (const [i, c] of cenas.entries()) {
        for (const [k, s] of c.quadros.entries()) {
          s.cel = reduz(s.rec, s.q, s.m, ajustes.detalhe);
          if (k % 6 === 5) { avisar((nivel + (i + k / c.quadros.length) / cenas.length * 0.7) / (nivel + 1.5)); await respira(); if (projeto.desistir()) return null; }
        }
        if (!grupos.has(c.grupo)) grupos.set(c.grupo, []);
        grupos.get(c.grupo).push(c);
      }
      const paletas = [];
      for (const [nome, cs] of grupos) {
        const enfeita = planos.some(p => cs.includes(p.cena) && (p.pinta || p.camadas)), meus = enfeita ? Object.entries(ENFEITES).filter(([n]) => !vivo || nome !== 'eu' || !usa.bocas || !['boca', 'rosa', 'tinta', 'ambar'].includes(n)) : [];
        const todos = cs.flatMap(c => c.quadros.map(s => s.cel));
        if (nome === 'eu') for (const u of [usa.fechados, ...(usa.bocas || [])]) if (u) for (let i = 0; i < 6; i++) todos.push(u.cel.filter((_, c) => u.onde[c]));
        const cores = [[0, 0, 0], ...paleta(todos, Math.min(conta.cores || Infinity, Muse.CORES_MAX - 1 - meus.length))], usadas = cores.length, cor = {};
        for (const [n, rgb] of meus) { cor[n] = cores.length; cores.push(rgb); }
        const ctx = { cores, cor, rosto, altoDoRosto, tab: tabela(cores, usadas) };
        cs.ctx = ctx;
        ctx.numero = paletas.length;
        paletas.push(Array.from({ length: Muse.CORES_MAX }, (_, i) => cores[i] || [0, 0, 0]));
        for (const c of cs) {
          c.ctx = ctx;
          let antes = null;
          for (const s of c.quadros) { antes = mapear(s.cel, ctx.tab, antes, conta.firmeza); s.num = antes.num; }
        }
        await respira();
        if (projeto.desistir()) return null;
      }

      /* Os remendos sobre o parado, que andam com o rosto. */
      const camadasDe = ctx => {
        const base = mapear(reduz(neutro, q0, {}, ajustes.detalhe), ctx.tab).num, r = noRosto({}), cab = cabeca(ctx, base), feitos = new Map();
        const feito = (k, f) => { if (!feitos.has(k)) feitos.set(k, f()); return feitos.get(k); };
        const pintado = f => { const c = base.slice(); f(c); return remendo(base, c); };
        const trazido = u => { const c = new Uint8Array(CELULAS); for (let i = 0; i < CELULAS; i++) if (u.onde[i] && u.cel[i]) c[i] = ctx.tab.achar(u.cel[i]).tinta; return remendo(new Uint8Array(CELULAS), c); };
        const junto = (rem, s) => { const o = trilha ? trilha[s.i] : { dx: 0, dy: 0 }; return mover(rem, Math.round(o.dx * q0.escala), Math.round(o.dy * q0.escala)); };
        const olho = feito('olhos', () => (!rosto.temOlhos ? null : usa.fechados ? trazido(usa.fechados) : pintado(c => olhos(ctx, c, r, 'fechado'))));
        const labios = feito('bocas', () => (!rosto.temBoca ? [] : usa.bocas ? usa.bocas.map(trazido) : [1, 2].map(a => pintado(c => boca(ctx, c, r, a)))));
        return {
          dorme: s => junto(olho, s),
          bocas: s => labios.map(l => junto(l, s)),
          ondas: (s, n) => feito(`o${n}${s.i >> 1 & 1}`, () => pintado(c => enfeite.ondas(ctx, c, cab, s.i >> 1 & 1, n))),
          alerta: (s, n) => feito(`a${n % 8}`, () => pintado(c => enfeite.alerta(ctx, c, cab, n % 8))),
          sono: (s, n) => feito(`s${n}`, () => pintado(c => enfeite.sono(ctx, c, cab, n))),
        };
      };

      /* Montar: os quadros das cenas em fila, e os clipes com os seus passos. */
      const quadros = [];
      for (const c of cenas) {
        const inicios = new Set(planos.filter(p => p.cena === c).map(p => p.passos[0].k));
        c.primeiro = quadros.length;
        let fila = 0;
        c.quadros.forEach((s, k) => { const segue = k > 0 && !inicios.has(k) && ++fila < Muse.CORRENTE; if (!segue) fila = 0; quadros.push({ cel: s.num, segue }); });
      }
      const pecas = new Map();
      const por = lista => { const k = lista.map(r => (r ? `${r.x},${r.y},${r.l},${r.a},${r.cel.join('')}` : '')).join(';'); if (!pecas.has(k)) { pecas.set(k, remendos.length); remendos.push(...lista); } return pecas.get(k); };
      for (const p of planos) {
        if (!p.igual) {
          p.numero = clipes.length;
          const ctx = p.cena.ctx, camadas = p.camadas && (ctx.camadas = ctx.camadas || camadasDe(ctx));
          clipes.push({ primeiro: passos.length, passos: p.passos.length, tipo: p.tipo, olhares: p.olhares, paleta: ctx.numero });
          p.passos.forEach(({ k, ms }, n) => {
            const s = p.cena.quadros[k];
            let lista = [], fixos = 0;
            if (p.camadas) { lista = p.camadas(camadas, s, n); if (p.olhares === 1) { lista = lista.filter(Boolean); fixos = lista.length; } } else if (p.pinta) {
              for (let olhar = 0; olhar < p.olhares; olhar++) { const c = s.num.slice(); p.pinta(ctx, c, k, olhar); lista.push(remendo(s.num, c)); }
              if (p.olhares === 1) { lista = lista.filter(Boolean); fixos = lista.length; }
            }
            passos.push({ quadro: p.cena.primeiro + k, ms, remendo: lista.length ? por(lista) : 0, fixos });
          });
        }
        if (p.estado) toca[p.estado].push(p.igual ? p.igual.numero : p.numero);
      }
      const bytes = Muse.montar({ nome: projeto.nome, paletas, quadros, remendos, passos, clipes, toca });
      avisar((nivel + 1) / (nivel + 1.5));
      await respira();
      if (bytes.length <= projeto.espaco) {
        bom = { bytes, origem, nivel };
        if (--nivel > naoCabe) continue;   // talvez um maior também caiba
        return bom;
      }
      if (bom) return bom;
      naoCabe = nivel;
      const sobra = bytes.length / projeto.espaco;   // muito acima, não adianta tentar os vizinhos
      nivel = Math.max(nivel + 1, Math.min(NIVEIS.length - 1, nivel + (sobra > 1.7 ? 4 : sobra > 1.35 ? 2 : 1)));
    }
    throw new Error('O avatar não coube na memória da placa.');
  }

  Object.assign(Muse, { criar, RECEITA, MOVIMENTOS, CLIPES, tipico });
})(window.Muse);

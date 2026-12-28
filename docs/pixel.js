/* De imagem lisa para pixel art: 120 x 120 quadradinhos, 31 cores, e sem cintilar de um quadro para o outro. */
'use strict';

(function (Muse) {
  const { P, LADO, CELULAS } = Muse;
  const FINO = 4;                     // pontos por quadradinho, em cada direção, antes de reduzir
  const G = LADO * FINO, N = FINO * FINO;
  const MEIO = LADO / 2;

  /* OKLab: distância entre cores parecida com a que o olho vê. De tabela, para 65 mil cores. */
  const LAB = new Float32Array(65536 * 3);
  const linear = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  for (let k = 0; k < 65536; k++) {
    const r = linear((k >> 11) * 255 / 31), g = linear((k >> 5 & 63) * 255 / 63), b = linear((k & 31) * 255 / 31);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    LAB[k * 3] = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    LAB[k * 3 + 1] = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    LAB[k * 3 + 2] = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  }
  const chave = (r, g, b) => (r >> 3) << 11 | (g >> 2) << 5 | b >> 3;
  const reta = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
  const oklab = (r, g, b) => { const k = chave(r, g, b) * 3; return [LAB[k], LAB[k + 1], LAB[k + 2]]; };
  const dist = (a, b) => { const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return x * x + y * y + z * z; };

  /* Onde o personagem fica: o mesmo tamanho em todas as poses, tirado do quadro neutro. Um retrato, que a borda de
   * baixo da imagem corta, enche a tela como veio; quem aparece inteiro cabe no círculo, com um respiro em volta. */
  function enquadrar(caixa, ajustes) {
    const retrato = caixa.y1 > P - 6, l = (caixa.x1 - caixa.x0) / 2, a = (caixa.y1 - caixa.y0) / 2;
    const escala = (retrato ? LADO / P : Math.min(56 / Math.hypot(l, a), 52 / a)) * ajustes.zoom;
    if (retrato) return { retrato, cx: P / 2, pe: P, escala, chao: caixa.y0 * LADO / P + (P - caixa.y0) * escala + ajustes.altura };
    return { retrato, cx: (caixa.x0 + caixa.x1) / 2, pe: caixa.y1, escala, chao: MEIO + a * escala + ajustes.altura };
  }

  /* Um ponto da fonte, em quadradinhos, depois do movimento m = {dx, dy, sx, sy, giro}. */
  function posicao(q, m, x, y) {
    const u = (x - q.cx) * q.escala * (m.sx || 1), v = (y - q.pe) * q.escala * (m.sy || 1), g = (m.giro || 0) * Math.PI / 180;
    return [MEIO + (m.dx || 0) + u * Math.cos(g) - v * Math.sin(g), q.chao + (m.dy || 0) + u * Math.sin(g) + v * Math.cos(g)];
  }

  const grande = Muse.tela(G), gx = grande.getContext('2d', { willReadFrequently: true });
  const folha = Muse.tela(P), fx = folha.getContext('2d');
  const pontos = new Uint32Array(G * G), camada = new ImageData(P, P), camada32 = new Uint32Array(camada.data.buffer);
  const OPACO = 0xFF000000;

  /* A fonte do tamanho da tela, 4 x 4 pontos por quadradinho, em `pontos`. Quando ela já está nessa escala, só copia. */
  function ampliar({ img, dentro, escuro }, q, m) {
    const d = new Uint32Array(img.data.buffer), fora = escuro ? OPACO : 0;
    const dx = q.cx - MEIO * FINO, dy = q.pe - q.chao * FINO;
    if (Math.abs(q.escala * FINO - 1) < 1e-6 && !m.dx && !m.dy && !m.giro && (m.sx || 1) === 1 && (m.sy || 1) === 1) {
      const ox = Math.round(dx), oy = Math.round(dy);
      for (let y = 0, i = 0; y < G; y++) for (let x = 0; x < G; x++, i++) {
        const u = x + ox, v = y + oy, k = v * P + u;
        pontos[i] = u < 0 || v < 0 || u >= P || v >= P ? 0 : dentro[k] ? d[k] | OPACO : fora;
      }
      return;
    }
    for (let i = 0; i < P * P; i++) camada32[i] = dentro[i] ? d[i] | OPACO : fora;
    fx.putImageData(camada, 0, 0);
    gx.setTransform(1, 0, 0, 1, 0, 0);
    gx.clearRect(0, 0, G, G);
    gx.imageSmoothingQuality = 'high';
    gx.translate((MEIO + (m.dx || 0)) * FINO, (q.chao + (m.dy || 0)) * FINO);
    gx.rotate((m.giro || 0) * Math.PI / 180);
    gx.scale(q.escala * FINO * (m.sx || 1), q.escala * FINO * (m.sy || 1));
    gx.drawImage(folha, -q.cx, -q.pe);
    pontos.set(new Uint32Array(gx.getImageData(0, 0, G, G).data.buffer));
  }

  /* Cada quadradinho fica com a cor de um dos seus pontos: a que melhor fala por todos, com mais voz para quem foge da
   * vizinhança, como um traço ou um brilho. Misturar os pontos borraria os contornos. Volta um inteiro RGBA por
   * quadradinho, 0 onde não há nada. */
  function reduzir(recorte, q, m, detalhe) {
    ampliar(recorte, q, m);
    const saida = new Uint32Array(CELULAS), media = new Float32Array(CELULAS * 3), cheio = new Uint8Array(CELULAS), ks = new Int32Array(CELULAS * N);
    for (let c = 0; c < CELULAS; c++) {
      const de = (c / LADO | 0) * FINO * G + (c % LADO) * FINO;
      let n = 0, l = 0, a = 0, b = 0;
      for (let j = 0; j < N; j++) {
        const p = pontos[de + (j >> 2) * G + (j & 3)];
        if (p >>> 24 < 128) continue;
        const k = chave(p & 255, p >> 8 & 255, p >> 16 & 255) * 3;
        ks[c * N + n++] = k;
        l += LAB[k]; a += LAB[k + 1]; b += LAB[k + 2];
      }
      if (n * 2 < N) continue;
      cheio[c] = n;
      media[c * 3] = l / n; media[c * 3 + 1] = a / n; media[c * 3 + 2] = b / n;
    }
    const peso = new Float32Array(N), cores = new Uint32Array(N), pl = new Float32Array(N), pa = new Float32Array(N), pb = new Float32Array(N);
    for (let c = 0; c < CELULAS; c++) {
      const n = cheio[c];
      if (!n) continue;
      const x = c % LADO, y = c / LADO | 0, de = y * FINO * G + x * FINO, ml = media[c * 3], ma = media[c * 3 + 1], mb = media[c * 3 + 2];
      let r = 0, g = 0, b = 0, longe = 0, i = 0;
      for (let j = 0; j < N; j++) {
        const p = pontos[de + (j >> 2) * G + (j & 3)];
        if (p >>> 24 < 128) continue;
        const k = ks[c * N + i], u = LAB[k] - ml, v = LAB[k + 1] - ma, w = LAB[k + 2] - mb;
        pl[i] = LAB[k]; pa[i] = LAB[k + 1]; pb[i] = LAB[k + 2];
        cores[i++] = p;
        r += p & 255; g += p >> 8 & 255; b += p >> 16 & 255;
        longe = Math.max(longe, u * u + v * v + w * w);
      }
      if (longe < 0.0006 || !detalhe) { saida[c] = (OPACO | (b / n + 0.5) << 16 | (g / n + 0.5) << 8 | (r / n + 0.5)) >>> 0; continue; }
      let vl = 0, va = 0, vb = 0, vn = 0;
      for (let j = Math.max(0, y - 1); j <= Math.min(LADO - 1, y + 1); j++) for (let h = Math.max(0, x - 1); h <= Math.min(LADO - 1, x + 1); h++) {
        const k = j * LADO + h;
        if (cheio[k]) { vl += media[k * 3]; va += media[k * 3 + 1]; vb += media[k * 3 + 2]; vn++; }
      }
      vl /= vn; va /= vn; vb /= vn;
      let soma = 0;
      for (let j = 0; j < n; j++) soma += peso[j] = reta(pl[j] - vl, pa[j] - va, pb[j] - vb);
      for (let j = 0; j < n; j++) peso[j] = 1 + detalhe * peso[j] * n / (soma + 0.001 * n);
      let melhor = 1e9, qual = 0;
      for (let h = 0; h < n; h++) {
        const hl = pl[h], ha = pa[h], hb = pb[h];
        let s = 0;
        for (let j = 0; j < n && s < melhor; j++) s += peso[j] * reta(pl[j] - hl, pa[j] - ha, pb[j] - hb);
        if (s < melhor) { melhor = s; qual = h; }
      }
      saida[c] = cores[qual];
    }
    return saida;
  }

  /* As `quantas` cores que melhor contam todos os quadros, por k-médias em OKLab, da mais escura à mais clara. Começo e
   * fim sempre iguais: o mesmo avatar dá sempre o mesmo arquivo. */
  function paleta(quadros, quantas) {
    const caixas = new Map();
    for (const q of quadros) for (const p of q) {
      if (!p) continue;
      const r = p & 255, g = p >> 8 & 255, b = p >> 16 & 255, k = (r >> 3) << 10 | (g >> 3) << 5 | b >> 3, c = caixas.get(k);
      if (c) { c.n++; c.r += r; c.g += g; c.b += b; } else caixas.set(k, { n: 1, r, g, b });
    }
    const PRETO = [0, 0, 0];
    const lista = [...caixas.values()].map(c => ({ w: Math.sqrt(c.n), lab: oklab(c.r / c.n, c.g / c.n, c.b / c.n), rgb: [c.r / c.n, c.g / c.n, c.b / c.n] }))
      .filter(p => dist(p.lab, PRETO) > 0.004);   // o preto já existe: é a tela apagada
    if (!lista.length) return [];
    const centros = [lista.reduce((a, b) => b.w > a.w ? b : a).lab], longe = lista.map(p => dist(p.lab, centros[0]));
    while (centros.length < Math.min(quantas, lista.length)) {
      let i = 0;
      for (let k = 1; k < lista.length; k++) if (longe[k] * lista[k].w > longe[i] * lista[i].w) i = k;
      if (longe[i] < 1e-5) break;
      centros.push(lista[i].lab);
      lista.forEach((p, k) => { longe[k] = Math.min(longe[k], dist(p.lab, lista[i].lab)); });
    }
    let cores = [];
    for (let volta = 0; volta < 16; volta++) {
      const soma = centros.map(() => [0, 0, 0, 0, 0, 0, 0]);
      for (const p of lista) {
        let m = 0, d = 1e9;
        centros.forEach((c, k) => { const v = dist(p.lab, c); if (v < d) { d = v; m = k; } });
        const s = soma[m];
        s[0] += p.w;
        for (let k = 0; k < 3; k++) { s[1 + k] += p.lab[k] * p.w; s[4 + k] += p.rgb[k] * p.w; }
      }
      cores = [];
      soma.forEach((s, k) => {
        if (!s[0]) return;
        centros[k] = [s[1] / s[0], s[2] / s[0], s[3] / s[0]];
        cores.push([Math.round(s[4] / s[0]), Math.round(s[5] / s[0]), Math.round(s[6] / s[0])]);
      });
    }
    const claro = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    return cores.sort((a, b) => claro(a) - claro(b));
  }

  /* cores: [preto, ...], das quais só as primeiras `usadas` são do personagem. Prepara a procura da mais próxima. */
  function tabela(cores, usadas) {
    const labs = cores.map(c => oklab(...c)), perto = new Map();
    const achar = p => {
      const k = chave(p & 255, p >> 8 & 255, p >> 16 & 255);
      let r = perto.get(k);
      if (!r) {
        const lab = [LAB[k * 3], LAB[k * 3 + 1], LAB[k * 3 + 2]], d = labs.map(c => Math.sqrt(dist(lab, c)));
        r = { d, m: 0, tinta: 1 };      // tinta: a mais próxima sem contar o preto da tela, que num remendo é transparente
        for (let n = 1; n < usadas; n++) { if (d[n] < d[r.m]) r.m = n; if (d[n] < d[r.tinta]) r.tinta = n; }
        perto.set(k, r);
      }
      return r;
    };
    return { cores, usadas, achar };
  }

  /* Troca cada quadradinho pelo número da cor mais próxima. Um que só mudou por ruído fica com a cor que tinha: não
   * cintila, e o arquivo encolhe. `antes` é o resultado do quadro anterior, {num, de, espera}: a cor de cada um, o que havia na
   * imagem quando ela foi escolhida, e há quantos quadros ela já não é a mais próxima. O ruído vai e volta. O que mudou de
   * verdade não volta, e a cor velha seria um rastro: o branco do olho na pele, quando a cabeça vira. */
  const RUIDO = 0.04, PACIENCIA = 1;
  function mapear(cel, tab, antes, firmeza) {
    const num = new Uint8Array(CELULAS), de = new Uint32Array(CELULAS), espera = new Uint8Array(CELULAS);
    for (let c = 0; c < CELULAS; c++) {
      if (!cel[c] || (c % LADO - MEIO + 0.5) ** 2 + ((c / LADO | 0) - MEIO + 0.5) ** 2 > 60.5 * 60.5) continue;   // fora do círculo não se vê
      const r = tab.achar(cel[c]);
      if (antes) {
        const velho = antes.num[c], d = r.d[velho] - r.d[r.m];
        espera[c] = d < 0.012 ? 0 : antes.espera[c] + 1;
        if (espera[c] <= PACIENCIA && (d < firmeza * 0.3 || (d < firmeza * 1.5 && antes.de[c] && longe(antes.de[c], cel[c]) < Math.min(firmeza, RUIDO)))) { num[c] = velho; de[c] = antes.de[c] || cel[c]; continue; }
        espera[c] = 0;
      }
      /* Entre duas cores quase iguais, a do vizinho: uma área lisa fica lisa. */
      const oeste = c % LADO ? num[c - 1] : 0, norte = c >= LADO ? num[c - LADO] : 0, folga = r.d[r.m] + firmeza * 0.25;
      num[c] = oeste && r.d[oeste] < folga ? oeste : norte && r.d[norte] < folga ? norte : r.m;
      de[c] = cel[c];
    }
    return { num, de, espera };
  }
  const longe = (p, q) => {
    const a = chave(p & 255, p >> 8 & 255, p >> 16 & 255) * 3, b = chave(q & 255, q >> 8 & 255, q >> 16 & 255) * 3;
    return reta(LAB[a] - LAB[b], LAB[a + 1] - LAB[b + 1], LAB[a + 2] - LAB[b + 2]);
  };

  Object.assign(Muse, { enquadrar, posicao, reduzir, paleta, tabela, mapear });
})(window.Muse);

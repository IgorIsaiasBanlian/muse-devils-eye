/* De imagem lisa para pixel art: 64 x 64 quadradinhos, poucas cores, e sem cintilar de um quadro para o outro. */
'use strict';

(function (Muse) {
  const { P, LADO, CELULAS } = Muse;
  const FINO = 4;                     // pontos por quadradinho, em cada direção, antes de reduzir
  const G = LADO * FINO;
  const PES = 58;                     // a linha dos pés, em quadradinhos: a mesma do personagem original

  const LINEAR = Float32Array.from({ length: 256 }, (_, v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

  /* OKLab: distância entre cores parecida com a que o olho vê. */
  function oklab(r, g, b) {
    r = LINEAR[r]; g = LINEAR[g]; b = LINEAR[b];
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
  }
  const dist = (a, b) => { const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return x * x + y * y + z * z; };

  /* Onde o personagem fica: o mesmo tamanho e o mesmo chão em todas as poses. Tudo sai do quadro neutro. */
  function enquadrar(caixa, ajustes) {
    const l = caixa.x1 - caixa.x0, a = caixa.y1 - caixa.y0, escala = Math.min(ajustes.tamanho / a, 56 / l);
    return { cx: (caixa.x0 + caixa.x1) / 2, pe: caixa.y1, escala, chao: PES + ajustes.altura };
  }

  /* Um ponto da fonte, em quadradinhos, depois do movimento m = {dx, dy, sx, sy, giro}. */
  function posicao(q, m, x, y) {
    const u = (x - q.cx) * q.escala * (m.sx || 1), v = (y - q.pe) * q.escala * (m.sy || 1), g = (m.giro || 0) * Math.PI / 180;
    return [32 + (m.dx || 0) + u * Math.cos(g) - v * Math.sin(g), q.chao + (m.dy || 0) + u * Math.sin(g) + v * Math.cos(g)];
  }

  const grande = Muse.tela(G), gx = grande.getContext('2d', { willReadFrequently: true });
  const folha = Muse.tela(P), fx = folha.getContext('2d');

  /* Reduz guardando os detalhes: em cada quadradinho pesa mais o ponto que foge da média dele, como um olho ou um
   * brilho (a ideia é de Weber e outros, "Rapid, Detail-Preserving Image Downscaling", 2016). Volta RGBA. */
  function reduzir(img, q, m, detalhe) {
    fx.putImageData(img, 0, 0);
    gx.setTransform(1, 0, 0, 1, 0, 0);
    gx.clearRect(0, 0, G, G);
    gx.imageSmoothingQuality = 'high';
    gx.translate((32 + (m.dx || 0)) * FINO, (q.chao + (m.dy || 0)) * FINO);
    gx.rotate((m.giro || 0) * Math.PI / 180);
    gx.scale(q.escala * FINO * (m.sx || 1), q.escala * FINO * (m.sy || 1));
    gx.drawImage(folha, -q.cx, -q.pe);
    const d = gx.getImageData(0, 0, G, G).data, saida = new Uint8ClampedArray(CELULAS * 4), media = new Float32Array(CELULAS * 4);
    for (let c = 0; c < CELULAS; c++) {
      const x0 = (c % LADO) * FINO, y0 = (c / LADO | 0) * FINO;
      let r = 0, g = 0, b = 0, a = 0;
      for (let y = 0; y < FINO; y++) for (let x = 0; x < FINO; x++) {
        const i = ((y0 + y) * G + x0 + x) * 4, w = d[i + 3];
        r += d[i] * w; g += d[i + 1] * w; b += d[i + 2] * w; a += w;
      }
      if (a) { media[c * 4] = r / a; media[c * 4 + 1] = g / a; media[c * 4 + 2] = b / a; }
      media[c * 4 + 3] = a / (FINO * FINO);
    }
    for (let c = 0; c < CELULAS; c++) {
      if (media[c * 4 + 3] < 118) continue;
      const cx = c % LADO, cy = c / LADO | 0;
      let mr = 0, mg = 0, mb = 0, mw = 0;   // a média da vizinhança
      for (let y = Math.max(0, cy - 1); y <= Math.min(LADO - 1, cy + 1); y++) for (let x = Math.max(0, cx - 1); x <= Math.min(LADO - 1, cx + 1); x++) {
        const k = (y * LADO + x) * 4, w = media[k + 3];
        mr += media[k] * w; mg += media[k + 1] * w; mb += media[k + 2] * w; mw += w;
      }
      mr /= mw; mg /= mw; mb /= mw;
      let r = 0, g = 0, b = 0, t = 0;
      for (let y = 0; y < FINO; y++) for (let x = 0; x < FINO; x++) {
        const i = ((cy * FINO + y) * G + cx * FINO + x) * 4;
        if (d[i + 3] < 128) continue;
        const e = Math.hypot(d[i] - mr, d[i + 1] - mg, d[i + 2] - mb) / 255, w = 0.04 + detalhe * e;
        r += d[i] * w; g += d[i + 1] * w; b += d[i + 2] * w; t += w;
      }
      if (!t) { r = media[c * 4]; g = media[c * 4 + 1]; b = media[c * 4 + 2]; t = 1; }
      saida[c * 4] = r / t; saida[c * 4 + 1] = g / t; saida[c * 4 + 2] = b / t; saida[c * 4 + 3] = 255;
    }
    return saida;
  }

  /* As `quantas` cores que melhor contam todos os quadros, por k-médias em OKLab. Começo e fim sempre iguais: o mesmo
   * avatar dá sempre o mesmo arquivo. */
  function paleta(quadros, quantas) {
    const caixas = new Map();
    for (const q of quadros) {
      for (let i = 0; i < q.length; i += 4) {
        if (!q[i + 3]) continue;
        const k = (q[i] >> 3) << 10 | (q[i + 1] >> 3) << 5 | q[i + 2] >> 3, c = caixas.get(k);
        if (c) { c.n++; c.r += q[i]; c.g += q[i + 1]; c.b += q[i + 2]; } else caixas.set(k, { n: 1, r: q[i], g: q[i + 1], b: q[i + 2] });
      }
    }
    const pontos = [...caixas.values()].map(c => ({ w: c.n ** 0.35, lab: oklab(c.r / c.n | 0, c.g / c.n | 0, c.b / c.n | 0), rgb: [c.r / c.n, c.g / c.n, c.b / c.n] }));
    if (!pontos.length) return [];
    const centros = [pontos.reduce((a, b) => b.w > a.w ? b : a).lab];
    const longe = pontos.map(p => dist(p.lab, centros[0]));
    while (centros.length < Math.min(quantas, pontos.length)) {
      let i = 0;
      for (let k = 1; k < pontos.length; k++) if (longe[k] * pontos[k].w > longe[i] * pontos[i].w) i = k;
      if (longe[i] < 1e-5) break;
      centros.push(pontos[i].lab);
      pontos.forEach((p, k) => { longe[k] = Math.min(longe[k], dist(p.lab, pontos[i].lab)); });
    }
    let cores = [];
    for (let volta = 0; volta < 14; volta++) {
      const soma = centros.map(() => [0, 0, 0, 0, 0, 0, 0]);
      for (const p of pontos) {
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
        cores.push([s[4] / s[0] | 0, s[5] / s[0] | 0, s[6] / s[0] | 0]);
      });
    }
    return cores;
  }

  /* Troca cada quadradinho pelo número da cor mais próxima. Um que só mudou por ruído fica com a cor que tinha no
   * quadro anterior: não cintila, e o arquivo encolhe. */
  function mapear(rgba, cores, anterior, firmeza) {
    const saida = new Uint8Array(CELULAS);
    if (!cores.cache) { cores.cache = new Map(); cores.lab = cores.map(c => c ? oklab(c[0], c[1], c[2]) : null); }
    for (let c = 0; c < CELULAS; c++) {
      const i = c * 4;
      if (!rgba[i + 3]) continue;
      const k = rgba[i] << 16 | rgba[i + 1] << 8 | rgba[i + 2];
      let r = cores.cache.get(k);
      if (!r) {
        const lab = oklab(rgba[i], rgba[i + 1], rgba[i + 2]);
        r = { m: 0, d: 1e9, lab };
        for (let n = 1; n < cores.usadas; n++) { const v = dist(lab, cores.lab[n]); if (v < r.d) { r.d = v; r.m = n; } }
        cores.cache.set(k, r);
      }
      const antes = anterior ? anterior[c] : 0;
      saida[c] = antes && antes < cores.usadas && Math.sqrt(dist(r.lab, cores.lab[antes])) < Math.sqrt(r.d) + firmeza ? antes : r.m;
    }
    return saida;
  }

  Object.assign(Muse, { enquadrar, posicao, reduzir, paleta, mapear, oklab, distancia: dist });
})(window.Muse);

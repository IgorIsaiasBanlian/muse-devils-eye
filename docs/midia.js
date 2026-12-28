/* Imagens e vídeos em quadros de 480 x 480 pontos, o tamanho dos vídeos do Muse, e o recorte do fundo. */
'use strict';

(function (Muse) {
  const P = 480;
  const PASSO = 125;                  // um quadro em cada três dos vídeos do Muse, que têm 24 por segundo
  const NA_PLACA = 120;               // e quanto ele dura lá, onde o relógio anda de 60 em 60 ms
  const QUADROS_MAX = 60;

  function tela(l, a = l) {
    const c = document.createElement('canvas');
    c.width = l;
    c.height = a;
    return c;
  }

  /* A fonte inteira dentro do quadrado, sem distorcer. O que falta dos lados repete a borda: um fundo liso continua liso. */
  function quadrado(fonte, l, a) {
    const c = tela(P), x = c.getContext('2d', { willReadFrequently: true }), e = P / Math.max(l, a);
    const largura = l * e, altura = a * e, dx = (P - largura) / 2, dy = (P - altura) / 2;
    x.imageSmoothingQuality = 'high';
    if (dx >= 1) {
      x.drawImage(fonte, 0, 0, 1, a, 0, 0, Math.ceil(dx) + 1, P);
      x.drawImage(fonte, l - 1, 0, 1, a, P - Math.ceil(dx) - 1, 0, Math.ceil(dx) + 1, P);
    } else if (dy >= 1) {
      x.drawImage(fonte, 0, 0, l, 1, 0, 0, P, Math.ceil(dy) + 1);
      x.drawImage(fonte, 0, a - 1, l, 1, 0, P - Math.ceil(dy) - 1, P, Math.ceil(dy) + 1);
    }
    x.clearRect(Math.ceil(dx), Math.ceil(dy), Math.floor(largura) - 1, Math.floor(altura) - 1);
    x.drawImage(fonte, dx, dy, largura, altura);
    return x.getImageData(0, 0, P, P);
  }

  function evento(alvo, bom, prazo = 15000) {
    return new Promise((ok, falha) => {
      const fim = f => v => { clearTimeout(t); alvo.removeEventListener(bom, sim); alvo.removeEventListener('error', nao); f(v); };
      const sim = fim(ok), nao = fim(() => falha(new Error('O navegador não conseguiu abrir este vídeo.')));
      const t = setTimeout(nao, prazo);
      alvo.addEventListener(bom, sim);
      alvo.addEventListener('error', nao);
    });
  }

  /* Se o vídeo H.264 deste avcC diz qual é o padrão das suas cores. true também quando não dá para saber. */
  function dizACor(avcC) {
    const sps = avcC.subarray(8, 8 + (avcC[6] << 8 | avcC[7])).filter((v, i, s) => !(v === 3 && i > 1 && !s[i - 1] && !s[i - 2]));
    let em = 32;                      // depois do tipo, do perfil e do nível
    const bits = n => { let v = 0; while (n--) { v = v * 2 + (sps[em >> 3] >> (7 - em % 8) & 1); em++; } return v; };
    const ue = () => { let n = 0; while (em < sps.length * 8 && !bits(1)) n++; return 2 ** n - 1 + bits(n); };
    ue();
    if ([100, 110, 122, 244, 44, 83, 86, 118, 128].includes(sps[1])) {
      if (ue() === 3) bits(1);
      ue(); ue(); bits(1);
      if (bits(1)) return true;       // traz tabelas de escala no meio do caminho
    }
    ue();
    const ordem = ue();
    if (!ordem) ue(); else if (ordem === 1) { bits(1); ue(); ue(); for (let n = ue(); n > 0; n--) ue(); }
    ue(); bits(1); ue(); ue();
    if (!bits(1)) bits(1);
    bits(1);
    if (bits(1)) { ue(); ue(); ue(); ue(); }
    if (!bits(1)) return false;
    if (bits(1) && bits(8) === 255) bits(32);
    if (bits(1)) bits(1);
    return bits(1) === 1;
  }

  /* O que há num MP4 com vídeo H.264: {codec, avcC, largura, altura, dura, amostras: [{em, bytes, ts, chave}]}, tempos em microssegundos.
   * null: é outra coisa, e o navegador que toque. */
  function lerMp4(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength), tipo = i => String.fromCharCode(...b.subarray(i, i + 4));
    /* As caixas entre `de` e `ate`: {nome: [[de, ate]...]}, sem o cabeçalho delas. */
    const caixas = (de, ate) => {
      const c = {};
      while (de + 8 <= ate) {
        let n = v.getUint32(de), h = 8;
        if (n === 1) { n = Number(v.getBigUint64(de + 8)); h = 16; } else if (!n) n = ate - de;
        if (n < h || de + n > ate) return c;
        (c[tipo(de + 4)] ||= []).push([de + h, de + n]);
        de += n;
      }
      return c;
    };
    const uma = (dono, ...nomes) => nomes.reduce((c, n) => c && caixas(...c)[n]?.[0], dono), moov = uma([0, b.length], 'moov');
    const trak = moov && caixas(...moov).trak?.find(t => { const h = uma(t, 'mdia', 'hdlr'); return h && tipo(h[0] + 8) === 'vide'; });
    const stbl = trak && uma(trak, 'mdia', 'minf', 'stbl'), mdhd = trak && uma(trak, 'mdia', 'mdhd');
    if (!stbl || !mdhd) return null;
    const t = caixas(...stbl), avc1 = t.stsd && caixas(t.stsd[0][0] + 8, t.stsd[0][1]).avc1?.[0], dele = avc1 && caixas(avc1[0] + 78, avc1[1]), avcC = dele && dele.avcC?.[0];
    if (!avcC || dele.colr || !t.stts || !t.stsz || !t.stsc || !(t.stco || t.co64)) return null;
    const novo = b[mdhd[0]] === 1, escala = v.getUint32(mdhd[0] + (novo ? 20 : 12)), us = n => Math.round(n * 1e6 / escala);
    /* Uma tabela: `n` linhas de `campos` inteiros, depois de `salto` bytes. */
    const linhas = (caixa, campos, salto = 4) => Array.from({ length: v.getUint32(caixa[0] + salto) }, (_, i) => Array.from({ length: campos }, (_, k) => caixa[0] + salto + 4 + (i * campos + k) * 4));
    const fixo = v.getUint32(t.stsz[0][0] + 4), total = v.getUint32(t.stsz[0][0] + 8), chaves = t.stss && new Set(linhas(t.stss[0], 1).map(([i]) => v.getUint32(i) - 1));
    const elst = uma(trak, 'edts', 'elst'), corte = elst && linhas(elst, b[elst[0]] ? 5 : 3).map(l => (b[elst[0]] ? Number(v.getBigInt64(l[2])) : v.getInt32(l[1]))).find(n => n >= 0) || 0;
    const amostras = [];
    let dts = 0;
    for (const [n, d] of linhas(t.stts[0], 2)) for (let k = v.getUint32(n); k > 0; k--) { amostras.push({ ts: dts }); dts += v.getUint32(d); }
    if (!total || amostras.length !== total) return null;
    let i = 0;
    if (t.ctts) for (const [n, d] of linhas(t.ctts[0], 2)) for (let k = v.getUint32(n); k > 0 && i < total; k--) amostras[i++].ts += v.getInt32(d);
    const blocos = t.stco ? linhas(t.stco[0], 1).map(([p]) => v.getUint32(p)) : Array.from({ length: v.getUint32(t.co64[0][0] + 4) }, (_, k) => Number(v.getBigUint64(t.co64[0][0] + 8 + k * 8)));
    const grupos = linhas(t.stsc[0], 3).map(l => l.map(p => v.getUint32(p)));
    i = 0;
    blocos.forEach((em, k) => {
      const g = grupos.findLast(l => l[0] <= k + 1);
      for (let n = g ? g[1] : 0; n > 0 && i < total; n--, i++) {
        const bytes = fixo || v.getUint32(t.stsz[0][0] + 12 + i * 4);
        Object.assign(amostras[i], { em, bytes, ts: us(amostras[i].ts - corte), chave: !chaves || chaves.has(i) });
        em += bytes;
      }
    });
    if (i < total || amostras.some(a => a.em + a.bytes > b.length)) return null;
    const c = b.slice(...avcC), hex = n => c[n].toString(16).padStart(2, '0');
    return { codec: `avc1.${hex(1)}${hex(2)}${hex(3)}`, avcC: c, largura: v.getUint16(avc1[0] + 24), altura: v.getUint16(avc1[0] + 26), dura: us(dts), amostras };
  }

  /* Os mesmos quadros que deVideo() pega, sem pular de um ponto a outro do vídeo, que é o que demora. null: este arquivo ou este
   * navegador não permite. */
  async function decodificar(arquivo, avisar) {
    if (!window.VideoDecoder) return null;
    const bytes = new Uint8Array(await arquivo.arrayBuffer()), mp4 = lerMp4(bytes);
    /* Um vídeo pequeno que não diz o padrão das cores, como os do Muse, o navegador toca em BT.601. Os outros ficam com ele. */
    if (!mp4 || mp4.altura > 576 || dizACor(mp4.avcC)) return null;
    const cor = { matrix: 'smpte170m', primaries: 'smpte170m', transfer: 'smpte170m', fullRange: false };
    const config = { codec: mp4.codec, codedWidth: mp4.largura, codedHeight: mp4.altura, description: mp4.avcC, colorSpace: cor };
    if (!(await VideoDecoder.isConfigSupported(config).catch(() => ({}))).supported) return null;
    const total = Math.min(QUADROS_MAX, Math.max(1, Math.round(mp4.dura / 1000 / PASSO))), tempos = mp4.amostras.map(a => a.ts).sort((a, b) => a - b);
    const quer = Array.from({ length: total }, (_, i) => Math.max(tempos[0], tempos.findLast(t => t <= Math.min(mp4.dura - 1000, (i + 0.5) * PASSO * 1000)) ?? 0)), feitos = new Map();
    let falha = null;
    const d = new VideoDecoder({
      output(q) {
        try {
          if (quer.includes(q.timestamp)) { feitos.set(q.timestamp, quadrado(q, q.displayWidth, q.displayHeight)); if (avisar) avisar(feitos.size / total); }
        } finally { q.close(); }
      },
      error(e) { falha = e; },
    });
    try {
      d.configure(config);
      for (const a of mp4.amostras) d.decode(new EncodedVideoChunk({ type: a.chave ? 'key' : 'delta', timestamp: a.ts, data: bytes.subarray(a.em, a.em + a.bytes) }));
      await d.flush();
    } catch (e) { falha = e; }
    if (d.state !== 'closed') d.close();
    return falha || quer.some(t => !feitos.has(t)) ? null : { quadros: quer.map(t => feitos.get(t)), ms: NA_PLACA };
  }

  async function deVideo(arquivo, avisar) {
    const direto = await decodificar(arquivo, avisar).catch(() => null);
    if (direto) return direto;
    const v = document.createElement('video'), url = URL.createObjectURL(arquivo);
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    try {
      const pronto = evento(v, 'loadeddata');
      v.src = url;
      await pronto;
      const total = Math.min(QUADROS_MAX, Math.max(1, Math.round(v.duration * 1000 / PASSO))), quadros = [];
      for (let i = 0; i < total; i++) {
        const andou = evento(v, 'seeked');
        v.currentTime = Math.min(v.duration - 0.001, (i + 0.5) * PASSO / 1000);
        await andou;
        quadros.push(quadrado(v, v.videoWidth, v.videoHeight));
        if (avisar) avisar((i + 1) / total);
      }
      return { quadros, ms: NA_PLACA };
    } finally {
      v.removeAttribute('src');
      v.load();
      URL.revokeObjectURL(url);
    }
  }

  async function deImagem(arquivo) {
    if (window.ImageDecoder && await ImageDecoder.isTypeSupported(arquivo.type)) {
      const d = new ImageDecoder({ data: await arquivo.arrayBuffer(), type: arquivo.type });
      await d.tracks.ready;
      await d.completed;
      const n = d.tracks.selectedTrack.frameCount;
      if (n > 1) {
        const lidos = [];
        let fim = 0;
        for (let i = 0; i < n && fim < QUADROS_MAX * PASSO; i++) {
          const { image } = await d.decode({ frameIndex: i });
          fim += Math.max(20, (image.duration || 100000) / 1000);
          lidos.push({ fim, img: quadrado(image, image.displayWidth, image.displayHeight) });
          image.close();
        }
        d.close();
        const quadros = [];           // um a cada passo, seja qual for o ritmo do original
        for (let t = 0, i = 0; t < fim; t += PASSO) {
          while (lidos[i].fim <= t) i++;
          quadros.push(new ImageData(new Uint8ClampedArray(lidos[i].img.data), P, P));
        }
        return { quadros, ms: NA_PLACA };
      }
      d.close();
    }
    const b = await createImageBitmap(arquivo);
    return { quadros: [quadrado(b, b.width, b.height)], ms: NA_PLACA };
  }

  function tipoDe(bytes) {
    const s = String.fromCharCode(...bytes.subarray(0, 12));
    return s.slice(4, 8) === 'ftyp' ? 'video/mp4' : s.startsWith('\x89PNG') ? 'image/png' : s.startsWith('\xFF\xD8') ? 'image/jpeg' :
      s.startsWith('GIF8') ? 'image/gif' : s.startsWith('RIFF') && s.endsWith('WEBP') ? 'image/webp' : s.startsWith('\x1A\x45\xDF\xA3') ? 'video/webm' : '';
  }

  /* arquivo: um Blob qualquer. O tipo vem do conteúdo, e não do nome. */
  async function abrir(arquivo, avisar) {
    const tipo = tipoDe(new Uint8Array(await arquivo.slice(0, 16).arrayBuffer())) || arquivo.type;
    const certo = new Blob([arquivo], { type: tipo });
    if (tipo.startsWith('video/')) return deVideo(certo, avisar);
    if (tipo.startsWith('image/')) return deImagem(certo).catch(e => { throw new Error('O navegador não conseguiu abrir esta imagem.', { cause: e }); });
    throw new Error('Use uma imagem (PNG, JPG, WebP, GIF) ou um vídeo (MP4, WebM).');
  }

  /* A cor da borda, se a borda tiver uma cor só. null: o fundo já é transparente. undefined: não há fundo liso. */
  function corDoFundo(img) {
    const d = img.data, pontos = [];
    let claros = 0;
    for (let i = 0; i < P; i++) {
      for (const p of [i, P + i, (P - 1) * P + i, i * P, i * P + P - 1]) {
        pontos.push(p * 4);
        claros += d[p * 4 + 3] < 128;
      }
    }
    if (claros > pontos.length * 0.4) return null;
    const mediana = k => pontos.map(p => d[p + k]).sort((a, b) => a - b)[pontos.length >> 1];
    const cor = [mediana(0), mediana(1), mediana(2)];
    const iguais = pontos.filter(p => Math.abs(d[p] - cor[0]) + Math.abs(d[p + 1] - cor[1]) + Math.abs(d[p + 2] - cor[2]) < 75).length;
    return iguais > pontos.length * 0.6 ? cor : undefined;
  }

  /* Tira o fundo a partir das bordas: o que tem a cor dele mas está dentro do personagem fica. Volta {img, dentro,
   * escuro}: dentro[ponto] diz se ele é do personagem. Um fundo escuro é igual à tela apagada, então basta tirar o
   * ruído dele: nada da beirada do desenho se perde. */
  function recortar(img, cor, corte) {
    const d = img.data, dentro = new Uint8Array(P * P).fill(1), escuro = Boolean(cor) && Math.max(...cor) < 40;
    if (!cor) {
      for (let i = 0; i < P * P; i++) dentro[i] = d[i * 4 + 3] > 127 ? 1 : 0;
      return { img, dentro, escuro: false };
    }
    const limite = escuro ? corte * 0.4 : corte;
    const distancia = i => {
      const r = d[i * 4] - cor[0], g = d[i * 4 + 1] - cor[1], b = d[i * 4 + 2] - cor[2];
      return 0.3 * r * r + 0.59 * g * g + 0.11 * b * b;
    };
    const pilha = new Int32Array(P * P);
    let n = 0;
    const por = i => { if (dentro[i] && (d[i * 4 + 3] < 128 || distancia(i) < limite * limite)) { dentro[i] = 0; pilha[n++] = i; } };
    for (let i = 0; i < P; i++) { por(i); por((P - 1) * P + i); por(i * P); por(i * P + P - 1); }
    while (n) {
      const i = pilha[--n], x = i % P;
      if (x) por(i - 1);
      if (x < P - 1) por(i + 1);
      if (i >= P) por(i - P);
      if (i < P * (P - 1)) por(i + P);
    }
    if (escuro) return { img, dentro, escuro };
    /* A beirada ainda é meio fundo, e viraria um contorno claro: saem dois pontos dela, e os seguintes se puxarem para o fundo. */
    for (const folga of [Infinity, Infinity, corte * 3]) {
      const beira = [];
      for (let i = 0; i < P * P; i++) {
        const x = i % P;
        if (dentro[i] && ((x && !dentro[i - 1]) || (x < P - 1 && !dentro[i + 1]) || (i >= P && !dentro[i - P]) || (i < P * (P - 1) && !dentro[i + P])) &&
            distancia(i) < folga * folga) beira.push(i);
      }
      for (const i of beira) dentro[i] = 0;
    }
    return { img, dentro, escuro };
  }

  /* O retângulo do personagem, sem contar pontos soltos. null: não sobrou nada. */
  function limites({ dentro }) {
    const col = new Int32Array(P), lin = new Int32Array(P), min = P >> 6;
    for (let y = 0, i = 0; y < P; y++) for (let x = 0; x < P; x++, i++) if (dentro[i]) { col[x]++; lin[y]++; }
    const a = v => v.findIndex(n => n >= min), z = v => v.findLastIndex(n => n >= min);
    return a(col) < 0 || a(lin) < 0 ? null : { x0: a(col), y0: a(lin), x1: z(col) + 1, y1: z(lin) + 1 };
  }

  Object.assign(Muse, { P, tela, abrir, corDoFundo, recortar, limites });
})(window.Muse);

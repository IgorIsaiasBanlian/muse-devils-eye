/* Imagens e vídeos em quadros de 256 x 256 pontos, com o fundo recortado. */
'use strict';

(function (Muse) {
  const P = 256;
  const PASSO = 80;                   // a placa desenha um quadro a cada 80 ms
  const QUADROS_MAX = 75;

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

  async function deVideo(arquivo, avisar) {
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
      return { quadros, ms: PASSO };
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
        const quadros = [];           // um a cada 80 ms, seja qual for o ritmo do original
        for (let t = 0, i = 0; t < fim; t += PASSO) {
          while (lidos[i].fim <= t) i++;
          quadros.push(new ImageData(new Uint8ClampedArray(lidos[i].img.data), P, P));
        }
        return { quadros, ms: PASSO };
      }
      d.close();
    }
    const b = await createImageBitmap(arquivo);
    return { quadros: [quadrado(b, b.width, b.height)], ms: PASSO };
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

  /* Tira o fundo a partir das bordas: o que tem a cor dele mas está dentro do personagem fica. */
  function recortar(original, cor, corte) {
    const img = new ImageData(new Uint8ClampedArray(original.data), P, P), d = img.data;
    if (!cor) return img;
    const distancia = p => {
      const r = d[p] - cor[0], g = d[p + 1] - cor[1], b = d[p + 2] - cor[2];
      return 0.3 * r * r + 0.59 * g * g + 0.11 * b * b;
    };
    const visto = new Uint8Array(P * P), pilha = new Int32Array(P * P);
    let n = 0;
    const por = i => { if (!visto[i] && (d[i * 4 + 3] < 128 || distancia(i * 4) < corte * corte)) { visto[i] = 1; pilha[n++] = i; } };
    for (let i = 0; i < P; i++) { por(i); por((P - 1) * P + i); por(i * P); por(i * P + P - 1); }
    const vizinhos = i => [i % P ? i - 1 : i, i % P < P - 1 ? i + 1 : i, i >= P ? i - P : i, i < P * (P - 1) ? i + P : i];
    while (n) {
      const i = pilha[--n];
      d[i * 4 + 3] = 0;
      vizinhos(i).forEach(por);
    }
    /* A beirada ainda é meio fundo, e viraria um contorno claro: sai um ponto dela, e o seguinte se puxar para o fundo. */
    for (const folga of [Infinity, corte * 3]) {
      const beira = [];
      for (let i = 0; i < P * P; i++) if (!visto[i] && vizinhos(i).some(v => visto[v]) && distancia(i * 4) < folga * folga) beira.push(i);
      for (const i of beira) { visto[i] = 1; d[i * 4 + 3] = 0; }
    }
    return img;
  }

  /* O retângulo do que não é fundo, sem contar pontos soltos. null: não sobrou nada. */
  function limites(img, lado = P) {
    const d = img.data, col = new Int32Array(lado), lin = new Int32Array(lado);
    for (let y = 0, i = 3; y < lado; y++) for (let x = 0; x < lado; x++, i += 4) if (d[i] > 127) { col[x]++; lin[y]++; }
    const min = Math.max(1, lado >> 6), a = v => v.findIndex(n => n >= min), z = v => v.findLastIndex(n => n >= min);
    return a(col) < 0 || a(lin) < 0 ? null : { x0: a(col), y0: a(lin), x1: z(col) + 1, y1: z(lin) + 1 };
  }

  Object.assign(Muse, { P, PASSO, tela, abrir, corDoFundo, recortar, limites });
})(window.Muse);

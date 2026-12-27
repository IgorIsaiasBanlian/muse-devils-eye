/* O arquivo do avatar: o mesmo formato que o firmware lê (muse_flash_avatar.h, no porte). */
'use strict';
window.Muse = window.Muse || {};

(function (Muse) {
  const LADO = 64;
  const CELULAS = LADO * LADO;
  const ESTADOS = ['idle', 'listening', 'thinking', 'working', 'speaking', 'happy', 'boot', 'error', 'off'];
  const VARIANTES = 4;
  const TIPO = { repete: 0, para: 1, boca: 2, volume: 3 };
  const CABECALHO = 156;
  const ESPACO = 0x18000;             // a partição do avatar
  const MAGICA = [77, 85, 83, 69, 65, 86, 49, 0];   // "MUSEAV1"

  const TABELA = new Uint32Array(256).map((_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1;
    return n;
  });
  function crc32(bytes, de = 0) {
    let c = 0xFFFFFFFF;
    for (let i = de; i < bytes.length; i++) c = TABELA[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  /* Um quadro na menor lista de operações possível: programação dinâmica, do fim para o começo. */
  function codificar(celulas, base, bits) {
    const custo = new Int32Array(CELULAS + 1), op = new Uint8Array(CELULAS), tam = new Uint8Array(CELULAS);
    let igual = 0, corrida = 0, acima = 0;
    for (let i = CELULAS - 1; i >= 0; i--) {
      const c = celulas[i];
      igual = c === (base ? base[i] : 0) ? igual + 1 : 0;
      corrida = i + 1 < CELULAS && celulas[i + 1] === c ? corrida + 1 : 1;
      acima = i >= LADO && celulas[i - LADO] === c ? acima + 1 : 0;
      const resta = Math.min(64, CELULAS - i);
      let melhor = 1e9, mop = 3, mtam = 1;
      const tentar = (qual, ate, fixo) => {
        for (let n = Math.min(resta, ate); n > 0; n--) {
          const v = custo[i + n] + (qual === 3 ? 1 + ((n * bits + 7) >> 3) : fixo);
          if (v < melhor) { melhor = v; mop = qual; mtam = n; }
        }
      };
      tentar(0, igual, 1);
      tentar(2, acima, 1);
      tentar(1, corrida, 2);
      tentar(3, 64, 0);
      custo[i] = melhor; op[i] = mop; tam[i] = mtam;
    }
    const saida = [];
    for (let i = 0; i < CELULAS; i += tam[i]) {
      saida.push(op[i] << 6 | (tam[i] - 1));
      if (op[i] === 1) {
        saida.push(celulas[i]);
      } else if (op[i] === 3) {
        let janela = 0, tem = 0;
        for (let k = 0; k < tam[i]; k++) {
          janela |= celulas[i + k] << tem;
          tem += bits;
          while (tem >= 8) { saida.push(janela & 255); janela >>>= 8; tem -= 8; }
        }
        if (tem) saida.push(janela & 255);
      }
    }
    return Uint8Array.from(saida);
  }

  const para565 = ([r, g, b]) => (r >> 3) << 11 | (g >> 2) << 5 | b >> 3;
  const de565 = v => [(v >> 11 & 31) * 255 / 31 | 0, (v >> 5 & 63) * 255 / 63 | 0, (v & 31) * 255 / 31 | 0];

  /* avatar: {nome, paleta: [[r,g,b]...], clipes: [{tipo, olhares, ms: [...], quadros: [Uint8Array]}], toca: {estado: [clipe...]}} */
  function montar(avatar) {
    const bits = avatar.paleta.length <= 16 ? 4 : 5, lista = [];
    for (const clipe of avatar.clipes) {
      clipe.primeiro = lista.length;
      const o = clipe.olhares || 1;
      let corrente = 0;                // quantos quadros em fila um quadro já precisa
      clipe.quadros.forEach((celulas, i) => {
        const volta = i % o || (i >= o ? o : 0);
        let dados = codificar(celulas, null, bits), usa = 0;
        if (volta && corrente < 60) {
          const curto = codificar(celulas, clipe.quadros[i - volta], bits);
          if (curto.length < dados.length) { dados = curto; usa = volta; }
        }
        if (i % o === 0) corrente = usa ? corrente + 1 : 0;
        lista.push({ dados, ms: clipe.ms[Math.floor(i / o)], volta: usa });
      });
    }
    const inicio = CABECALHO + avatar.clipes.length * 8 + lista.length * 8;
    const total = lista.reduce((n, q) => n + q.dados.length, inicio);
    const bytes = new Uint8Array(total), v = new DataView(bytes.buffer);
    bytes.set(MAGICA, 0);
    v.setUint32(8, total, true);
    bytes.set([LADO, LADO, avatar.paleta.length, avatar.clipes.length], 16);
    v.setUint16(20, lista.length, true);
    let nome = new TextEncoder().encode(avatar.nome || 'Meu avatar');
    for (let n = 32; nome.length > 32; n--) nome = new TextEncoder().encode(avatar.nome.slice(0, n));
    bytes.set(nome, 24);
    avatar.paleta.forEach((cor, i) => v.setUint16(56 + 2 * i, i ? para565(cor) : 0, true));
    ESTADOS.forEach((e, s) => {
      for (let k = 0; k < VARIANTES; k++) bytes[120 + s * VARIANTES + k] = avatar.toca[e] && k < avatar.toca[e].length ? avatar.toca[e][k] : 255;
    });
    let em = CABECALHO;
    for (const c of avatar.clipes) {
      v.setUint16(em, c.primeiro, true);
      v.setUint16(em + 2, c.quadros.length, true);
      bytes[em + 4] = c.tipo;
      bytes[em + 5] = c.olhares || 1;
      em += 8;
    }
    let dados = inicio;
    for (const q of lista) {
      v.setUint32(em, dados, true);
      v.setUint16(em + 4, q.ms, true);
      bytes[em + 6] = q.volta;
      bytes.set(q.dados, dados);
      dados += q.dados.length;
      em += 8;
    }
    v.setUint32(12, crc32(bytes, 16), true);
    return bytes;
  }

  /* Lê um pacote como o firmware: a prévia mostra o que a placa vai mostrar, e um arquivo errado é recusado aqui. */
  class Pacote {
    constructor(bytes) {
      const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), erro = () => { throw new Error('Este arquivo não é um avatar feito por esta página.'); };
      if (bytes.length < CABECALHO + 17 || MAGICA.some((b, i) => bytes[i] !== b) || v.getUint32(8, true) !== bytes.length ||
          v.getUint32(12, true) !== crc32(bytes, 16) || bytes[16] !== LADO || bytes[17] !== LADO) erro();
      this.bytes = bytes;
      this.crc = v.getUint32(12, true);
      this.cores = bytes[18];
      this.bits = this.cores <= 16 ? 4 : 5;
      const clipes = bytes[19], quadros = v.getUint16(20, true), nome = bytes.subarray(24, 56), fim = nome.indexOf(0);
      this.nome = new TextDecoder().decode(fim < 0 ? nome : nome.subarray(0, fim));
      this.paleta = Array.from({ length: this.cores }, (_, i) => i ? de565(v.getUint16(56 + 2 * i, true)) : [0, 0, 0]);
      this.toca = {};
      ESTADOS.forEach((e, s) => { this.toca[e] = [...bytes.subarray(120 + 4 * s, 124 + 4 * s)].filter(c => c !== 255); });
      this.clipes = Array.from({ length: clipes }, (_, i) => {
        const em = CABECALHO + 8 * i;
        return { primeiro: v.getUint16(em, true), quadros: v.getUint16(em + 2, true), tipo: bytes[em + 4], olhares: bytes[em + 5] };
      });
      const lista = CABECALHO + 8 * clipes;
      this.quadros = Array.from({ length: quadros }, (_, i) => ({
        de: v.getUint32(lista + 8 * i, true), ate: i + 1 < quadros ? v.getUint32(lista + 8 * i + 8, true) : bytes.length,
        ms: v.getUint16(lista + 8 * i + 4, true), volta: bytes[lista + 8 * i + 6],
      }));
      this.prontos = new Map();
    }

    quadro(n) {
      let c = this.prontos.get(n);
      if (c) return c;
      const q = this.quadros[n], b = this.bytes, saida = q.volta ? this.quadro(n - q.volta).slice() : new Uint8Array(CELULAS);
      let i = q.de, em = 0;
      while (em < CELULAS) {
        if (i >= q.ate) throw new Error('quadro incompleto');
        const op = b[i] >> 6, n1 = (b[i++] & 63) + 1;
        if (op === 1) {
          saida.fill(b[i++], em, em + n1);
        } else if (op === 2) {
          for (let k = 0; k < n1; k++) saida[em + k] = saida[em + k - LADO];
        } else if (op === 3) {
          let janela = 0, tem = 0;
          for (let k = 0; k < n1; k++) {
            if (tem < this.bits) { janela |= b[i++] << tem; tem += 8; }
            saida[em + k] = janela & ((1 << this.bits) - 1);
            janela >>>= this.bits;
            tem -= this.bits;
          }
        }
        em += n1;
      }
      if (i !== q.ate) throw new Error('quadro com sobra');
      this.prontos.set(n, saida);
      return saida;
    }

    conferir() {
      for (let i = 0; i < this.quadros.length; i++) this.quadro(i);
      return this;
    }
  }

  /* Qual quadro aparece quando: a mesma conta de frame_for(), no firmware. */
  class Tocador {
    constructor(pacote) {
      this.p = pacote;
      this.estado = null;
    }

    quadro(estado, agora, volume, boca) {
      const p = this.p;
      if (!p.toca[estado].length) estado = estado === 'thinking' && p.toca.working.length ? 'working' : estado === 'working' && p.toca.thinking.length ? 'thinking' : 'idle';
      if (estado !== this.estado) { this.estado = estado; this.variante = 0; this.desde = agora; }
      let c, passos, passo = 0, resta = agora - this.desde;
      const abrir = () => { c = p.clipes[p.toca[estado][this.variante]]; passos = c.quadros / c.olhares; passo = 0; };
      const ms = () => p.quadros[c.primeiro + passo * c.olhares].ms;
      abrir();
      while (resta >= ms()) {
        resta -= ms();
        if (++passo < passos) continue;
        if (c.tipo === TIPO.para) { passo = passos - 1; break; }
        this.variante = (this.variante + 1) % p.toca[estado].length;
        abrir();
        if (resta > 5000) resta = 0;
        this.desde = agora - resta;
      }
      const abertura = c.tipo === TIPO.boca ? boca * 1.3 : volume * 1.6;
      const olhar = c.olhares > 1 ? Math.max(0, Math.min(c.olhares - 1, Math.floor(abertura * c.olhares))) : 0;
      return c.primeiro + passo * c.olhares + olhar;
    }
  }

  Object.assign(Muse, { LADO, CELULAS, ESTADOS, TIPO, ESPACO, crc32, montar, Pacote, Tocador });
})(window.Muse);

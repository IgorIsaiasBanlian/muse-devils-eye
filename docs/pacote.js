/* O arquivo do avatar: o mesmo formato que o firmware lê (muse_flash_avatar.h, no porte). */
'use strict';
window.Muse = window.Muse || {};

(function (Muse) {
  const LADO = 120;
  const CELULAS = LADO * LADO;
  const CORES = 32;
  const ESTADOS = ['idle', 'listening', 'thinking', 'working', 'speaking', 'happy', 'boot', 'error', 'off'];
  const VARIANTES = 4;
  const TIPO = { repete: 0, para: 1, boca: 2, volume: 3 };
  const CAMADAS = 4;                  // remendos ao mesmo tempo, e quantos quadradinhos eles podem cobrir juntos
  const COBRE = 2048;
  const CORRENTE = 48;                // quadros em fila que um só pode precisar
  const CABECALHO = 96;
  const ESPACO = 0x18000;             // a partição do avatar
  const MAGICA = [77, 85, 83, 69, 65, 86, 50, 0];   // "MUSEAV2"
  /* As perguntas do código, na ordem do firmware: igual, oeste, norte, quadro sozinho, remendo, cor. */
  const IGUAL = 0, OESTE = 128, NORTE = 160, SOZINHO = 192, REMENDO = 384, COR = 576, PERGUNTAS = 1600;

  const TABELA = new Uint32Array(256).map((_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1;
    return n;
  });
  function crc32(bytes, de = 0) {
    let c = 0xFFFFFFFF;
    for (let i = de; i < bytes.length; i++) c = TABELA[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  /* ---- o código aritmético ---- */

  /* Só conta as respostas, para saber as chances de cada pergunta. */
  class Conta {
    constructor() { this.sim = new Float64Array(PERGUNTAS); this.nao = new Float64Array(PERGUNTAS); }
    diz(q, b) { if (b) this.sim[q]++; else this.nao[q]++; return b; }
    chances() { return Uint8Array.from(this.sim, (s, q) => Math.max(1, Math.min(255, Math.round(256 * (s + 0.4) / (s + this.nao[q] + 0.8))))); }
  }

  class Escreve {
    constructor(chances) { this.chances = chances; this.saida = []; this.novo(); }
    novo() { this.baixo = 0; this.alto = 0xFFFFFFFF; }
    diz(q, b) {
      const meio = this.baixo + ((this.alto - this.baixo) >>> 8) * this.chances[q];
      if (b) this.alto = meio; else this.baixo = meio + 1;
      while ((this.baixo ^ this.alto) >>> 24 === 0) {
        this.saida.push(this.alto >>> 24);
        this.baixo = (this.baixo << 8) >>> 0;
        this.alto = ((this.alto << 8) | 255) >>> 0;
      }
      return b;
    }
    /* O menor fim que não muda com o que vier depois. */
    fim() {
      for (let n = 1; n <= 4; n++) {
        const resto = 2 ** (32 - 8 * n) - 1, v = Math.ceil(this.baixo / (resto + 1)) * (resto + 1);
        if (v + resto > this.alto && n < 4) continue;
        for (let k = 0; k < n; k++) this.saida.push(Math.floor(v / 2 ** (24 - 8 * k)) & 255);
        break;
      }
      this.novo();
    }
  }

  class Le {
    constructor(bytes, em, chances) {
      this.b = bytes; this.em = em; this.chances = chances; this.baixo = 0; this.alto = 0xFFFFFFFF; this.valor = 0;
      for (let i = 0; i < 4; i++) this.valor = ((this.valor << 8) | this.byte()) >>> 0;
    }
    byte() { return this.em < this.b.length ? this.b[this.em++] : 0; }
    diz(q) {
      const meio = this.baixo + ((this.alto - this.baixo) >>> 8) * this.chances[q], b = this.valor <= meio;
      if (b) this.alto = meio; else this.baixo = meio + 1;
      while ((this.baixo ^ this.alto) >>> 24 === 0) {
        this.baixo = (this.baixo << 8) >>> 0;
        this.alto = ((this.alto << 8) | 255) >>> 0;
        this.valor = ((this.valor << 8) | this.byte()) >>> 0;
      }
      return b;
    }
  }

  /* As mesmas perguntas servem para escrever e para ler: quem escreve sabe a cor `v`, quem lê descobre. */
  function cor(c, norte, v) {
    let n = 1;
    for (let k = 4; k >= 0; k--) n = n * 2 + (c.diz(COR + norte * CORES + n, (v >> k & 1) === 1) ? 1 : 0);
    return n - CORES;
  }

  /* Um quadro sozinho, ou um remendo de l x a. */
  function sozinho(c, tipo, cel, l, a) {
    const le = c instanceof Le;
    for (let y = 0, i = 0; y < a; y++) {
      let o = 0, o2 = 0, no = 0;
      for (let x = 0; x < l; x++, i++) {
        const v = cel[i], n = y ? cel[i - l] : 0, ne = y && x + 1 < l ? cel[i - l + 1] : 0;
        const q = tipo + ((o === no) | (n === no) << 1 | (n === ne) << 2 | (o === n) << 3 | (o2 === o) << 4 | (o === 0) << 5);
        let r;
        if (c.diz(q, v === o)) r = o;
        else if (n !== o && c.diz(q + 64, v === n)) r = n;
        else if (ne !== o && ne !== n && c.diz(q + 128, v === ne)) r = ne;
        else r = cor(c, n, v);
        if (le) cel[i] = r;
        o2 = o; o = r; no = n;
      }
    }
  }

  /* Um quadro a partir do anterior. */
  function seguinte(c, cel, antes) {
    const le = c instanceof Le;
    for (let y = 0, i = 0; y < LADO; y++) {
      for (let x = 0; x < LADO; x++, i++) {
        const v = cel[i], era = antes[i], leste = x + 1 < LADO;
        const o = x ? cel[i - 1] : 0, n = y ? cel[i - LADO] : 0, no = x && y ? cel[i - LADO - 1] : 0, ne = y && leste ? cel[i - LADO + 1] : 0;
        const o0 = x ? antes[i - 1] : 0, n0 = y ? antes[i - LADO] : 0, no0 = x && y ? antes[i - LADO - 1] : 0, ne0 = y && leste ? antes[i - LADO + 1] : 0;
        let k = (o === o0) | (n === n0) << 1 | (ne === ne0) << 2 | (no === no0) << 3 | (era === o0) << 4 | (era === n0) << 5 | (leste && antes[i + 1] === era) << 6;
        let r = era;
        if (!c.diz(IGUAL + k, v === era)) {
          k = (o === era) | (n === era) << 1 | (o === n) << 2 | (n === ne) << 3 | (o === no) << 4;
          if (o !== era && c.diz(OESTE + k, v === o)) r = o;
          else if (n !== era && n !== o && c.diz(NORTE + k, v === n)) r = n;
          else r = cor(c, n, v);
        }
        if (le) cel[i] = r;
      }
    }
  }

  const para565 = ([r, g, b]) => (r >> 3) << 11 | (g >> 2) << 5 | b >> 3;
  const de565 = v => [(v >> 11 & 31) * 255 / 31 | 0, (v >> 5 & 63) * 255 / 63 | 0, (v & 31) * 255 / 31 | 0];

  /* avatar: {nome, paletas: [[[r, g, b]...]...], quadros: [{cel, segue}], remendos: [null | {x, y, l, a, cel}],
   * passos: [{quadro, ms, remendo, fixos}], clipes: [{primeiro, passos, tipo, olhares, paleta}], toca: {estado: [clipe...]}}.
   * `segue`: o quadro parte do anterior. */
  function montar(avatar) {
    const { paletas, quadros, remendos, passos, clipes } = avatar, unicos = new Map();
    for (const r of remendos) if (r) { r.chave = r.l + ',' + r.a + ':' + r.cel.join(); if (!unicos.has(r.chave)) unicos.set(r.chave, { r, em: 0 }); }
    const passar = (c, depois) => {
      quadros.forEach((q, i) => { if (q.segue) seguinte(c, q.cel, quadros[i - 1].cel); else sozinho(c, SOZINHO, q.cel, LADO, LADO); depois(q); });
      for (const u of unicos.values()) { sozinho(c, REMENDO, u.r.cel, u.r.l, u.r.a); depois(u); }
    };
    const conta = new Conta();
    passar(conta, () => {});
    const chances = conta.chances(), escreve = new Escreve(chances);
    const inicio = CABECALHO + paletas.length * CORES * 2 + (clipes.length + passos.length + remendos.length) * 8 + quadros.length * 4 + PERGUNTAS;
    let em = inicio;
    passar(escreve, onde => { onde.em = em; escreve.fim(); em = inicio + escreve.saida.length; });
    const bytes = new Uint8Array(em), v = new DataView(bytes.buffer);
    bytes.set(MAGICA, 0);
    v.setUint32(8, em, true);
    bytes.set([LADO, paletas.length, clipes.length], 16);
    [passos.length, remendos.length, quadros.length].forEach((n, i) => v.setUint16(20 + 2 * i, n, true));
    ESTADOS.forEach((e, s) => {
      for (let k = 0; k < VARIANTES; k++) bytes[60 + s * VARIANTES + k] = avatar.toca[e] && k < avatar.toca[e].length ? avatar.toca[e][k] : 255;
    });
    em = CABECALHO;
    for (const p of paletas) { p.forEach((c, i) => v.setUint16(em + 2 * i, i ? para565(c) : 0, true)); em += CORES * 2; }
    for (const c of clipes) {
      v.setUint16(em, c.primeiro, true);
      v.setUint16(em + 2, c.passos, true);
      bytes.set([c.tipo, c.olhares, c.paleta], em + 4);
      em += 8;
    }
    for (const p of passos) {
      [p.quadro, p.ms, p.remendo].forEach((n, i) => v.setUint16(em + 2 * i, n, true));
      bytes[em + 6] = p.fixos;
      em += 8;
    }
    for (const r of remendos) {
      if (r) { v.setUint32(em, unicos.get(r.chave).em, true); bytes.set([r.x, r.y, r.l, r.a], em + 4); }
      em += 8;
    }
    for (const q of quadros) { v.setUint32(em, q.segue ? q.em : q.em + 2 ** 31, true); em += 4; }
    bytes.set(chances, em);
    bytes.set(escreve.saida, inicio);
    return renomear(bytes, avatar.nome);
  }

  /* Uma cópia do pacote com outro nome. */
  function renomear(pacote, nome) {
    const bytes = pacote.slice();
    let n = new TextEncoder().encode(nome || 'Meu avatar');
    for (let l = 32; n.length > 32; l--) n = new TextEncoder().encode(nome.slice(0, l));
    bytes.fill(0, 28, 60);
    bytes.set(n, 28);
    new DataView(bytes.buffer).setUint32(12, crc32(bytes, 16), true);
    return bytes;
  }

  /* Lê um pacote como o firmware: a prévia mostra o que a placa vai mostrar, e um arquivo errado é recusado aqui. */
  class Pacote {
    constructor(bytes) {
      const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      if (bytes.length > CABECALHO && MAGICA.every((b, i) => i === 6 || bytes[i] === b) && bytes[6] === 49) {
        throw new Error('Este avatar foi salvo na versão antiga, de menos resolução. Capture ou abra a imagem de novo e salve outra vez.');
      }
      if (bytes.length < CABECALHO + PERGUNTAS || MAGICA.some((b, i) => bytes[i] !== b) || v.getUint32(8, true) !== bytes.length ||
          v.getUint32(12, true) !== crc32(bytes, 16) || bytes[16] !== LADO) throw new Error('Este arquivo não é um avatar feito por esta página.');
      const lista = (n, tamanho, ler) => Array.from({ length: n }, () => { const r = ler(em); em += tamanho; return r; });
      const u16 = i => v.getUint16(i, true), nome = bytes.subarray(28, 60), fim = nome.indexOf(0);
      let em = CABECALHO;
      this.bytes = bytes;
      this.crc = v.getUint32(12, true);
      this.nome = new TextDecoder().decode(fim < 0 ? nome : nome.subarray(0, fim));
      this.toca = {};
      ESTADOS.forEach((e, s) => { this.toca[e] = [...bytes.subarray(60 + 4 * s, 64 + 4 * s)].filter(c => c !== 255); });
      this.paletas = lista(bytes[17], CORES * 2, i => Array.from({ length: CORES }, (_, c) => c ? de565(u16(i + 2 * c)) : [0, 0, 0]));
      this.clipes = lista(bytes[18], 8, i => ({ primeiro: u16(i), passos: u16(i + 2), tipo: bytes[i + 4], olhares: bytes[i + 5], paleta: bytes[i + 6] }));
      this.passos = lista(u16(20), 8, i => ({ quadro: u16(i), ms: u16(i + 2), remendo: u16(i + 4), fixos: bytes[i + 6] }));
      this.remendos = lista(u16(22), 8, i => ({ em: v.getUint32(i, true), x: bytes[i + 4], y: bytes[i + 5], l: bytes[i + 6], a: bytes[i + 7] }));
      this.quadros = lista(u16(24), 4, i => { const n = v.getUint32(i, true); return { em: n % 2 ** 31, segue: n < 2 ** 31 }; });
      this.chances = bytes.subarray(em, em + PERGUNTAS);
      this.prontos = new Map();
    }

    quadro(n) {
      const falta = [];
      while (!this.prontos.has(n)) { falta.push(n); if (!this.quadros[n].segue) break; n--; }
      let cel = this.prontos.get(n);
      while (falta.length) {
        const k = falta.pop(), q = this.quadros[k], c = new Le(this.bytes, q.em, this.chances), novo = new Uint8Array(CELULAS);
        if (q.segue) seguinte(c, novo, cel); else sozinho(c, SOZINHO, novo, LADO, LADO);
        this.prontos.set(k, cel = novo);
      }
      return cel;
    }

    remendo(n) {
      const r = this.remendos[n];
      if (!r.cel) { r.cel = new Uint8Array(r.l * r.a); if (r.cel.length) sozinho(new Le(this.bytes, r.em, this.chances), REMENDO, r.cel, r.l, r.a); }
      return r;
    }

    /* A tela de um passo, com os remendos por cima. */
    tela(passo, olhar, olhares) {
      const p = this.passos[passo], camadas = Array.from({ length: p.fixos }, (_, i) => p.remendo + i);
      if (olhares > 1) camadas.push(p.remendo + p.fixos + olhar);
      const cel = this.quadro(p.quadro);
      if (!camadas.length) return cel;
      const saida = cel.slice();
      for (const c of camadas) {
        const r = this.remendo(c);
        for (let y = 0, i = 0; y < r.a; y++) for (let x = 0; x < r.l; x++, i++) if (r.cel[i]) saida[(r.y + y) * LADO + r.x + x] = r.cel[i];
      }
      return saida;
    }
  }

  /* O que aparece quando: a mesma conta de step_for(), no firmware. */
  class Tocador {
    constructor(pacote) {
      this.p = pacote;
      this.estado = null;
    }

    /* {clipe, passo, olhar} */
    agora(estado, agora, volume, boca) {
      const p = this.p;
      if (!p.toca[estado].length) estado = estado === 'thinking' && p.toca.working.length ? 'working' : estado === 'working' && p.toca.thinking.length ? 'thinking' : 'idle';
      if (estado !== this.estado) { this.estado = estado; this.variante = 0; this.desde = agora; }
      let c, passo = 0, resta = agora - this.desde;
      const abrir = () => { c = p.clipes[p.toca[estado][this.variante]]; passo = 0; };
      const ms = () => p.passos[c.primeiro + passo].ms;
      abrir();
      while (resta >= ms()) {
        resta -= ms();
        if (++passo < c.passos) continue;
        if (c.tipo === TIPO.para) { passo = c.passos - 1; break; }
        this.variante = (this.variante + 1) % p.toca[estado].length;
        abrir();
        if (resta > 5000) resta = 0;
        this.desde = agora - resta;
      }
      const abertura = c.tipo === TIPO.boca ? boca * 1.3 : volume * 1.6;
      const olhar = c.olhares > 1 ? Math.max(0, Math.min(c.olhares - 1, Math.floor(abertura * c.olhares))) : 0;
      return { clipe: c, passo: c.primeiro + passo, olhar };
    }
  }

  Object.assign(Muse, { LADO, CELULAS, CORES_MAX: CORES, ESTADOS, TIPO, CAMADAS, COBRE, CORRENTE, ESPACO, crc32, montar, renomear, Pacote, Tocador });
})(window.Muse);

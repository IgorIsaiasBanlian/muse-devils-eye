/* A placa, pelo cabo USB: o console do firmware, uma pergunta de cada vez (cardis_avatar.h, no porte). */
'use strict';

(function (Muse) {
  const IDENTIDADE = '/api/gadget/identity';
  const ARQUIVO = '/api/gadget/identity/avatar?';
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const paraBase64 = b => btoa(String.fromCharCode(...b));
  const deBase64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));

  class ErroDaPlaca extends Error {
    constructor(texto, codigo) { super(texto); this.codigo = codigo; }
  }

  class Placa extends EventTarget {
    static existe() { return 'serial' in navigator; }

    async abrir() {
      this.porta = await navigator.serial.requestPort({ filters: [{ usbVendorId: 0x303A }] });
      try {
        await this.porta.open({ baudRate: 115200, bufferSize: 65536 });
      } catch (e) {
        throw new Error('A porta está ocupada. Feche o Monitor Serial da IDE do Arduino e tente de novo.', { cause: e });
      }
      this.linhas = [];
      this.fila = Promise.resolve();
      this.aberta = true;
      this.escritor = this.porta.writable.getWriter();
      this.leitura = this.ler();
      this.porta.addEventListener('disconnect', () => this.caiu());
      try {
        /* Abrir a porta pode reiniciar a placa: ela leva alguns segundos para responder. */
        for (let i = 0; i < 16; i++) {
          this.estado = await this.perguntar('avatar?', 2000).catch(e => { if (e.codigo === 'silencio') return null; throw e; });
          if (this.estado) break;
        }
        if (!this.estado) throw new Error('A placa não respondeu. Ela precisa ter o Muse 1.6.0 ou mais novo: grave o sketch pelo cabo e tente de novo.');
        if (this.estado.format > 2) throw new Error('A placa é mais nova que esta página. Recarregue a página com Ctrl+F5.');
        if (!this.estado.room) throw new Error('Esta placa ainda tem a divisão de memória da versão 1.5.0. Grave o sketch 1.6.0 pelo cabo uma vez: o pareamento continua.');
      } catch (e) {
        await this.fechar();
        throw e;
      }
      return this.estado;
    }

    caiu() {
      if (!this.aberta) return;
      this.aberta = false;
      if (this.acordar) this.acordar();
      this.dispatchEvent(new Event('caiu'));
    }

    async ler() {
      const texto = new TextDecoder();
      let resto = '';
      this.leitor = this.porta.readable.getReader();
      try {
        for (;;) {
          const { value, done } = await this.leitor.read();
          if (done) break;
          const partes = (resto + texto.decode(value, { stream: true })).split('\n');
          resto = partes.pop().slice(-4096);
          /* O registro da placa passa pela mesma porta: só interessam as respostas. */
          for (const l of partes) { const i = l.indexOf('@avatar'); if (i >= 0) this.linhas.push(l.slice(i).trim()); }
          if (this.acordar) this.acordar();
        }
      } catch { /* o cabo saiu */ } finally {
        this.leitor.releaseLock();
        this.caiu();
      }
    }

    async linha(prazo) {
      const fim = performance.now() + prazo;
      while (!this.linhas.length) {
        const falta = fim - performance.now();
        if (!this.aberta) throw new ErroDaPlaca('O cabo da placa foi desconectado.', 'caiu');
        if (falta <= 0) throw new ErroDaPlaca('A placa parou de responder.', 'silencio');
        await new Promise(r => { const t = setTimeout(r, falta); this.acordar = () => { clearTimeout(t); r(); }; });
        this.acordar = null;
      }
      return this.linhas.shift();
    }

    async dizer(linha) {
      if (!this.aberta) throw new ErroDaPlaca('O cabo da placa foi desconectado.', 'caiu');
      this.linhas.length = 0;
      await this.escritor.write(new TextEncoder().encode(`>${linha}\n`));
    }

    /* Um comando e a sua linha de resposta. */
    perguntar(linha, prazo = 6000) {
      const vez = this.fila.then(async () => {
        await this.dizer(linha);
        for (;;) {
          const l = await this.linha(prazo);
          if (l.startsWith('@avatar {')) { try { return JSON.parse(l.slice(8)); } catch { /* cortada por uma linha do registro */ } }
        }
      });
      this.fila = vez.catch(() => {});
      return vez;
    }

    /* Um pedaço de um arquivo do Muse, conferido. */
    pedaco(caminho, de, quanto) {
      const vez = this.fila.then(async () => {
        await this.dizer(`avatar.get=${de},${quanto},${caminho}`);
        let r;
        do { r = await this.linha(16000); } while (!r.startsWith('@avatar {'));
        try { r = JSON.parse(r.slice(8)); } catch { throw new ErroDaPlaca('', 'soma'); }
        if (!r.get) throw new ErroDaPlaca('', r.error);
        if (r.from !== de) throw new ErroDaPlaca('', 'soma');   // a resposta atrasada de outro pedido
        const bytes = new Uint8Array(r.size);
        let em = 0;
        for (;;) {
          const l = await this.linha(5000);
          if (l.startsWith('@avatar.end')) break;
          if (!l.startsWith('@avatar.data ')) continue;
          let b;
          /* Uma linha do registro da placa pode cair no meio de uma de dados: o pedaço vem de novo. */
          try { b = deBase64(l.slice(13)); } catch { throw new ErroDaPlaca('', 'soma'); }
          if (em + b.length > bytes.length) throw new ErroDaPlaca('', 'soma');
          bytes.set(b, em);
          em += b.length;
        }
        if (em !== bytes.length || Muse.crc32(bytes) !== r.crc) throw new ErroDaPlaca('', 'soma');
        return { status: r.status, pediu: r.asked, bytes };
      });
      this.fila = vez.catch(() => {});
      return vez;
    }

    /* O mesmo, insistindo no que costuma passar: conexão que cai, conversa que ocupa a memória, linha perdida. */
    async pedacoCerto(caminho, de, avisar) {
      this.quanto = this.quanto || 8192;
      let falhas = 0;
      for (;;) {
        try {
          const r = await this.pedaco(caminho, de, this.quanto);
          if (r.status === 202) { if (++falhas > 20) throw new Error('O Muse ainda está preparando esta imagem. Tente de novo em alguns minutos.'); avisar('O Muse está preparando o arquivo'); await espera(5000); continue; }
          return r;
        } catch (e) {
          if (!e.codigo || e.codigo === 'caiu' || ++falhas > 20) {
            throw !e.codigo || e.message ? e : new Error(e.codigo === 'offline' ? 'A placa não está conectada ao Muse. Espere aparecer "Pronto" no display 2 e tente de novo.' :
              e.codigo === 'memory' ? 'A placa está sem memória livre agora. Reinicie-a e tente de novo.' :
              e.codigo === 'soma' ? 'Os dados chegam com falhas pelo cabo. Troque o cabo ou a porta USB e tente de novo.' : 'O Muse não entregou este arquivo.');
          }
          if (e.codigo === 'invalid') throw new Error('O Muse mandou um endereço de arquivo que a placa não reconhece.');
          if (e.codigo === 'memory' || (['failed', 'soma'].includes(e.codigo) && falhas > 3 && caminho !== IDENTIDADE)) this.quanto = Math.max(1024, this.quanto >> 1);
          if (e.codigo === 'offline') avisar('Esperando a placa voltar a falar com o Muse');
          await espera(e.codigo === 'soma' ? 50 : Math.min(5000, 500 * falhas));
        }
      }
    }

    async identidade(avisar = () => {}) {
      this.quanto = 8192;             // vem de uma vez só: não aceita pedaços
      const r = await this.pedacoCerto(IDENTIDADE, 0, avisar);
      if (r.status === 401 || r.status === 403) throw new Error('O seu Muse não deixou esta placa ler o avatar. Refaça o pareamento da placa e aceite a permissão de identidade no app.');
      if (r.status !== 200) throw new Error(`O Muse respondeu com o erro ${r.status} ao pedido do avatar.`);
      return JSON.parse(new TextDecoder().decode(r.bytes));
    }

    async arquivo(caminho, avisar) {
      const partes = [];
      let total = 0;
      for (;;) {
        const r = await this.pedacoCerto(caminho, total, t => avisar(total, t));
        if (r.status === 416) break;
        if (r.status !== 206 && !(r.status === 200 && !total)) throw new Error(`O Muse respondeu com o erro ${r.status} a um dos arquivos.`);
        partes.push(r.bytes);
        total += r.bytes.length;
        avisar(total);
        if (r.bytes.length < r.pediu) break;
      }
      return new Blob(partes);
    }

    /* O que o Muse tem do avatar: [{nome, caminho}], a imagem primeiro. */
    static lista(json) {
      const a = json && json.ok && json.result && json.result.avatar, serve = u => typeof u === 'string' && u.startsWith(ARQUIVO) && /^[\x21-\x7e]{1,500}$/.test(u) && !/["\\#]/.test(u);
      const escolher = v => v && (serve(v.dark) ? v.dark : serve(v.light) ? v.light : null);
      if (!a) return [];
      const lista = [], foto = escolher(a.image), r = a.still_renditions;
      if (foto) {
        const tamanhos = r && Array.isArray(r.sizes) && Array.isArray(r.formats) && r.formats.includes('webp') ? r.sizes.filter(n => Number.isInteger(n) && n > 0 && n <= 1024).sort((x, y) => x - y) : [];
        const n = tamanhos.find(t => t >= 256) || tamanhos.at(-1);
        lista.push({ nome: 'foto', caminho: n ? `${foto}&size=${n}&format=webp` : foto });
      }
      for (const nome of Object.keys(Muse.CLIPES)) {
        const c = escolher(a.video_variants && a.video_variants[nome]);
        if (c) lista.push({ nome, caminho: c });
      }
      return lista;
    }

    async enviar(bytes, avisar) {
      const erro = { no_room: 'Esta placa não tem lugar para um avatar. Grave pelo cabo o sketch mais novo.', too_big: 'O avatar ficou maior que o espaço da placa.', flash: 'A memória da placa não gravou. Tente de novo.' };
      const certo = (r, qual) => { if (!r[qual]) throw new Error(erro[r.error] || `A placa recusou o avatar (${r.error}).`); };
      const crc = new DataView(bytes.buffer, bytes.byteOffset).getUint32(12, true);
      for (let tentativa = 0; ; tentativa++) {
        try {
          avisar(0);
          certo(await this.perguntar(`avatar.begin=${bytes.length}`, 20000), 'begin');
          for (let i = 0; i < bytes.length; i += 600) {
            certo(await this.perguntar(`avatar.data=${i},${paraBase64(bytes.subarray(i, i + 600))}`), 'data');
            avisar(Math.min(1, (i + 600) / bytes.length));
          }
          certo(await this.perguntar(`avatar.commit=${crc}`, 15000), 'commit');
          break;
        } catch (e) {
          if (e.codigo === 'caiu' || tentativa === 2) throw e;
        }
      }
      this.estado = await this.perguntar('avatar?');
      if (this.estado.crc !== crc) throw new Error('A placa não confirmou o avatar novo. Tente de novo.');
      return this.estado;
    }

    /* As versões antes da 1.7.0 não leem o formato novo do avatar. */
    get antiga() { return this.estado.format < 2; }

    /* A resposta aparece no display 2. */
    procurarAtualizacao() { return this.dizer('update.check'); }

    async apagar() {
      const r = await this.perguntar('avatar.clear');
      if (!r.clear) throw new Error('A placa não apagou o avatar.');
      this.estado = await this.perguntar('avatar?');
      return this.estado;
    }

    async fechar() {
      const estava = this.aberta;
      this.aberta = false;
      if (this.leitor) await this.leitor.cancel().catch(() => {});
      await this.leitura;
      if (estava) this.escritor.releaseLock();
      await this.porta.close().catch(() => {});
    }
  }

  Object.assign(Muse, { Placa });
})(window.Muse);

/* Os dois displays na página: o avatar sai do arquivo pronto, com o mesmo desenho e o mesmo tempo da placa. */
'use strict';

(function (Muse) {
  const { LADO } = Muse;
  const NOMES = { idle: 'Pronto', listening: 'Ouvindo', thinking: 'Pensando', working: 'Trabalhando', speaking: 'Respondendo', happy: 'Feliz', boot: 'Ligando', error: 'Erro', off: 'Até logo' };
  const CORES = { idle: '#a77dff', listening: '#5cb8ff', thinking: '#e07bff', working: '#ffb54d', speaking: '#6ff0bf', happy: '#a77dff', boot: '#a9c0ff', error: '#ff5c5c', off: '#7c72d0' };

  /* A tela de um passo, com dois pontos por quadradinho, como na placa. O que é preto fica vazio. */
  function desenhar(ctx, pacote, { clipe, passo, olhar }) {
    const cel = pacote.tela(passo, olhar, clipe.olhares), cores = pacote.paletas[clipe.paleta], img = ctx.createImageData(LADO * 2, LADO * 2), d = new Uint32Array(img.data.buffer);
    const tinta = cores.map(([r, g, b], i) => (i ? (0xFF000000 | b << 16 | g << 8 | r) >>> 0 : 0));
    for (let y = 0, i = 0; y < LADO * 2; y++) for (let x = 0; x < LADO * 2; x++, i++) d[i] = tinta[cel[(y >> 1) * LADO + (x >> 1)]];
    ctx.putImageData(img, 0, 0);
  }

  /* A janela redonda de uma miniatura, em degraus: 80 quadradinhos de lado, com o aro na cor do estado. */
  function aro(lado, cor) {
    const c = Muse.tela(lado), x = c.getContext('2d'), k = lado / 80;
    for (let j = 0; j < 80; j++) for (let i = 0; i < 80; i++) {
      const r = Math.hypot(i - 39.5, j - 39.5);
      if (r > 40 || r < 38) continue;
      x.fillStyle = cor;
      x.fillRect(i * k, j * k, k, k);
    }
    return c;
  }

  /* A boca de uma resposta sem som, parecida com o ritmo do firmware. */
  const fala = t => Math.max(0, 0.42 + 0.4 * Math.sin(t / 95) + 0.3 * Math.sin(t / 61 + 1)) * (Math.sin(t / 700) > -0.75 ? 1 : 0);

  class Previa {
    constructor(principal, painel) {
      this.a = principal.getContext('2d');
      this.b = painel.getContext('2d');
      this.estado = 'idle';
      this.minis = [];
      this.parado = matchMedia('(prefers-reduced-motion: reduce)');
      const quadro = t => { this.passo(t); requestAnimationFrame(quadro); };
      requestAnimationFrame(quadro);
    }

    mostrar(pacote) {
      this.pacote = pacote;
      this.tocador = pacote && new Muse.Tocador(pacote);
      this.minis.forEach(m => { m.tocador = pacote && new Muse.Tocador(pacote); m.ultimo = -1; });
      this.ultimo = -1;
    }

    escolher(estado) {
      this.estado = estado;
      if (this.tocador) this.tocador.estado = null;
    }

    /* Uma miniatura que toca só um estado, dentro de uma janela redonda, num canvas de 240 pontos. */
    miniatura(canvas, estado) {
      const ctx = canvas.getContext('2d'), lado = canvas.width;
      const borda = aro(lado, CORES[estado]);
      ctx.drawImage(borda, 0, 0);
      this.minis.push({ ctx, lado, borda, estado, tocador: this.pacote && new Muse.Tocador(this.pacote), ultimo: -1 });
    }

    passo(t) {
      if (this.t && t - this.t < 40) return;
      this.t = t;
      this.painel(t);
      if (!this.pacote) return;
      const n = this.tocador.agora(this.estado, t, this.estado === 'listening' ? this.voz(t) : 0, fala(t)), chave = n.passo * 16 + n.olhar;
      if (chave !== this.ultimo) {
        this.ultimo = chave;
        desenhar(this.a, this.pacote, n);
      }
      for (const m of this.minis) {
        if (this.parado.matches && m.ultimo >= 0) continue;   // quem pede menos movimento vê as poses paradas
        /* As poses que tocam uma vez só recomeçam, para dar para ver. */
        if (!m.de || t - m.de > 6000) { m.de = t; m.tocador.estado = null; }
        const q = m.tocador.agora(m.estado, t, this.voz(t), fala(t)), k = q.passo * 16 + q.olhar;
        if (k === m.ultimo) continue;
        m.ultimo = k;
        desenhar(m.ctx, this.pacote, q);
        m.ctx.drawImage(m.borda, 0, 0);
      }
    }

    voz(t) { return Math.max(0, 0.35 + 0.35 * Math.sin(t / 260) + 0.15 * Math.sin(t / 90)); }

    painel(t) {
      const c = this.b, hora = new Date(), texto = hora.toTimeString().slice(0, 5), chave = `${texto}${this.estado}${['thinking', 'working', 'boot'].includes(this.estado) ? t / 60 | 0 : ''}`;
      if (chave === this.painelDe) return;
      this.painelDe = chave;
      c.fillStyle = '#000';
      c.fillRect(0, 0, 240, 240);
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.strokeStyle = CORES[this.estado];
      c.beginPath();
      const gira = ['thinking', 'working', 'boot'].includes(this.estado) ? t / 260 : 0;
      c.arc(120, 120, 113, gira, gira + (gira ? 1.5 : 2 * Math.PI));
      c.stroke();
      c.textAlign = 'center';
      c.fillStyle = '#fff';
      c.font = '600 50px Leitura, "Segoe UI", sans-serif';
      c.fillText(texto, 120, 118);
      c.fillStyle = CORES[this.estado];
      c.font = '600 21px Leitura, "Segoe UI", sans-serif';
      c.fillText(NOMES[this.estado], 120, 156);
    }
  }

  Object.assign(Muse, { Previa, NOMES, CORES });
})(window.Muse);

/* Os dois displays na página: o avatar sai do arquivo pronto, com o mesmo desenho e o mesmo tempo da placa. */
'use strict';

(function (Muse) {
  const { LADO } = Muse;
  const NOMES = { idle: 'Pronto', listening: 'Ouvindo', thinking: 'Pensando', working: 'Trabalhando', speaking: 'Respondendo', happy: 'Feliz', boot: 'Ligando', error: 'Erro', off: 'Até logo' };
  const CORES = { idle: '#a77dff', listening: '#5cb8ff', thinking: '#e07bff', working: '#ffb54d', speaking: '#6ff0bf', happy: '#a77dff', boot: '#a9c0ff', error: '#ff5c5c', off: '#7c72d0' };

  /* Um quadro na tela, com a grade fina que a placa também desenha. */
  function desenhar(ctx, pacote, celulas, px, x0 = 0, y0 = 0) {
    const img = ctx.createImageData(px, px), d = img.data, cor = pacote.paleta;
    for (let y = 0; y < px; y++) {
      const cy = y * LADO / px | 0, fimY = px >= 2 * LADO && ((y + 1) * LADO / px | 0) !== cy;
      for (let x = 0; x < px; x++) {
        const cx = x * LADO / px | 0, n = celulas[cy * LADO + cx], i = (y * px + x) * 4;
        const e = n && (fimY || (px >= 2 * LADO && ((x + 1) * LADO / px | 0) !== cx)) ? 0.75 : 1;
        d[i] = cor[n][0] * e; d[i + 1] = cor[n][1] * e; d[i + 2] = cor[n][2] * e; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, x0, y0);
  }

  /* A boca de uma resposta sem som, parecida com o ritmo do firmware. */
  const fala = t => Math.max(0, 0.42 + 0.4 * Math.sin(t / 95) + 0.3 * Math.sin(t / 61 + 1)) * (Math.sin(t / 700) > -0.75 ? 1 : 0);

  class Previa {
    constructor(principal, painel) {
      this.a = principal.getContext('2d');
      this.b = painel.getContext('2d');
      this.estado = 'idle';
      this.minis = [];
      this.a.fillStyle = '#9fb4b6';
      this.a.textAlign = 'center';
      this.a.font = '600 19px "Segoe UI", Roboto, sans-serif';
      ['O seu avatar', 'aparece aqui'].forEach((t, i) => this.a.fillText(t, 120, 116 + i * 26));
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

    /* Uma miniatura que toca só um estado. */
    miniatura(canvas, estado) {
      this.minis.push({ ctx: canvas.getContext('2d'), estado, tocador: this.pacote && new Muse.Tocador(this.pacote), ultimo: -1 });
    }

    passo(t) {
      if (this.t && t - this.t < 40) return;
      this.t = t;
      this.painel(t);
      if (!this.pacote) return;
      const n = this.tocador.quadro(this.estado, t, this.estado === 'listening' ? this.voz(t) : 0, fala(t));
      if (n !== this.ultimo) {
        if (this.ultimo < 0) this.a.clearRect(0, 0, 240, 240);
        this.ultimo = n;
        desenhar(this.a, this.pacote, this.pacote.quadro(n), 192, 24, 24);
      }
      for (const m of this.minis) {
        /* As poses que tocam uma vez só recomeçam, para dar para ver. */
        if (!m.de || t - m.de > 4200) { m.de = t; m.tocador.estado = null; }
        const q = m.tocador.quadro(m.estado, t, this.voz(t), fala(t));
        if (q !== m.ultimo) { m.ultimo = q; desenhar(m.ctx, this.pacote, this.pacote.quadro(q), 128); }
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
      c.font = '600 50px "Segoe UI", Roboto, sans-serif';
      c.fillText(texto, 120, 118);
      c.fillStyle = CORES[this.estado];
      c.font = '600 21px "Segoe UI", Roboto, sans-serif';
      c.fillText(NOMES[this.estado], 120, 156);
    }
  }

  Object.assign(Muse, { Previa, NOMES });
})(window.Muse);

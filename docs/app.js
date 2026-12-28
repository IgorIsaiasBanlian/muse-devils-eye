/* A página: liga os botões às peças. */
'use strict';

(function (Muse) {
  const $ = id => document.getElementById(id);
  const ROTULO = { foto: 'Imagem', idle: 'Parado', waking: 'Acordando', working: 'Trabalhando', making_something: 'Criando algo', waiting_for_subagents: 'Esperando', milestone_level_up: 'Conquista' };
  const CONECTE = 'Conecte a placa para capturar.';
  const ORIGEM = { muse: 'do Muse', criada: 'criada aqui', sua: 'trocada por você' };
  /* A ordem dos desenhos na folha de poses, e o pedido que a descreve. */
  const FOLHA = ['listening', 'speaking', 'happy', 'thinking', 'error', 'off'];
  const PEDIDO = 'Desenhe uma folha com seis poses do personagem da imagem anexada, em 3 colunas e 2 linhas, todas do mesmo tamanho e com o mesmo espaço em volta. ' +
    'Mantenha exatamente o mesmo personagem: rosto, cores, roupa e proporções. Corpo inteiro, de frente, fundo preto liso, sem texto, sem molduras, sem sombra no chão e sem objetos soltos.\n' +
    'Linha de cima: 1) ouvindo com atenção, com a mão perto da orelha; 2) falando, com a boca aberta e um gesto de mão; 3) muito feliz, de braços para cima.\n' +
    'Linha de baixo: 4) pensando, com a mão no queixo e olhando para cima; 5) chateado, de ombros caídos; 6) dormindo em pé, de olhos fechados.';

  const previa = new Muse.Previa($('principal'), $('painel'));
  let placa = null;
  let brutas = {};                    // {clipe: {quadros, ms}}, como vieram
  let arquivos = {};                  // {clipe: Blob}
  let projeto = null, pronto = null, trocasBrutas = {}, daFonte = ORIGEM.muse;
  let vez = 0;
  let ocupada = '';                   // o que a placa está fazendo pelo cabo, uma coisa por vez

  function erro(id, e) {
    $(id).hidden = !e;
    $(id).textContent = e ? e.message || String(e) : '';
    if (e && !(e instanceof Error && e.message)) console.error(e);
  }

  function baixar(blob, nome) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  const kb = n => `${Math.round(n / 1024).toLocaleString('pt-BR')} KB`;

  /* ---- 1: a placa ---- */

  function mostrarPlaca() {
    const e = placa && placa.estado, c = $('cabo');
    c.classList.toggle('ligada', Boolean(e));
    c.textContent = !e ? 'Placa desconectada' : `Muse ${e.version}, ${e.online ? 'conectado' : 'ainda sem conexão com o Muse'}. ` +
      (e.size ? `Avatar na placa: ${new TextDecoder().decode(Uint8Array.from(e.name.match(/../g) || [], h => parseInt(h, 16)))}` : 'Avatar na placa: o original do Muse');
    $('conectar').hidden = Boolean(e);
    $('desconectar').hidden = !e;
    $('capturar').disabled = !e || Boolean(ocupada);
    $('porque').hidden = Boolean(e) && ocupada !== 'captura';
    $('original').disabled = !e || !e.size || Boolean(ocupada);
    $('enviar').disabled = !e || !pronto || Boolean(ocupada);
    $('porqueEnviar').hidden = Boolean(e) && ocupada !== 'captura';
    $('porqueEnviar').textContent = e ? 'Espere a captura terminar para enviar.' : 'Conecte a placa, na etapa 1, para enviar.';
  }

  $('conectar').onclick = async () => {
    erro('erroPlaca');
    const nova = new Muse.Placa();
    $('conectar').disabled = true;
    $('cabo').textContent = 'Esperando a placa responder';
    try {
      await nova.abrir();
      placa = nova;
      nova.addEventListener('caiu', () => { if (placa === nova) { placa = null; mostrarPlaca(); } });
    } catch (e) {
      if (e.name !== 'NotFoundError') erro('erroPlaca', e);   // a pessoa fechou a lista de portas
    }
    $('conectar').disabled = false;
    mostrarPlaca();
  };
  $('desconectar').onclick = async () => {
    const velha = placa;
    placa = null;
    mostrarPlaca();
    await velha.fechar();
  };

  /* ---- 2: a fonte ---- */

  function linhaDeArquivo(nome) {
    const li = document.createElement('li'), t = document.createElement('span'), p = document.createElement('progress'), n = document.createElement('span');
    t.textContent = ROTULO[nome];
    li.append(t, p, n);
    $('arquivos').append(li);
    return {
      andou(total, texto) { n.textContent = texto || kb(total); },
      chegou(blob) {
        const a = document.createElement('a');
        a.href = '#';
        a.textContent = `Baixar, ${kb(blob.size)}`;
        a.onclick = e => { e.preventDefault(); baixar(blob, `${nome}.${{ 'video/mp4': 'mp4', 'image/webp': 'webp', 'image/png': 'png' }[blob.type] || 'jpg'}`); };
        p.remove();
        n.replaceWith(document.createElement('span'), a);
      },
      falhou(e) { p.remove(); n.replaceWith(document.createElement('span'), Object.assign(document.createElement('span'), { textContent: e.message })); },
    };
  }

  async function comTipo(blob) {
    const b = new Uint8Array(await blob.slice(0, 12).arrayBuffer()), s = String.fromCharCode(...b);
    return new Blob([blob], { type: s.slice(4, 8) === 'ftyp' ? 'video/mp4' : s.startsWith('RIFF') ? 'image/webp' : s.startsWith('\x89PNG') ? 'image/png' : 'image/jpeg' });
  }

  $('capturar').onclick = async () => {
    erro('erroFonte');
    ocupada = 'captura';
    mostrarPlaca();
    $('arquivos').replaceChildren();
    const ficar = navigator.wakeLock && await navigator.wakeLock.request('screen').catch(() => null);
    try {
      const nota = t => { $('porque').hidden = false; $('porque').textContent = t; };
      nota('Perguntando ao Muse qual é o seu avatar');
      const id = await placa.identidade(nota), lista = Muse.Placa.lista(id), revisao = String(id.result && id.result.updated_ms);
      if (!lista.length) throw new Error('O seu Muse não tem um avatar próprio, ou ele ainda está sendo criado. Escolha um no app Muse e tente de novo.');
      const guardado = await Muse.guarda.ler('captura'), jaTem = guardado && guardado.revisao === revisao ? guardado.arquivos : {}, veio = {};
      const linhas = lista.map(a => linhaDeArquivo(a.nome));
      for (const [i, a] of lista.entries()) {
        nota(`Trazendo ${i + 1} de ${lista.length}. Não desligue a placa.`);
        try {
          veio[a.nome] = jaTem[a.nome] || await comTipo(await placa.arquivo(a.caminho, linhas[i].andou));
          linhas[i].chegou(veio[a.nome]);
          await Muse.guarda.por('captura', { revisao, arquivos: veio });
        } catch (e) {
          if (!placa) throw e;
          linhas[i].falhou(e);
        }
      }
      if (!veio.idle && !veio.foto) throw new Error('Nenhum arquivo do avatar chegou. Tente de novo com a placa mais perto do roteador.');
      nota('Captura completa.');
      const nome = id.result && typeof id.result.name === 'string' ? id.result.name.slice(0, 28) : '';
      if (nome) $('nome').value = nome;
      await comecar(veio);
    } catch (e) {
      erro('erroFonte', e);
    }
    if (ficar) ficar.release();
    ocupada = '';
    mostrarPlaca();
  };

  $('deArquivo').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    erro('erroFonte');
    $('arquivos').replaceChildren();
    try { await comecar({ idle: f }, 'do seu arquivo'); } catch (x) { erro('erroFonte', x); }
  };

  $('abrirSalvo').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    erro('erroFonte');
    try {
      const pacote = new Muse.Pacote(new Uint8Array(await f.arrayBuffer())).conferir();
      pronto = { bytes: pacote.bytes, pacote };
      projeto = null;
      arquivos = {};
      vez++;                          // larga o que ainda estivesse sendo criado
      $('andamento').hidden = $('exemplo').hidden = true;
      $('porque').textContent = placa ? '' : CONECTE;
      document.body.classList.add('salvo');
      $('nome').value = pacote.nome;
      $('nome').disabled = true;
      $('etapa3').inert = $('etapa4').inert = true;
      mostrarPronto();
    } catch (x) { erro('erroFonte', x); }
  };

  /* Abre os arquivos e prepara o projeto. */
  async function comecar(novos, de = ORIGEM.muse) {
    const abertas = {}, velhos = arquivos;
    arquivos = novos;
    vez++;                            // o que estava sendo criado não interessa mais
    esperar(true);
    $('porque').hidden = false;
    try {
      for (const [nome, blob] of Object.entries(novos)) {
        if (nome === 'foto' && novos.idle) continue;   // a foto só serve quando não há vídeo dela parada
        $('porque').textContent = `Abrindo: ${ROTULO[nome]}`;
        try { abertas[nome === 'foto' ? 'idle' : nome] = await Muse.abrir(blob); } catch (e) {
          if (nome === 'idle' && novos.foto) abertas.idle = await Muse.abrir(novos.foto);
          else if (nome === 'idle' || nome === 'foto') throw e;
        }
      }
    } catch (e) {
      if (arquivos !== novos) return;
      arquivos = velhos;              // fica o avatar que já estava na página
      $('porque').textContent = placa ? '' : CONECTE;
      esperar(false);
      if (projeto) refazer();
      throw e;
    }
    if (arquivos !== novos) return;   // no meio do caminho chegou outro avatar
    $('porque').textContent = placa ? '' : CONECTE;
    $('exemplo').hidden = true;
    daFonte = de;
    brutas = abertas;
    trocasBrutas = {};
    $('nome').disabled = false;
    document.body.classList.remove('salvo');
    const n = brutas.idle.quadros.length;
    $('quadro').max = n - 1;
    $('linhaQuadro').hidden = n < 2;
    $('quadro').value = maisComum(brutas.idle.quadros);
    projeto = { trocas: {}, fontes: {} };
    recortarTudo();
    acharRosto();
    esperar(false);
    await refazer();
  }

  /* Enquanto um avatar abre, as etapas dele esperam. */
  function esperar(sim) {
    $('etapa3').inert = $('etapa4').inert = sim || !projeto;
    $('etapa5').inert = sim || !pronto;
    $('andamento').hidden = !sim;
    if (sim) $('andamento').value = 0;
  }

  /* O quadro mais parecido com todos os outros: nem piscando nem no meio de um gesto. */
  function maisComum(quadros) {
    if (quadros.length < 3) return 0;
    const m = quadros.map(Muse.miniatura), media = new Float32Array(m[0].length);
    for (const q of m) q.forEach((v, i) => { media[i] += v / m.length; });
    return m.map((q, i) => [Muse.diferenca(q, media), i]).sort((a, b) => a[0] - b[0])[0][1];
  }

  /* ---- 3: recorte, rosto e tamanho ---- */

  const numero = id => Number($(id).value);

  function recortar(fonte) {
    const cor = Muse.corDoFundo(fonte.quadros[0]);
    fonte.semFundo = cor !== undefined;
    return { quadros: fonte.quadros.map(q => Muse.recortar(q, cor, numero('corte'))), ms: fonte.ms };
  }
  const caixaDe = q => Muse.limites(q) || { x0: 0, y0: 0, x1: Muse.P, y1: Muse.P };

  function recortarTudo() {
    for (const [nome, f] of Object.entries(brutas)) projeto.fontes[nome] = recortar(f);
    for (const [estado, f] of Object.entries(trocasBrutas)) recortarTroca(estado, f);
    nivelarFolha();
    $('notaFundo').hidden = brutas.idle.semFundo;
    escolherNeutro();
  }

  function recortarTroca(estado, f) {
    const r = recortar(f);
    projeto.trocas[estado] = { ...r, caixa: caixaDe(r.quadros[0]) };
  }

  /* Os desenhos de uma folha têm todos a mesma escala: quem está sentado ou encolhido continua menor. */
  function nivelarFolha() {
    const dela = Object.keys(trocasBrutas).filter(e => trocasBrutas[e].folha).map(e => projeto.trocas[e].caixa);
    const alto = Math.max(...dela.map(c => c.y1 - c.y0));
    for (const c of dela) c.y0 = c.y1 - alto;
  }

  function escolherNeutro() {
    projeto.neutro = projeto.fontes.idle.quadros[numero('quadro')];
    projeto.caixa = caixaDe(projeto.neutro);
    $('neutro').getContext('2d').putImageData(projeto.neutro, 0, 0);
  }

  function acharRosto() {
    projeto.rosto = Muse.achar(projeto.neutro, projeto.caixa);
    for (const c of ['olho', 'olhoAlto', 'bocaLarga']) $(c).value = projeto.rosto[c];
    for (const c of ['temOlhos', 'temBoca']) $(c).checked = projeto.rosto[c];
    $('notaRosto').hidden = projeto.rosto.certo;
    porAlcas();
  }

  const ALCAS = { alcaE: 'e', alcaD: 'd', alcaBoca: 'boca' };
  function porAlcas() {
    for (const [id, qual] of Object.entries(ALCAS)) {
      $(id).style.left = `${projeto.rosto[qual].x / Muse.P * 100}%`;
      $(id).style.top = `${projeto.rosto[qual].y / Muse.P * 100}%`;
      $(id).style.width = `${projeto.rosto[qual === 'boca' ? 'bocaLarga' : 'olho']}px`;
      if (qual !== 'boca') $(id).style.height = `${projeto.rosto.olhoAlto}px`;
      $(id).hidden = !(qual === 'boca' ? projeto.rosto.temBoca : projeto.rosto.temOlhos);
    }
  }
  function moverAlca(qual, x, y) {
    projeto.rosto[qual] = { x: Math.max(0, Math.min(Muse.P, x)), y: Math.max(0, Math.min(Muse.P, y)) };
    $('notaRosto').hidden = true;
    porAlcas();
    logo();
  }
  for (const [id, qual] of Object.entries(ALCAS)) {
    const a = $(id);
    a.onpointerdown = e => a.setPointerCapture(e.pointerId);
    a.onpointermove = e => {
      if (!a.hasPointerCapture(e.pointerId)) return;
      const r = $('rosto').getBoundingClientRect();
      moverAlca(qual, (e.clientX - r.left) / r.width * Muse.P, (e.clientY - r.top) / r.height * Muse.P);
    };
    a.onkeydown = e => {
      const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
      if (!d) return;
      e.preventDefault();
      moverAlca(qual, projeto.rosto[qual].x + d[0], projeto.rosto[qual].y + d[1]);
    };
  }

  for (const c of ['olho', 'olhoAlto', 'bocaLarga']) $(c).oninput = () => { projeto.rosto[c] = numero(c); porAlcas(); logo(); };
  for (const c of ['temOlhos', 'temBoca']) $(c).onchange = () => { projeto.rosto[c] = $(c).checked; porAlcas(); logo(); };
  for (const c of ['tamanho', 'altura', 'cores', 'detalhe']) $(c).oninput = () => logo();
  $('quadro').oninput = () => { escolherNeutro(); logo(); };
  $('corte').onchange = () => { recortarTudo(); logo(); };

  let relogio;
  function logo() { clearTimeout(relogio); relogio = setTimeout(refazer, 250); }

  /* ---- 4: as poses ---- */

  const cartoes = {};
  for (const estado of Muse.ESTADOS) {
    const li = document.createElement('li'), c = document.createElement('canvas'), nome = document.createElement('strong'), de = document.createElement('small'), b = document.createElement('p');
    const trocar = document.createElement('label'), entrada = document.createElement('input'), desfazer = document.createElement('button');
    c.width = c.height = 160;
    c.className = 'janela';
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', `Pose: ${Muse.NOMES[estado]}`);
    nome.textContent = Muse.NOMES[estado];
    b.className = 'botoes';
    trocar.className = 'botao';
    entrada.type = 'file';
    entrada.accept = 'image/*,video/mp4,video/webm';
    entrada.setAttribute('aria-label', `Trocar a pose ${Muse.NOMES[estado]}`);
    trocar.append('Trocar', entrada);
    desfazer.textContent = 'Desfazer';
    desfazer.hidden = true;
    b.append(trocar, desfazer);
    li.append(c, nome, de, b);
    $('poses').append(li);
    previa.miniatura(c, estado);
    cartoes[estado] = { de, desfazer };
    entrada.onchange = async () => {
      const f = entrada.files[0];
      entrada.value = '';
      if (!f) return;
      erro('erroPose');
      esperar(true);
      try {
        const nova = await Muse.abrir(f);
        trocasBrutas[estado] = nova;
        recortarTroca(estado, nova);
      } catch (e) { erro('erroPose', e); }
      esperar(false);
      await refazer();
    };
    desfazer.onclick = () => { delete trocasBrutas[estado]; delete projeto.trocas[estado]; refazer(); };

    const l = document.createElement('label'), r = document.createElement('input'), s = document.createElement('span');
    l.style.setProperty('--cor', Muse.CORES[estado]);
    r.type = 'radio';
    r.name = 'estado';
    r.checked = estado === 'idle';
    r.onchange = () => previa.escolher(estado);
    s.textContent = Muse.NOMES[estado];
    l.append(r, s);
    $('estados').append(l);
  }

  previa.miniatura($('vivo'), 'idle');
  $('pedido').textContent = PEDIDO;
  $('copiar').onclick = async () => {
    try { await navigator.clipboard.writeText(PEDIDO); $('copiar').textContent = 'Copiado'; } catch { getSelection().selectAllChildren($('pedido')); $('copiar').textContent = 'Use Ctrl+C'; }
    setTimeout(() => { $('copiar').textContent = 'Copiar o pedido'; }, 2500);
  };
  $('baixarFoto').onclick = () => {
    if (arquivos.foto) { baixar(arquivos.foto, 'avatar.' + (arquivos.foto.type === 'image/webp' ? 'webp' : arquivos.foto.type === 'image/png' ? 'png' : 'jpg')); return; }
    const c = Muse.tela(1024), x = c.getContext('2d'), p = Muse.tela(Muse.P);
    p.getContext('2d').putImageData(projeto.neutro, 0, 0);
    x.fillRect(0, 0, 1024, 1024);
    x.imageSmoothingQuality = 'high';
    x.drawImage(p, 0, 0, 1024, 1024);
    c.toBlob(b => baixar(b, 'avatar.png'));
  };
  $('folha').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    erro('erroPose');
    esperar(true);
    try {
      const b = await createImageBitmap(f).catch(() => { throw new Error('O navegador não conseguiu abrir esta imagem.'); }), l = b.width / 3, a = b.height / 2;
      if (l < 64 || a < 64) throw new Error('Esta folha é pequena demais. Peça uma imagem com pelo menos 600 pontos de largura.');
      for (const [i, estado] of FOLHA.entries()) {
        const c = Muse.tela(Math.floor(l), Math.floor(a));
        c.getContext('2d').drawImage(b, (i % 3) * l, (i / 3 | 0) * a, l, a, 0, 0, c.width, c.height);
        trocasBrutas[estado] = { ...await Muse.abrir(await new Promise(r => c.toBlob(r))), folha: true };
        recortarTroca(estado, trocasBrutas[estado]);
      }
      nivelarFolha();
    } catch (x) { erro('erroPose', x); }
    esperar(false);
    await refazer();
  };

  /* ---- 5: o arquivo ---- */

  async function refazer() {
    if (!projeto) return;
    const minha = ++vez;
    $('andamento').hidden = false;
    $('resultado').textContent = '';
    pronto = null;
    mostrarPlaca();
    try {
      const r = await Muse.criar({
        ...projeto, nome: $('nome').value.trim() || 'Meu avatar', espaco: placa && placa.estado ? Math.min(Muse.ESPACO, placa.estado.room) : Muse.ESPACO,
        ajustes: { tamanho: numero('tamanho'), altura: numero('altura'), cores: numero('cores'), detalhe: numero('detalhe') / 10, firmeza: 0.035 },
        desistir: () => minha !== vez,
      }, v => { if (minha === vez) $('andamento').value = v; });
      if (!r || minha !== vez) return;
      pronto = { bytes: r.bytes, pacote: new Muse.Pacote(r.bytes) };
      for (const [estado, c] of Object.entries(cartoes)) {
        c.de.textContent = r.origem[estado] === 'muse' ? daFonte : ORIGEM[r.origem[estado]];
        c.desfazer.hidden = r.origem[estado] !== 'sua';
      }
      erro('erroEnvio');
      mostrarPronto();
    } catch (e) {
      if (minha === vez) erro('erroEnvio', e);
    }
    if (minha === vez) $('andamento').hidden = true;
  }

  function mostrarPronto() {
    previa.mostrar(pronto.pacote);
    $('etapa5').inert = false;
    $('espaco').value = pronto.bytes.length;
    $('tamanhoTexto').textContent = `${kb(pronto.bytes.length)} de ${kb(Muse.ESPACO)}, ${pronto.pacote.quadros.length} quadros`;
    mostrarPlaca();
  }

  $('nome').onchange = () => refazer();
  $('salvar').onclick = () => { if (pronto) baixar(new Blob([pronto.bytes]), `${pronto.pacote.nome.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'avatar'}.museavatar`); };
  $('enviar').onclick = async () => {
    erro('erroEnvio');
    ocupada = 'envio';
    mostrarPlaca();
    $('andamento').hidden = false;
    $('resultado').textContent = 'Enviando';
    try {
      await placa.enviar(pronto.bytes, v => { $('andamento').value = v; $('resultado').textContent = `Enviando, ${Math.round(v * 100)}%`; });
      $('resultado').textContent = 'Pronto: o avatar já está no display 1.';
    } catch (e) {
      $('resultado').textContent = '';
      erro('erroEnvio', e);
    }
    ocupada = '';
    $('andamento').hidden = true;
    mostrarPlaca();
  };
  $('original').onclick = async () => {
    erro('erroEnvio');
    try { await placa.apagar(); $('resultado').textContent = 'A placa voltou ao personagem original do Muse.'; } catch (e) { erro('erroEnvio', e); }
    mostrarPlaca();
  };
  $('esquecer').onclick = async () => { await Muse.guarda.limpar(); $('resultado').textContent = 'A captura foi apagada deste navegador.'; };

  $('semSerial').hidden = Muse.Placa.existe();
  $('conectar').disabled = !Muse.Placa.existe();

  /* A última captura volta sozinha. Sem ela, quem abre a página é o personagem de exemplo. */
  async function mostrarExemplo() {
    const blob = await Muse.exemplo();
    if (projeto || pronto) return;
    await comecar({ idle: blob }, 'do exemplo');
    $('exemplo').hidden = arquivos.idle !== blob;
  }
  Muse.guarda.ler('captura').then(g => {
    if (projeto || pronto) return;
    if (!g || !(g.arquivos.idle || g.arquivos.foto)) { mostrarExemplo(); return; }
    for (const [nome, blob] of Object.entries(g.arquivos)) linhaDeArquivo(nome).chegou(blob);
    comecar(g.arquivos).catch(e => { erro('erroFonte', e); mostrarExemplo(); });
  });
})(window.Muse);

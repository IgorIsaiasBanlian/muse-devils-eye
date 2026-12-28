/* A página: liga os botões às peças. */
'use strict';

(function (Muse) {
  const $ = id => document.getElementById(id);
  const ROTULO = { foto: 'Imagem', idle: 'Parado', waking: 'Acordando', working: 'Trabalhando', making_something: 'Criando algo', waiting_for_subagents: 'Esperando', milestone_level_up: 'Conquista' };
  const CONECTE = 'Conecte a placa para capturar.', PADRAO = 'Meu avatar';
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
  let trocasArquivos = {};            // {estado: {blob, folha}}, de onde vieram as poses trocadas
  let captura = null;                 // a captura aberta, numa chave; null com outra fonte, que não fica guardada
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
    const antiga = Boolean(e) && placa.antiga;
    $('antiga').hidden = !antiga;
    $('atualizar').disabled = Boolean(ocupada);
    $('enviar').disabled = !e || !pronto || antiga || Boolean(ocupada);
    $('salvar').disabled = !pronto;
    $('porqueEnviar').hidden = Boolean(e) && !antiga && ocupada !== 'captura';
    $('porqueEnviar').textContent = !e ? 'Conecte a placa, na etapa 1, para enviar.' : antiga ? 'Atualize a placa, na etapa 1, para enviar.' : 'Espere a captura terminar para enviar.';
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

  $('atualizar').onclick = async () => {
    try {
      await placa.procurarAtualizacao();
      await $('desconectar').onclick();   // ela reinicia, e volta com outra versão
      $('cabo').textContent = 'Agora olhe o display 2. Depois da atualização, conecte a placa de novo.';
    } catch (e) { erro('erroPlaca', e); }
  };

  /* ---- 2: a fonte ---- */

  function linhaDeArquivo(nome) {
    const li = document.createElement('li'), t = document.createElement('span'), p = document.createElement('progress');
    let n;
    t.textContent = ROTULO[nome];
    $('arquivos').append(li);
    const vazio = () => document.createElement('span'), linha = {
      comecou() { n = vazio(); li.replaceChildren(t, p, n); },
      andou(total, texto) { n.textContent = texto || kb(total); },
      chegou(blob) {
        const a = document.createElement('a');
        a.href = '#';
        a.textContent = `Baixar, ${kb(blob.size)}`;
        a.onclick = e => { e.preventDefault(); baixar(blob, `${nome}.${{ 'video/mp4': 'mp4', 'image/webp': 'webp', 'image/png': 'png' }[blob.type] || 'jpg'}`); };
        li.replaceChildren(t, vazio(), a);
      },
      falhou(e) { li.replaceChildren(t, Object.assign(vazio(), { textContent: e.message })); },
    };
    linha.comecou();
    return linha;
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
      const nome = id.result && typeof id.result.name === 'string' ? id.result.name.slice(0, 28) : '';
      const linhas = lista.map(a => linhaDeArquivo(a.nome));
      /* Um arquivo que falhou volta para a fila: quase sempre foi só um tropeço da conexão. */
      const fila = lista.map((a, i) => ({ ...a, linha: linhas[i], vezes: 0 }));
      while (fila.length) {
        const a = fila.shift();
        nota(a.vezes ? `Tentando de novo: ${ROTULO[a.nome]}. Não desligue a placa.` : `Trazendo ${lista.length - fila.filter(f => !f.vezes).length} de ${lista.length}. Não desligue a placa.`);
        if (a.vezes) a.linha.comecou();
        try {
          veio[a.nome] = jaTem[a.nome] || await comTipo(await placa.arquivo(a.caminho, a.linha.andou));
          a.linha.chegou(veio[a.nome]);
          await Muse.guarda.por('captura', { revisao, nome, arquivos: veio });
        } catch (e) {
          if (!placa) throw e;
          a.linha.falhou(e);
          if (++a.vezes < 3) fila.push(a);
        }
      }
      if (!veio.idle && !veio.foto) throw new Error('Nenhum arquivo do avatar chegou. Tente de novo com a placa mais perto do roteador.');
      nota('Captura completa.');
      await comecarCaptura({ revisao, nome, arquivos: veio });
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
      const pacote = new Muse.Pacote(new Uint8Array(await f.arrayBuffer()));
      pronto = { bytes: pacote.bytes, pacote };
      projeto = captura = null;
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

  /* Os quadros de cada arquivo: {clipe: {quadros, ms}}. */
  async function abrirTodos(novos) {
    const abertas = {}, iguais = new Map(), lista = Object.entries(novos).filter(([nome]) => nome !== 'foto' || !novos.idle);   // a foto só serve quando não há vídeo dela parada
    const quanto = lista.map(() => 0), andou = (i, v) => { quanto[i] = v; $('andamento').value = quanto.reduce((a, b) => a + b) / lista.length * 0.5; };
    await Promise.all(lista.map(async ([nome, blob], i) => {
      const chave = `${blob.size} ${Muse.crc32(new Uint8Array(await blob.arrayBuffer()))}`;    // o Muse repete vídeos com nomes diferentes
      if (!iguais.has(chave)) iguais.set(chave, Muse.abrir(blob, v => andou(i, v)));
      try { abertas[nome === 'foto' ? 'idle' : nome] = await iguais.get(chave); } catch (e) {
        if (nome === 'idle' && novos.foto) abertas.idle = await Muse.abrir(novos.foto);
        else if (nome === 'idle' || nome === 'foto') throw e;
      }
      andou(i, 1);
    }));
    return abertas;
  }

  /* Abre os arquivos e prepara o projeto. */
  async function comecar(novos, de = ORIGEM.muse, qual = null) {
    const velhos = arquivos;
    let abertas;
    arquivos = novos;
    vez++;                            // o que estava sendo criado não interessa mais
    erro('erroEnvio');
    esperar(true);
    $('porque').hidden = false;
    $('porque').textContent = 'Abrindo os arquivos';
    try {
      abertas = await abrirTodos(novos);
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
    captura = qual;
    brutas = abertas;
    trocasBrutas = {};
    trocasArquivos = {};
    $('nome').disabled = false;
    document.body.classList.remove('salvo');
    projeto = { trocas: {}, fontes: {} };
    await recortarTudo();
    if (arquivos !== novos) return;
    esperar(false);
    await refazer();
  }

  const chaveDe = c => JSON.stringify([c.revisao, Object.entries(c.arquivos).map(([nome, blob]) => [nome, blob.size])]);

  /* A captura, com o nome que a pessoa deu a ela, ou o que veio do Muse. */
  async function comecarCaptura(c) {
    $('nome').value = await Muse.guarda.ler('nome') || c.nome || PADRAO;
    await comecar(c.arquivos, ORIGEM.muse, chaveDe(c));
  }

  /* O avatar pronto, e o que é preciso para continuar dele. */
  async function lembrar() {
    if (!captura || !projeto || !pronto) return;
    const { neutro, caixa, rosto, marcada, nivel } = projeto;
    await Muse.guarda.por('projeto', {
      receita: Muse.RECEITA, captura, bytes: pronto.bytes, origem: projeto.origem, trocas: trocasArquivos, neutro, caixa, rosto, marcada, nivel,
      controles: Object.fromEntries(CONTROLES.map(c => [c, $(c).value])), conta: $('contaRosto').textContent, notas: NOTAS.filter(n => !$(n).hidden),
    });
  }

  /* Volta ao avatar que já estava pronto. Os vídeos só são abertos se alguém mexer nele, em acordar(). false: não há um desta
   * captura, ou a pessoa abriu outro enquanto este vinha. */
  async function voltar(c) {
    const g = await Muse.guarda.ler('projeto'), nome = await Muse.guarda.ler('nome') || c.nome || PADRAO;
    if (!g || g.captura !== chaveDe(c) || projeto || pronto) return false;
    const pacote = g.receita === Muse.RECEITA ? new Muse.Pacote(Muse.renomear(g.bytes, nome)) : null;
    arquivos = c.arquivos;
    captura = g.captura;
    trocasArquivos = g.trocas;
    projeto = { dorme: true, trocas: {}, fontes: {}, origem: g.origem, neutro: g.neutro, caixa: g.caixa, rosto: g.rosto, marcada: g.marcada, nivel: pacote ? g.nivel : 0 };
    for (const k of CONTROLES) $(k).value = g.controles[k];
    for (const n of NOTAS) $(n).hidden = !g.notas.includes(n);
    $('temOlhos').checked = g.rosto.temOlhos;
    $('temBoca').checked = g.rosto.temBoca;
    $('contaRosto').textContent = g.conta;
    $('nome').value = nome;
    $('exemplo').hidden = true;
    enquadrarRosto();
    mostrarRosto();
    esperar(false);
    if (pacote) {
      pronto = { bytes: pacote.bytes, pacote };
      mostrarOrigem();
      mostrarPronto();
    } else refazer();                 // a página mudou o jeito de desenhar: vale o que foi ajustado, e o resto sai de novo
    return true;
  }

  /* Abre os vídeos de um avatar que voltou pronto. */
  function acordar() {
    const p = projeto;
    return p.acordando ||= (async () => {
      const abertas = await abrirTodos(arquivos);
      for (const [estado, { blob, folha }] of Object.entries(trocasArquivos)) {
        const f = trocasBrutas[estado] || { ...await Muse.abrir(blob), folha };
        if (projeto === p && trocasArquivos[estado]?.blob === blob) trocasBrutas[estado] = f;
      }
      if (projeto !== p) return;
      brutas = abertas;
      let corte;
      do { corte = numero('corte'); await recortarTudo(); } while (projeto === p && corte !== numero('corte'));   // os ajustes não esperam por isto
      p.dorme = false;
    })().catch(e => { p.acordando = null; throw e; });
  }

  /* Enquanto um avatar abre, as etapas dele esperam. */
  function esperar(sim) {
    $('etapa3').inert = $('etapa4').inert = sim || !projeto;
    $('etapa5').inert = sim || !pronto;
    $('andamento').hidden = !sim;
    if (sim) $('andamento').value = 0;
  }

  /* ---- 3: recorte, rosto e tamanho ---- */

  const CONTROLES = ['zoom', 'altura', 'detalhe', 'corte'], NOTAS = ['notaRosto', 'notaFundo'];
  const numero = id => Number($(id).value), respira = () => new Promise(r => setTimeout(r));

  function recortar(fonte) {
    const cor = Muse.corDoFundo(fonte.quadros[0]);
    fonte.semFundo = cor !== undefined;
    return { quadros: fonte.quadros.map(q => Muse.recortar(q, cor, numero('corte'))), ms: fonte.ms };
  }
  const caixaDe = q => Muse.limites(q) || { x0: 0, y0: 0, x1: Muse.P, y1: Muse.P };

  /* O recorte de tudo, o quadro mais típico do personagem, e o rosto dele. */
  async function recortarTudo() {
    const p = projeto, feitos = new Map();
    for (const [nome, f] of Object.entries(brutas)) {
      if (!feitos.has(f)) { feitos.set(f, recortar(f)); await respira(); }
      p.fontes[nome] = feitos.get(f);
    }
    for (const [estado, f] of Object.entries(trocasBrutas)) recortarTroca(estado, f);
    nivelarFolha();
    $('notaFundo').hidden = brutas.idle.semFundo;
    const parado = p.fontes.idle.quadros;
    p.neutro = parado[parado.length > 2 ? Muse.tipico(parado) : 0];
    p.caixa = caixaDe(p.neutro);
    if (!p.rosto) {
      p.rosto = Muse.achar(p.neutro, p.caixa, parado);
      $('temOlhos').checked = $('temBoca').checked = true;
      $('notaRosto').hidden = p.rosto.certo;
    }
    await respira();
    if (projeto !== p) return;
    if (!p.dorme) enquadrarRosto();   // quem está mexendo no rosto continua vendo o mesmo pedaço
    procurarRosto();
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

  /* Os olhos fechados e a boca aberta que os vídeos já trazem. */
  function procurarRosto() {
    const f = projeto.fontes, r = projeto.rosto, vivo = f.idle.quadros.length > 1;
    projeto.achados = vivo ? Muse.procurar(projeto.neutro, r, f) : null;
    /* A pessoa não corrigiu, e o traço da boca não foi achado, ou está longe de onde ela se mexe: vale onde ela se mexe. */
    const m = projeto.achados && projeto.achados.meio;
    if (m && !projeto.marcada && (!r.traco || Math.hypot(m.x - r.boca.x, m.y - r.boca.y) > r.vao * 0.25)) {
      r.boca = m;
      projeto.achados = Muse.procurar(projeto.neutro, r, f);
    }
    const a = projeto.achados, dela = (tem, achado, feminino) => (!tem ? 'não mexe' : achado ? `do vídeo ${ROTULO[achado.clipe]}` : feminino ? 'desenhada aqui' : 'desenhados aqui');
    $('contaRosto').textContent = `Olhos fechados: ${dela(r.temOlhos, a && a.fechados)}. Boca aberta: ${dela(r.temBoca, a && a.bocas && a.bocas.at(-1), true)}.`;
    mostrarRosto();
  }

  /* O rosto de perto, com uma marca em cada parte. `perto` diz que pedaço da imagem aparece. */
  let perto = { x: 0, y: 0, lado: Muse.P };
  const ALVOS = { alvoE: 'e', alvoD: 'd', alvoBoca: 'boca' };
  function mostrarRosto() {
    const r = projeto.rosto, x = $('neutro').getContext('2d'), folha = Muse.tela(Muse.P);
    folha.getContext('2d').putImageData(projeto.neutro.img, 0, 0);
    x.clearRect(0, 0, 256, 256);
    x.imageSmoothingEnabled = perto.lado > 256;
    x.drawImage(folha, perto.x, perto.y, perto.lado, perto.lado, 0, 0, 256, 256);
    for (const [id, qual] of Object.entries(ALVOS)) {
      $(id).style.left = `${(r[qual].x - perto.x) / perto.lado * 100}%`;
      $(id).style.top = `${(r[qual].y - perto.y) / perto.lado * 100}%`;
      $(id).hidden = !(qual === 'boca' ? r.temBoca : r.temOlhos);
    }
  }
  function enquadrarRosto() {
    const r = projeto.rosto, lado = Math.min(Muse.P, Math.max(80, r.vao * 3.6)), dentro = v => Math.max(0, Math.min(Muse.P - lado, v));
    perto = { x: dentro((r.e.x + r.d.x) / 2 - lado / 2), y: dentro((r.e.y + r.d.y) / 2 - lado * 0.42), lado };
  }

  function marcar(x, y) {
    const r = projeto.rosto, qual = document.querySelector('input[name=marca]:checked').value, limite = v => Math.max(0, Math.min(Muse.P - 1, v));
    r[qual] = { x: limite(x), y: limite(y) };
    r.vao = Math.max(8, Math.hypot(r.d.x - r.e.x, r.d.y - r.e.y));
    projeto.marcada = true;
    $('notaRosto').hidden = true;
    mostrarRosto();
    clearTimeout(relogio);
    relogio = setTimeout(refazerRosto, 300);
  }
  $('neutro').onclick = e => {
    const b = $('neutro').getBoundingClientRect();
    marcar(perto.x + (e.clientX - b.left) / b.width * perto.lado, perto.y + (e.clientY - b.top) / b.height * perto.lado);
  };
  $('neutro').onkeydown = e => {
    const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key], de = projeto.rosto[document.querySelector('input[name=marca]:checked').value];
    if (!d) return;
    e.preventDefault();
    marcar(de.x + d[0], de.y + d[1]);
  };
  /* Quem ainda dorme procura o rosto ao acordar. */
  function refazerRosto() { if (!projeto.dorme) procurarRosto(); refazer(); }
  for (const c of ['temOlhos', 'temBoca']) $(c).onchange = () => { projeto.rosto[c] = $(c).checked; refazerRosto(); };
  for (const c of ['zoom', 'altura', 'detalhe']) $(c).oninput = () => logo();
  $('corte').onchange = async () => {
    if (projeto.dorme) { refazer(); return; }
    esperar(true);
    await recortarTudo();
    esperar(false);
    refazer();
  };

  let relogio;
  function logo() { clearTimeout(relogio); relogio = setTimeout(refazer, 250); }

  /* ---- 4: as poses ---- */

  const cartoes = {};
  for (const estado of Muse.ESTADOS) {
    const li = document.createElement('li'), c = document.createElement('canvas'), nome = document.createElement('strong'), de = document.createElement('small'), b = document.createElement('p');
    const trocar = document.createElement('label'), entrada = document.createElement('input'), desfazer = document.createElement('button');
    c.width = c.height = 240;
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
        trocasArquivos[estado] = { blob: f };
        recortarTroca(estado, nova);
      } catch (e) { erro('erroPose', e); }
      esperar(false);
      await refazer();
    };
    desfazer.onclick = () => { delete trocasBrutas[estado]; delete trocasArquivos[estado]; delete projeto.trocas[estado]; refazer(); };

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
    p.getContext('2d').putImageData(projeto.neutro.img, 0, 0);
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
        trocasArquivos[estado] = { blob: await new Promise(r => c.toBlob(r)), folha: true };
        trocasBrutas[estado] = { ...await Muse.abrir(trocasArquivos[estado].blob), folha: true };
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
    $('andamento').value = 0;
    $('resultado').textContent = '';
    erro('erroEnvio');
    pronto = null;
    mostrarPlaca();
    try {
      if (projeto.dorme) await acordar();
      if (minha !== vez) return;
      const r = await Muse.criar({
        ...projeto, nome: $('nome').value.trim() || PADRAO, espaco: placa && placa.estado ? Math.min(Muse.ESPACO, placa.estado.room) : Muse.ESPACO,
        ajustes: { zoom: numero('zoom') / 100, altura: numero('altura'), detalhe: numero('detalhe') / 10 },
        desistir: () => minha !== vez,
      }, v => { if (minha === vez) $('andamento').value = Math.max($('andamento').value, v); });
      if (!r || minha !== vez) return;
      projeto.nivel = r.nivel;
      projeto.origem = r.origem;
      pronto = { bytes: r.bytes, pacote: new Muse.Pacote(r.bytes) };
      mostrarOrigem();
      mostrarPronto();
      lembrar();
    } catch (e) {
      if (minha === vez) erro('erroEnvio', e);
    }
    if (minha === vez) $('andamento').hidden = true;
  }

  function mostrarOrigem() {
    for (const [estado, c] of Object.entries(cartoes)) {
      const o = projeto.origem[estado];
      c.de.textContent = o === 'muse' ? daFonte : ORIGEM[o];
      c.desfazer.hidden = o !== 'sua';
    }
  }

  function mostrarPronto() {
    previa.mostrar(pronto.pacote);
    $('etapa5').inert = false;
    $('espaco').value = pronto.bytes.length;
    $('tamanhoTexto').textContent = `${kb(pronto.bytes.length)} de ${kb(Muse.ESPACO)}, ${pronto.pacote.quadros.length} desenhos`;
    mostrarPlaca();
  }

  /* O nome fica guardado a cada letra: fechar a página não pode custar outro. */
  $('nome').oninput = () => { if (captura) Muse.guarda.por('nome', $('nome').value.trim()); };
  $('nome').onchange = () => { if (pronto) { pronto = { bytes: Muse.renomear(pronto.bytes, $('nome').value.trim()) }; pronto.pacote = new Muse.Pacote(pronto.bytes); mostrarPronto(); } else refazer(); };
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
  $('esquecer').onclick = async () => { captura = null; await Muse.guarda.limpar(); $('resultado').textContent = 'A captura foi apagada deste navegador.'; };

  $('semSerial').hidden = Muse.Placa.existe();
  $('conectar').disabled = !Muse.Placa.existe();

  /* A última captura volta sozinha. Sem ela, quem abre a página é o personagem de exemplo. */
  async function mostrarExemplo() {
    const blob = await Muse.exemplo();
    if (projeto || pronto) return;
    await comecar({ idle: blob }, 'do exemplo');
    $('exemplo').hidden = arquivos.idle !== blob;
  }
  Muse.guarda.ler('captura').then(async g => {
    if (projeto || pronto) return;
    if (!g || !(g.arquivos.idle || g.arquivos.foto)) { mostrarExemplo(); return; }
    const jaVeio = await voltar(g).catch(() => { projeto = pronto = null; return false; });
    if (!jaVeio && (projeto || pronto)) return;
    for (const [nome, blob] of Object.entries(g.arquivos)) linhaDeArquivo(nome).chegou(blob);
    if (!jaVeio) comecarCaptura(g).catch(e => { erro('erroFonte', e); mostrarExemplo(); });
  });
})(window.Muse);

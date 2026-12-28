/* O que já veio da placa fica neste navegador: a captura leva minutos, e recarregar a página não pode custar outra.
 * captura: {revisao, nome, arquivos: {clipe: Blob}}, como veio do Muse. nome: o que a pessoa escreveu. projeto: o avatar pronto e
 * o que foi ajustado nele (lembrar(), em app.js), para a página abrir sem refazer nada. */
'use strict';

(function (Muse) {
  function banco() {
    return new Promise((ok, falha) => {
      const p = indexedDB.open('avatar-do-muse', 1);
      p.onupgradeneeded = () => p.result.createObjectStore('arquivos');
      p.onsuccess = () => ok(p.result);
      p.onerror = () => falha(p.error);
    });
  }

  async function com(modo, fazer) {
    const b = await banco();
    try {
      return await new Promise((ok, falha) => {
        const t = b.transaction('arquivos', modo), p = fazer(t.objectStore('arquivos'));
        t.oncomplete = () => ok(p.result);
        t.onabort = t.onerror = () => falha(t.error);
      });
    } finally {
      b.close();
    }
  }

  /* Sem lugar ou em janela anônima a página funciona do mesmo jeito, só não lembra. */
  Muse.guarda = {
    ler: chave => com('readonly', l => l.get(chave)).catch(() => undefined),
    por: (chave, valor) => com('readwrite', l => l.put(valor, chave)).catch(() => {}),
    limpar: () => com('readwrite', l => l.clear()).catch(() => {}),
  };
})(window.Muse);

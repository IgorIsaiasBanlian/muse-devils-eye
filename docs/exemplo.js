/* O personagem de exemplo, um diabinho de menta desenhado aqui mesmo. Ele passa pelo mesmo caminho de qualquer
 * avatar, então a página já abre viva: dá para mexer em tudo antes de trazer o seu. */
'use strict';

(function (Muse) {
  const MENTA = '#4fdcb4', SOMBRA = '#1f9c8c', CLARO = '#b8f7dd', CHIFRE = '#ffc23d', CHIFRE_SOMBRA = '#e0801e', ROSA = '#ff7fa8', OLHO = '#231442';

  Muse.exemplo = function () {
    const c = Muse.tela(512), x = c.getContext('2d');
    const forma = (cor, d) => { x.fillStyle = cor; x.fill(new Path2D(d)); };
    const risco = (cor, largura, d) => { x.strokeStyle = cor; x.lineWidth = largura; x.lineCap = 'round'; x.stroke(new Path2D(d)); };
    const bola = (cor, cx, cy, rx, ry) => { x.fillStyle = cor; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI); x.fill(); };

    /* cauda, com a ponta em seta */
    risco(SOMBRA, 22, 'M360 434C448 446 480 396 452 336');
    forma(CHIFRE, 'M440 254L496 330L408 344Z');

    /* chifres curtos, curvados para fora */
    forma(CHIFRE, 'M150 178C112 164 84 128 92 74C116 104 148 110 196 126Z');
    forma(CHIFRE_SOMBRA, 'M150 178C112 164 84 128 92 74C100 116 128 140 168 150Z');
    forma(CHIFRE, 'M362 178C400 164 428 128 420 74C396 104 364 110 316 126Z');
    forma(CHIFRE_SOMBRA, 'M362 178C400 164 428 128 420 74C412 116 384 140 344 150Z');

    /* pés e corpo de gota, com a sombra do lado direito */
    bola(SOMBRA, 190, 466, 46, 22);
    bola(SOMBRA, 322, 466, 46, 22);
    forma(SOMBRA, 'M256 112C376 112 424 236 424 326C424 420 350 462 256 462C162 462 88 420 88 326C88 236 136 112 256 112Z');
    forma(MENTA, 'M244 112C352 112 396 232 396 316C396 404 326 440 240 440C154 440 88 404 88 322C88 236 136 112 244 112Z');
    forma(CLARO, 'M172 160C140 184 120 226 116 270C108 232 126 178 172 160Z');

    /* rosto */
    bola(ROSA, 130, 344, 25, 15);
    bola(ROSA, 358, 344, 25, 15);
    for (const cx of [184, 304]) {
      bola(OLHO, cx, 272, 25, 38);
      bola('#fff', cx - 7, 257, 10, 13);
    }
    risco(OLHO, 11, 'M218 336C228 356 260 356 270 336');
    forma('#fff', 'M254 349L270 341L266 364Z');
    return new Promise(pronto => c.toBlob(pronto, 'image/png'));
  };
})(window.Muse);

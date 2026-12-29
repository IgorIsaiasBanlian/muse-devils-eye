- **Cores do painel.** O display 2 tem seis temas prontos: Padrão, Roxo, Verde, Vermelho, Âmbar e Preto e branco. Escolha em "Cores do painel", no menu do botão, ou peça ao Muse. O avatar não muda.
- **As suas próprias cores.** O Muse pode pintar o fundo, o aro, o texto, o texto menor, o título, as horas, o símbolo de Wi-Fi e os ícones, cada um por si. O comando é `panel.set_theme`, com cores em `RRGGBB`, e só muda o que ele enviar.
- **Nada de tela ilegível.** Uma cor de texto parecida demais com o fundo é recusada, com o motivo, e nada muda. Os avisos em verde, laranja e vermelho continuam com o mesmo sentido em todos os temas.
- **Vale em tudo o que aparece no display 2,** na hora e também de cabeça para baixo: textos, clima, relógio, respostas, perguntas, avisos, pareamento e atualização. Fica gravado depois de desligar, de atualizar e de gravar o sketch de novo.
- **Versão nova, no menu do botão.** Você decide ali o que a placa faz ao achar uma versão nova: Avisar, Instalar de madrugada ou Só quando eu pedir. Em "Só quando eu pedir" ela não procura ao ligar nem reinicia de madrugada para isso.
- **Volta mais certa da renovação da credencial.** Às vezes a renovação era pulada porque outra tarefa estava com a vez, e a placa passava mais de um minuto em "Conectando". Agora ela espera a vez. E a conexão nova só abre depois que a memória da antiga foi devolvida, o que acaba com as quedas mais fundas de memória nesse momento.
- As telas continuam iguais às de antes enquanto você não escolher outro tema. O avatar, o giro, o pareamento, o Wi-Fi, os ajustes e a contagem de reinícios continuam. Não precisa mudar o sketch nem enviar o avatar de novo.

Da 1.8.4, se você ainda não a instalou:

- **O menu ficou só com o que faz efeito na sua placa.** Saíram Volume, Alto-falante, Repouso automático, Bateria e Desligar, que não mudavam nada em uma placa sem alto-falante e ligada na tomada, e Config. pelo celular, que só serve a uma página para desenvolvedores. No T8-C3 com bateria, Repouso automático e Bateria continuam. O Ganho do mic só aparece quando o microfone é achado.
- **Procurar atualização, no menu do botão.** Nas placas ESP32-C3, a busca pedida agora leva poucos segundos e não reinicia a placa: ela sai da conversa, pergunta ao GitHub e volta. Vale também para o pedido feito ao Muse. A versão atual aparece embaixo do nome do item, ou a nova, quando já foi achada.
- **Testar o microfone, no menu do botão.** Depois de soldar o INMP441, a própria placa diz se está captando a sua voz, ou qual fio conferir. Não precisa mais do Monitor Serial.
- **Saúde da placa, no menu do botão.** Há quanto tempo ela está ligada, a memória livre, quantas vezes ligou, quantas foram por defeito, e o motivo e a hora do último.
- **Reiniciar, no menu do botão,** sem tirar da tomada.
- **Apagar a tela agora apaga de verdade.** Com a placa na tomada, as telas acendiam de novo na mesma hora. Agora ficam apagadas até um toque, mesmo que a placa se atualize de madrugada. O Muse sabe quando elas estão apagadas.
- O avatar, o giro das telas, o pareamento, o Wi-Fi, os ajustes e a contagem de reinícios continuam. Não precisa mudar o sketch nem enviar o avatar de novo.

Da 1.8.3, se você ainda não a instalou:

- **As telas giram 180 graus, juntas ou uma de cada vez.** No menu do botão há três itens novos: "Girar as duas telas", "Girar o avatar" e "Girar o painel". Toque até o item e segure.
- **O Muse também gira.** Peça "gire as telas em 180 graus" ou "gire só o painel". O comando é `panel.set_rotation`, e a posição de cada tela aparece em `rotation`, no `panel.status`.
- **Vale para tudo o que aparece:** avatar, textos, clima, relógio, menu, avisos, pareamento e atualização. A imagem é a mesma, só virada.
- **A escolha fica gravada.** Ela continua depois de desligar, de atualizar pela internet e de gravar o sketch de novo.
- Avatar, expressões, fonte, brilho, pareamento, Wi-Fi, relógio e contagem de reinícios continuam como estavam. Não precisa mudar o sketch.

Da 1.8.2, se você ainda não a instalou:

- **Corrigida a causa dos reinícios sozinhos.** Eles aconteciam nas ESP32-C3 com um texto no display 2: ao renovar a credencial com o Muse, a memória acabava por um instante, bem na hora de desenhar.
- **A renovação ocupa menos memória.** A sessão antiga é encerrada antes de a nova conexão abrir, e o display 2 mostra "Conectando" por uns segundos, como antes.
- **O desenho tem memória própria.** Mesmo que o resto da placa fique sem nenhuma, os textos, o anel e o menu continuam. As telas são as mesmas, sem nenhuma mudança visual.
- **O registro de saúde explica melhor uma queda:** `cause` diz de onde ela veio, `heap_min_at` diz a hora em que a memória ficou mais baixa, e `drawing_reserve` diz se o desenho precisou da memória própria.
- **A contagem de reinícios continua de onde estava.** Instalar esta versão não zera nada.
- Avatar, expressões, fonte, brilho, pareamento, Wi-Fi e relógio continuam. Não precisa enviar o avatar de novo nem mudar o sketch.

Da 1.8.1, se você ainda não a instalou:

- **Fale com o Muse pelo botão, nas placas ESP32-C3.** Com um microfone INMP441 soldado, segure o botão, fale e solte: a nota vai para o Muse e a resposta aparece em texto no display 2, com o avatar no display 1. O README da sua placa tem a lista de compra, a ligação e o roteiro de teste.
- **"Ouvindo" com segundos e nível do som.** Uma barra mostra se o microfone está captando, e os últimos 5 segundos dos 15 são contados na tela.
- **O motivo na tela, em português,** quando a nota não sai: sem Wi-Fi, rede que caiu no meio, pouca memória, microfone solto ou resposta grande demais.
- **`>mic` no Monitor Serial** testa o microfone sem enviar nada. Se ele não for achado, diz o que há de errado nos fios.
- **O microfone só liga com o botão apertado,** e só gasta memória enquanto grava. Com ele ou sem ele, sobra mais memória do que na 1.8.0.
- **Segurar o botão não apaga mais o pareamento** em uma placa que já teve um microfone e, em uma partida, não o achou.
- Nada sai: avatar, expressões, fonte, brilho, pareamento, Wi-Fi, relógio e registro de saúde continuam. Não precisa enviar o avatar de novo nem mudar o sketch.

Da 1.8.0, se você ainda não a instalou:

- **Fonte completa em português no display 2.** Todos os acentos, maiúsculos e minúsculos, ç, °, º, ª, aspas, travessão, setas e símbolos de clima como ☀ ⛅ 🌧. O texto chega como foi escrito: 28°C aparece como 28°C.
- **Saúde da placa.** O Muse agora sabe por que ela reiniciou, quantas vezes ligou, quantas foram por defeito, quanto durou a vez anterior e a menor memória livre. Uma falha aparece como aviso no Muse e no display 2.
- **Placas ESP32-C3 que se destravam sozinhas.** Se o programa congelar, a placa reinicia em até um minuto e anota o motivo.
- **Super Mini esquentando menos.** O rádio do Wi-Fi descansa entre as conversas e volta à força total quando você aperta o botão ou fala. Se a sua rede cair com a placa parada, use `DESCANSO_WIFI = false` no sketch.
- **Mais memória livre para o microfone** nas placas ESP32-C3: o seu avatar ocupa 6 KB a menos, com o mesmo desenho.
- O avatar, o pareamento, o Wi-Fi e os ajustes continuam. Não precisa enviar o avatar de novo.

Da 1.7.0, se você ainda não a instalou:

- **Avatar com quase o dobro da resolução, na tela inteira.** São 120 x 120 quadradinhos no lugar de 64 x 64, sem a grade escura por cima, com mais cores e os movimentos dos seus vídeos.
- **Olhos e boca automáticos.** A página acha o rosto e tira dos próprios vídeos os olhos fechados e a boca aberta. As marcas de largura e altura saíram. Se ela errar, basta clicar no ponto certo.
- **Captura que se recupera sozinha.** Um pedaço estragado no caminho é pedido de novo, e um arquivo que falha volta para o fim da fila. O erro do `atob` não aparece mais.
- **Menu que cabe na tela redonda**, nas três placas: três itens por vez, com o valor embaixo do nome.
- **Envie o seu avatar de novo depois de atualizar.** O formato mudou, e até lá a placa mostra o personagem original. O pareamento, o Wi-Fi e os pinos continuam.

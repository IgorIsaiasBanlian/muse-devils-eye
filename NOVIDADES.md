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

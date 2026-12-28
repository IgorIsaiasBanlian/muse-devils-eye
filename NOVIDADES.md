- **Avatar com quase o dobro da resolução, na tela inteira.** São 120 x 120 quadradinhos no lugar de 64 x 64, sem a grade escura por cima, com mais cores e os movimentos dos seus vídeos.
- **Olhos e boca automáticos.** A página acha o rosto e tira dos próprios vídeos os olhos fechados e a boca aberta. As marcas de largura e altura saíram. Se ela errar, basta clicar no ponto certo.
- **Captura que se recupera sozinha.** Um pedaço estragado no caminho é pedido de novo, e um arquivo que falha volta para o fim da fila. O erro do `atob` não aparece mais.
- **Menu que cabe na tela redonda**, nas três placas: três itens por vez, com o valor embaixo do nome.
- **Envie o seu avatar de novo depois de atualizar.** O formato mudou, e até lá a placa mostra o personagem original. O pareamento, o Wi-Fi e os pinos continuam.

Da 1.6.1, se você ainda não a instalou:

- **LEDs das placas ESP32-C3 apagados, sem usar RX nem TX.** No T8-C3 o RES dos displays passa do IO3 para o IO0. Na Super Mini o CS do display 2 passa do 20 para o 0.
- **Atualizou pela internet?** Não mude nada: a placa guarda os pinos em que os fios já estão. Só quem gravar o sketch novo precisa passar o fio, ou pôr o pino antigo no alto do `.ino`.

Da 1.6.0:

- **O seu avatar na placa.** Uma página nova, na pasta `docs`, captura o avatar que você usa no Muse, com os movimentos, converte para o formato das placas ESP32-C3 e envia pelo cabo. As poses que o Muse não entrega (ouvindo, falando, feliz, erro, despedida) são criadas na própria página, sem IA e sem custo, e qualquer uma pode ser trocada por um desenho seu.
- Placa nova: **ESP32-C3 Super Mini**, com o mesmo Muse do LILYGO T8-C3. O sketch é o `MuseSuperMini.zip`.
- Força do Wi-Fi ajustável no `.ino` das placas ESP32-C3, para as que perdem a rede na força máxima.
- **Quem já tem um T8-C3 com a 1.5.0:** a atualização pela internet funciona, mas para guardar um avatar é preciso gravar o sketch novo pelo cabo uma vez. O pareamento continua.
- O Devil's Eye original (LL-CARDIS-M) continua igual à 1.5.0.

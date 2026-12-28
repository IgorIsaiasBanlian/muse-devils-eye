- **LEDs das placas ESP32-C3 apagados, sem usar RX nem TX.** No T8-C3 o RES dos displays passa do IO3 para o IO0. Na Super Mini o CS do display 2 passa do 20 para o 0.
- **Atualizou pela internet?** Não mude nada: a placa guarda os pinos em que os fios já estão. Só quem gravar o sketch novo precisa passar o fio, ou pôr o pino antigo no alto do `.ino`.

Da 1.6.0, se você ainda não a instalou:

- **O seu avatar na placa.** Uma página nova, na pasta `docs`, captura o avatar que você usa no Muse, com os movimentos, converte para o formato das placas ESP32-C3 e envia pelo cabo. As poses que o Muse não entrega (ouvindo, falando, feliz, erro, despedida) são criadas na própria página, sem IA e sem custo, e qualquer uma pode ser trocada por um desenho seu.
- Placa nova: **ESP32-C3 Super Mini**, com o mesmo Muse do LILYGO T8-C3. O sketch é o `MuseSuperMini.zip`.
- Força do Wi-Fi ajustável no `.ino` das placas ESP32-C3, para as que perdem a rede na força máxima.
- **Quem já tem um T8-C3 com a 1.5.0:** a atualização pela internet funciona, mas para guardar um avatar é preciso gravar o sketch novo pelo cabo uma vez. O pareamento continua.
- O Devil's Eye original (LL-CARDIS-M) continua igual à 1.5.0.

# O que o patch muda no SDK

`ll-cardis-m.patch` se aplica sobre o commit de `SDK.txt`. Quase tudo são arquivos
novos, das placas. O que toca em código compartilhado está abaixo, sempre atrás
de uma opção de configuração. Nas outras placas do SDK essas opções ficam desligadas.

## Desde a 1.8.4, para as cores do painel e a escolha da atualização

| Arquivo | Mudança | Opção |
| --- | --- | --- |
| `components/muse/boards/ll_cardis_m/cardis_theme_core.c`, `cardis_theme.c`, `.h` | novos: os temas prontos, a leitura de `RRGGBB`, o contraste do WCAG e a gravação, junto com os outros ajustes da placa | `MUSE_CARDIS` |
| `components/muse/boards/ll_cardis_m/cardis_ui.c` | as cores do display 2 vêm do tema. As telas sobre o avatar ficam com as de sempre, e um QR code continua preto no branco | |
| `components/muse/boards/ll_cardis_m/cardis_commands.c` | `panel.set_theme`, `panel_theme` no `panel.status`, `>panel.theme=` no console. `update_installs` aparece sempre no `panel.status` | |
| `components/muse/boards/ll_cardis_m/cardis_config.c` | `cardis_set_update_mode()`: a escolha do menu vale por cima da do sketch, até o sketch trazer outro valor | |
| `components/muse/muse_menu.c`, `muse_lang.c` | os itens Cores do painel e Versão nova | `MUSE_CARDIS` |
| `main/noise_control.cpp` | o anúncio do comando novo | `MUSE_LL_CARDIS_M_COMMANDS` |
| `main/app.c` | a renovação da credencial espera a vez por até 5 segundos, em vez de desistir na hora, e `session_makes_room()` espera a tarefa da sessão sair da memória, em vez de olhar quanto há livre | `MUSE_SESSION_YIELDS` |
| `devices/sdkconfig.muse-ll-cardis-m`, `sdkconfig.muse-lilygo-t8-c3` | `LV_TXT_COLOR_CMD`: o sinal que o LVGL usa para colorir um trecho de texto é a crase, porque `#` aparece em muitos textos | só nestas placas |

## Desde a 1.8.3, para o menu e a busca de versão

| Arquivo | Mudança | Opção |
| --- | --- | --- |
| `components/muse/muse_menu.c`, `muse_lang.c` | só entram no menu os itens que têm efeito na placa, conforme o que está ligado nela, e os outros nem são criados. Quatro novos: Procurar atualização, Testar o microfone, Saúde da placa e Reiniciar. O Status usa o texto do `panel.status` | `MUSE_CARDIS`; nas outras placas o menu é o de antes |
| `main/app.c`, `app.h` | `app_between_sessions()`: encerra a sessão, faz um trabalho que abre outra conexão TLS e retoma a sessão, como a renovação da credencial já faz | `MUSE_SESSION_YIELDS` |
| `main/cardis_update.c` | nas ESP32-C3, a busca pedida passa por aí, em poucos segundos. Com menos de 40 KB livres ela reinicia para procurar, como antes. A da madrugada continua reiniciando | |
| `components/muse/boards/ll_cardis_m/cardis_voice.c`, `cardis_ui.c` | o teste do microfone diz o resultado no painel, e a oferta de uma versão nova espera a sessão voltar | |
| `main/cardis_health.c` | o resumo da saúde para o menu | |
| `components/muse/muse_input.c`, `muse_input.h` | `muse_input_screen_off()`: a tela que alguém apagou pelo menu não acende sozinha por haver energia externa | `MUSE_CARDIS` |
| `components/muse/boards/board_ll_cardis_m.c` | as telas apagadas continuam assim depois de um reinício pedido pelo próprio firmware, como o da atualização de madrugada. `panel.status` ganhou `screens_on` | |

## Desde a 1.8.2, para girar as telas

| Arquivo | Mudança | Opção |
| --- | --- | --- |
| `components/muse/boards/board_ll_cardis_m.c` | o giro de cada display pode mudar com a placa ligada. Quem vira a imagem é o controlador do display (MADCTL), sem copiar nada na memória | `MUSE_CARDIS` |
| `components/muse/boards/ll_cardis_m/` | os ajustes `flip1` e `flip2`, gravados com os outros da placa; `panel.set_rotation`; `rotation` no `panel.status`; `>panel.rotation=` no console | `MUSE_CARDIS` |
| `components/muse/muse_menu.c`, `muse_lang.c` | três itens no menu do botão, com a tradução | `MUSE_CARDIS`; nas outras placas o menu é o de antes |
| `main/noise_control.cpp` | o comando novo na lista que o Muse recebe | `MUSE_LL_CARDIS_M_COMMANDS` |
| `tools/muse/devils_eye_arduino/` | o instalador desenha as telas na posição escolhida | |

## Desde a 1.8.1, para os reinícios sozinhos

| Arquivo | Mudança | Opção |
| --- | --- | --- |
| `main/app.c` | antes de buscar uma credencial nova ou de acordar o Muse, a sessão recusada termina e a memória dela volta. Se a busca falhar, a sessão antiga volta a tentar, como nas outras placas | `MUSE_SESSION_YIELDS` |
| `components/muse/muse_lv_mem.c`, `.h` | o LVGL ganha 6 KB só dele, usados quando o resto da memória acaba. Se nem isso bastar, ele espera até 10 segundos antes de desistir | `MUSE_LV_RESERVE_BYTES` |
| `components/muse/Kconfig` | as duas opções | ligadas só nas placas ESP32-C3 daqui; nas outras o código é o de antes |
| `main/cardis_health.c` | `device.health` ganha `cause`, `heap_min_at` e `drawing_reserve`. O registro gravado não mudou de formato, e a contagem continua | `MUSE_CARDIS` |
| `tests/test_lv_mem_reserve.py` | novo: a memória própria do desenho | |

## Desde a 1.8.0, para falar com o Muse sem PSRAM

| Arquivo | Mudança | Opção |
| --- | --- | --- |
| `components/muse/muse_voice.c` | o microfone, a pré-gravação e a pilha: abertos no aperto do botão e fechados no fim da nota. Uma nota que falha no meio para ali | `MUSE_VOICE_LEAN` |
| `components/muse/muse_chat_link.c` | os 14 KB em que a resposta é lida existem do fim da nota ao fim da resposta. Nestas placas o registro não mostra mais o começo da resposta, só o tamanho | `MUSE_VOICE_LEAN`, `MUSE_CARDIS` |
| `components/muse/Kconfig` | `MUSE_VOICE_LEAN` e `MUSE_VOICE_LEAN_FREE_MIN` | ligados só nas placas ESP32-C3 daqui |
| `boards/ll_cardis_m/cardis_voice.c`, `.h` | novos: as frases da tela, o teste do microfone e a memória de cada nota | `MUSE_CARDIS` |
| `boards/ll_cardis_m/cardis_audio.c`, `cardis_ui.c`, `cardis_commands.c`, `cardis_config.c`, `board_ll_cardis_m.c` | o canal I2S que abre e fecha, a tela de "Ouvindo", `>mic`, e a lembrança de que a placa já teve um microfone | as placas daqui |
| `main/cardis_health.c` | `device.health` ganha `microphone`, `last_note` e o aviso `microphone_stopped_answering` | `MUSE_CARDIS` |
| `tests/test_muse_chat_link_errors.py` | cada caso roda também com `MUSE_VOICE_LEAN` | |

Em `device.health` e `panel.status` só entraram campos: nenhum mudou de nome nem saiu.

## Desde a 1.7.0, para a fonte, a saúde, o calor e o microfone

| Arquivo | Mudança | Opção |
| --- | --- | --- |
| `components/muse/muse_text.c`, `.h` | `muse_text_draws()`: a placa diz o que as fontes dela desenham, e só isso passa. Sem essa chamada, tudo é como antes | nenhuma outra placa a chama |
| `components/muse/fonts/muse_font_pt_full_*.c`, `muse_font_clock_48.c`, `LICENSE-fontawesome.txt`, `tools/muse/gen_pt_full_font.sh` | novos: as fontes, a licença dos símbolos e quem as gera | `MUSE_PT_FULL_FONT` |
| `components/muse/muse_lang.c`, `Kconfig`, `CMakeLists.txt` | escolhem a fonte nova no lugar da portuguesa de 26 letras | `MUSE_PT_FULL_FONT` |
| `components/muse/muse_flash_avatar.c` | o quadro na RAM passa de 16 para 10 KB. O desenho é idêntico, conferido em 419 telas de três avatares | `MUSE_AVATAR_FLASH` |
| `main/cardis_health.c`, `boards/ll_cardis_m/cardis_health*` | novos: a contagem de reinícios | `MUSE_CARDIS` |
| `main/noise_control.cpp`, `main/app.c` | `device.health` ganha campos, o comando `health.reset_counters` e uma chamada ao ligar | `MUSE_CARDIS` |
| `main/cardis_wifi.c`, `boards/ll_cardis_m/` | o Wi-Fi descansa entre as conversas | `wifi_rest`, só na Super Mini |
| `devices/sdkconfig.muse-lilygo-t8-c3` | watchdogs ligados, pilha de desenho de 4 KB, sem a Montserrat 48 | a placa |

Em `device.health` e `panel.status` só entraram campos: nenhum mudou de nome nem saiu.

## Desde a 1.6.1, para o avatar em alta resolução e o menu na tela redonda

| Arquivo | Mudança | Opção |
| --- | --- | --- |
| `components/muse/muse_flash_avatar.c`, `.h` | formato novo: 120 x 120, várias paletas, remendos, compressão aritmética | `MUSE_AVATAR_FLASH` |
| `components/muse/muse_ui.c` | o avatar do dono é desenhado direto no quadro, na tela inteira, e só onde mudou; o original fica com 192 pontos | `MUSE_AVATAR_FLASH` |
| `avatar/muse_pixel.c`, `components/muse/muse_pixel.h` | saem os ganchos da 1.6.0: o desenho do avatar original não sabe mais do outro | |
| `components/muse/muse_menu.c` | em tela redonda, três itens por vez, com o valor embaixo do nome, tudo centrado; as dicas dizem "Segure" e "Toque" onde há um botão só | `MUSE_CARDIS` |
| `components/muse/muse_lang.c` | as palavras dessas dicas em português | o idioma |
| `main/cardis_avatar.c` | cada linha de dados sai em uma escrita só | `MUSE_AVATAR_FLASH` |

O menu novo vale para as três placas deste repositório, que têm a mesma tela. Nas outras placas do SDK nada muda.

## Desde a 1.6.0, para os LEDs

Só arquivos das próprias placas: `cardis_hw.h`, `cardis_config.c` e `ll_cardis_m.h` aceitam o GPIO0 onde a bateria não é lida. Nenhum arquivo compartilhado do SDK mudou.

## Desde a 1.5.0, para o avatar próprio e a Super Mini

| Arquivo | Mudança | Opção |
| --- | --- | --- |
| `components/muse/muse_flash_avatar.c`, `.h` | novos: o formato, o decodificador e a escolha do quadro | `MUSE_AVATAR_FLASH` |
| `main/cardis_avatar.c` | novo: os comandos USB da página, sobre `avatar_request.c`, que já é do SDK e não mudou | `MUSE_AVATAR_FLASH` |
| `main/cardis_wifi.c`, `main/app.c` | novo arquivo e uma chamada: o limite da força do Wi-Fi | só nas placas ESP32-C3 |
| `components/muse/CMakeLists.txt` | um avatar desenhado em código volta a compilar no T8-C3 | `MUSE_AVATAR_LEAN` |
| `partitions_lilygo_t8_c3.csv` | a partição `avatar`, de 96 KB, tirada da folga das outras duas | a placa |
| `tests/test_owner_data.py` | `avatar` entra na lista do que é do dono: um novo pareamento o apaga | |

## Desde a 1.4.0, para o T8-C3

| Arquivo | Mudança | Opção |
| --- | --- | --- |
| `main/ota.c` | as chamadas de gravação da atualização vão para a área de espera; a conexão fecha antes da conferência, para liberar memória | `HOMEHUB_OTA_STAGED` |
| `main/ota_staged.c`, `.h`, `tools/ota_stage.py` | novos: guardam, conferem e empacotam a atualização comprimida | `HOMEHUB_OTA_STAGED` |
| `bootloader_components/ota_stage/` | novo: o bootloader abre a atualização por cima da antiga. Sem a opção, o componente entra vazio | `HOMEHUB_OTA_STAGED` |
| `avatar/muse_pixel.c`, `muse_pixel_luts.c` | tabelas na flash e máscara só enquanto desenha. As imagens são idênticas, conferidas em 12400 quadros | `MUSE_AVATAR_LEAN` |
| `components/muse/muse_ui.c` | guarda um resumo dos quadradinhos no lugar da cópia; o avatar espera quando falta memória | `MUSE_AVATAR_LEAN` |
| `components/muse/muse_voice.c`, `main/noise_control.cpp`, `cmake/validate_config.cmake` | o T8-C3 entra nas listas de placas sem PSRAM, ao lado da AI Passport | a placa |
| `main/app.c` | uma chamada, antes da sessão com o Muse, para procurar versão nova | as duas placas; na LL-CARDIS-M ela não faz nada |
| `muse_input.c`, `main.c`, `noise_control.cpp` | a condição "é a LL-CARDIS-M" virou "é uma das duas" | `MUSE_CARDIS` |
| `Kconfig`, `CMakeLists.txt`, `idf_component.yml`, `board.sh`, `ports.py`, `avatar.py`, CI | registro da placa | |

## Desde a 1.0.0, para a LL-CARDIS-M

| Arquivo | Mudança |
| --- | --- |
| `muse_board.h`, `muse_ui.c` | dois ganchos opcionais, vazios nas outras placas: textos no segundo display e expressão do avatar; a resposta em tela cheia respeita o círculo em telas redondas |
| `muse_menu.c`, `muse_lang.c` | item Avatar no menu de botões, só em compilações com avatar sincronizado |
| `muse_settings.c`, `muse_owner_keys.h` | brilho inicial da placa, e os ajustes de ligação sobrevivem a um novo pareamento |
| `main/ota.c`, `ota.h` | duas consultas novas, que nenhuma outra placa chama: porcentagem gravada e resultado guardado |
| `main/app.c`, `main.c`, `noise_control.cpp`, `muse_input.c` | chamadas protegidas pela configuração da placa |

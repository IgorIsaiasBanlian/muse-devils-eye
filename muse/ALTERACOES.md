# O que o patch muda no SDK

`ll-cardis-m.patch` se aplica sobre o commit de `SDK.txt`. Quase tudo são arquivos
novos, das placas. O que toca em código compartilhado está abaixo, sempre atrás
de uma opção de configuração. Nas outras placas do SDK essas opções ficam desligadas.

## Desde a 1.6.0, para os LEDs

Só arquivos das próprias placas: `cardis_hw.h`, `cardis_config.c` e `ll_cardis_m.h` aceitam o GPIO0 onde a bateria não é lida. Nenhum arquivo compartilhado do SDK mudou.

## Desde a 1.5.0, para o avatar próprio e a Super Mini

| Arquivo | Mudança | Opção |
| --- | --- | --- |
| `avatar/muse_pixel.c` | se há um avatar gravado, ele é desenhado no lugar do original; a paleta passa a ter 32 lugares | `MUSE_AVATAR_FLASH` |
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

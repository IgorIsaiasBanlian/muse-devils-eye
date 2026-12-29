<h1 align="center">Muse no Devil's Eye</h1>

<p align="center">
O seu <a href="https://github.com/facebookincubator/muse-gadget-sdk">Muse</a> em dois displays redondos: o avatar em um, e as horas, o clima, os recados e as respostas no outro.<br>
Um botão, um cabo e nenhuma linha de código para escrever.
</p>

<p align="center">
<a href="https://github.com/IgorIsaiasBanlian/muse-devils-eye/releases/latest"><img src="https://img.shields.io/github/v/release/IgorIsaiasBanlian/muse-devils-eye?label=vers%C3%A3o&color=5b34e3" alt="Versão mais recente"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/licen%C3%A7a-Apache%202.0-24104f" alt="Licença: Apache 2.0"></a>
<img src="https://img.shields.io/badge/placas-ESP32%20e%20ESP32--C3-d94f8c" alt="Placas: ESP32 e ESP32-C3">
<img src="https://img.shields.io/badge/grava%20com-Arduino%20IDE-00979D" alt="Grava com a Arduino IDE">
<a href="https://igorisaiasbanlian.github.io/muse-devils-eye/"><img src="https://img.shields.io/badge/p%C3%A1gina-seu%20avatar-c97b10" alt="Página para usar o seu avatar"></a>
</p>

<p align="center"><img src="imagens/abertura.gif" alt="Animação: com o botão apertado, o avatar escuta e o segundo display conta os segundos. Ao soltar, ele pensa, a resposta aparece escrita e o avatar comemora com corações"></p>

<p align="center">
<b><a href="#qual-é-a-sua-placa">Baixar</a></b> &nbsp;|&nbsp;
<b><a href="#passo-1-ligar-os-fios">Ligar os fios</a></b> &nbsp;|&nbsp;
<b><a href="#passo-3-gravar">Gravar</a></b> &nbsp;|&nbsp;
<b><a href="#passo-4-a-primeira-vez">Configurar</a></b> &nbsp;|&nbsp;
<b><a href="#se-algo-der-errado">Problemas</a></b>
</p>

## Sumário

- [O que ele faz](#o-que-ele-faz)
- [Qual é a sua placa?](#qual-é-a-sua-placa)
- [O que você vai precisar](#o-que-você-vai-precisar)
- [Passo 1: ligar os fios](#passo-1-ligar-os-fios)
  - [ESP32-C3 Super Mini](#esp32-c3-super-mini) | [LILYGO T8-C3](#lilygo-t8-c3) | [Devil's Eye V6.0](#devils-eye-v60) | [Microfone e botão](#microfone-e-botão-opcionais)
- [Passo 2: preparar a IDE do Arduino](#passo-2-preparar-a-ide-do-arduino)
- [Passo 3: gravar](#passo-3-gravar)
- [Passo 4: a primeira vez](#passo-4-a-primeira-vez)
- [No dia a dia](#no-dia-a-dia)
- [Use o seu avatar](#use-o-seu-avatar)
- [Versões novas, sem cabo](#versões-novas-sem-cabo)
- [Se algo der errado](#se-algo-der-errado)
- [Perguntas frequentes](#perguntas-frequentes)
- [O que já foi testado](#o-que-já-foi-testado)
- [Para quem desenvolve](#para-quem-desenvolve)
- [Créditos e licença](#créditos-e-licença)

## O que ele faz

- **Mostra o seu Muse.** O avatar fica no display 1, respira, pisca e reage ao que acontece.
- **Mostra o que importa.** O display 2 tem hora, data e Wi-Fi, o que o Muse está fazendo, os textos que ele manda e as perguntas que ele faz.
- **Escuta você.** Com um pequeno microfone soldado, segure o botão, fale e leia a resposta.
- **Obedece ao Muse.** Peça a ele para escrever um recado na tela, mudar o brilho, girar as telas ou fazer uma cara feliz.
- **Fala português,** com todos os acentos e símbolos de clima como ☀ ⛅ ☔ ❄.
- **Usa o seu avatar.** Uma página captura o que você usa no app e o leva para a placa, em pixel art.
- **Se atualiza sozinho,** pela internet, quando você deixar.

![As sete expressões do avatar: normal, feliz, atento, pensando, falando, chateado e tchau](imagens/expressoes.png)

As telas deste README saíram do próprio firmware, rodando em um emulador do chip. O personagem é o avatar original do Muse.

## Qual é a sua placa?

Este projeto funciona em três. Todas usam o mesmo par de displays redondos **GC9A01**, de 240 x 240.

![As três placas. ESP32-C3 Super Mini: 8 pinos de cada lado, grava pelo USB-C. LILYGO T8-C3: 15 pinos de cada lado, grava pelo USB-C e aceita bateria. Devil's Eye V6.0: está escrito LL-CARDIS-M V1.1 nela, já vem com os displays, grava com adaptador serial e usa fonte de 12 V](imagens/placas.png)

**Baixe o arquivo da sua:**

| Placa | Arquivo | Dificuldade |
| --- | --- | --- |
| **ESP32-C3 Super Mini** | [**MuseSuperMini.zip**](https://github.com/IgorIsaiasBanlian/muse-devils-eye/releases/latest/download/MuseSuperMini.zip) | soldar 8 pinos, gravar pelo USB-C |
| **LILYGO T8-C3** | [**MuseT8C3.zip**](https://github.com/IgorIsaiasBanlian/muse-devils-eye/releases/latest/download/MuseT8C3.zip) | soldar 8 pinos, gravar pelo USB-C |
| **Devil's Eye V6.0** | [**MuseDevilsEye.zip**](https://github.com/IgorIsaiasBanlian/muse-devils-eye/releases/latest/download/MuseDevilsEye.zip) | mudar um fio de lugar, gravar com adaptador |

O Muse já vem pronto dentro do arquivo. A IDE do Arduino só o leva para a placa.

<details>
<summary><b>Ainda não tenho a placa: qual escolher?</b></summary>
<br>

| | Super Mini | T8-C3 | Devil's Eye |
| --- | --- | --- | --- |
| Os displays | comprados à parte | comprados à parte | já vêm com ela |
| Gravar | cabo USB-C | cabo USB-C | adaptador USB-serial de 3,3 V |
| Energia | USB | USB ou bateria | fonte de 12 V |
| Falar com o Muse | sim, com INMP441 | sim, com INMP441 | sim, com INMP441, em pontos de solda bem pequenos |
| O seu avatar pela página | sim | sim | não |
| Texto na tela | até 512 bytes por vez | até 512 bytes por vez | até 1024 bytes por vez |
| Atualização que dá errado | grave a anterior pelo cabo | grave a anterior pelo cabo | a anterior volta sozinha |
| Já rodou em uma placa real | [sim](#o-que-já-foi-testado) | [sim](#o-que-já-foi-testado) | [ainda não](#o-que-já-foi-testado) |

Nenhuma tem alto-falante: as respostas chegam escritas.
</details>

## O que você vai precisar

| Item | Para quê | Obrigatório? |
| --- | --- | --- |
| Uma das três placas | | sim |
| Dois displays redondos GC9A01 de 240 x 240, em **3,3 V** | avatar e painel. A Devil's Eye já traz os dois, `LL-CARDIS-D V1.1` | sim |
| Fio fino, ferro de solda e estanho | ligar os displays | sim |
| Cabo USB-C **de dados** | gravar a Super Mini e o T8-C3 | sim, para essas duas |
| Adaptador USB-serial de **3,3 V** | gravar a Devil's Eye | sim, para ela |
| Carregador USB de 1 A ou mais, ou fonte de 12 V na Devil's Eye | usar no dia a dia | sim |
| App **Muse** no celular e Wi-Fi de **2,4 GHz** | parear | sim |
| Módulo de microfone **INMP441** | falar com o Muse | não |
| Botão comum, de pressão | falar com mais conforto que no BOOT | não |
| Multímetro | conferir a solda antes de ligar | recomendado |

## Passo 1: ligar os fios

> [!WARNING]
> Faça tudo com a placa **fora da energia**. Os displays e o microfone são de **3,3 V**: no pino 5V, ou nos 12 V da Devil's Eye, eles queimam.

Vá direto para a sua placa: [Super Mini](#esp32-c3-super-mini), [T8-C3](#lilygo-t8-c3) ou [Devil's Eye](#devils-eye-v60).

### ESP32-C3 Super Mini

![Ligação da Super Mini. Displays: cinza no 3.3, vermelho no G, branco no 3, azul no 7, laranja no 6, preto no 1, amarelo do display 1 no 10 e amarelo do display 2 no 0. Microfone: VDD no 3.3, GND e L/R no G, SCK no 4, WS no 2, SD no 5. Botão externo entre o 9 e o G](imagens/ligacao-super-mini.png)

- Siga o **número impresso** na placa. Virada, as duas colunas trocam de lado.
- Seis fios de cada display vão **juntos** no mesmo pino. Só o CS, o amarelo, é um para cada.
- Use fios de até 15 cm e deixe a **antena** livre: longe de fios, de metal e das costas dos displays.
- O regulador desta placa é pequeno e **esquenta bastante**. Não a feche em uma caixa sem ventilação, e não ligue mais nada no 3.3.

### LILYGO T8-C3

![Ligação do T8-C3. Displays: cinza no 3V3, vermelho no GND, branco no IO0, azul no IO7, laranja no IO6, preto no IO1, amarelo do display 1 no IO10 e amarelo do display 2 no IO8. Microfone: VDD no 3V3, GND e L/R no GND, SCK no IO4, WS no IO2, SD no IO5. Botão externo entre o IO9 e o GND](imagens/ligacao-t8-c3.png)

- A **chave lateral** precisa ficar em **ON**. Em OFF a placa não liga nem pelo USB.
- A **gaveta do cartão** fica vazia: o cartão usa os mesmos pinos.
- Deixe o **IO3** sem nada, porque ele acende o LED verde. No **IO0** só vai o fio branco.
- Uma bateria de lítio de 1 célula, no conector da placa, funciona sem mudar nada. Para ver a carga na tela, veja `BATERIA` no README que vem no `.zip`.

### Os fios do display

Nos displays `LL-CARDIS-D V1.1`, com o cabo original:

| Letra no display | Fio | Função | Super Mini | T8-C3 |
| --- | --- | --- | --- | --- |
| **3** | cinza | 3,3 V | 3.3 | 3V3 |
| **G** | **vermelho** | GND | G | GND |
| **R** | branco | RES | 3 | IO0 |
| **D** | azul | SDA | 7 | IO7 |
| **C** | laranja | SCL | 6 | IO6 |
| **DC** | preto | DC | 1 | IO1 |
| **CS** do display 1 | amarelo | CS | 10 | IO10 |
| **CS** do display 2 | amarelo | CS | 0 | IO8 |

> [!CAUTION]
> As cores enganam: neste cabo o **vermelho é o GND** e o **preto é o DC**. Ligar o vermelho no 3,3 V inverte a alimentação e pode queimar o display. Confira sempre pela letra.

<details>
<summary><b>Meu display é outro, ou não sei qual fio é qual</b></summary>
<br>

Qualquer GC9A01 redondo de 240 x 240, em 3,3 V, serve. Siga os nomes impressos nele: VCC é o 3,3 V, RES pode vir como RST, SDA como DIN ou MOSI, e SCL como CLK ou SCK. Se houver um pino BL ou BLK, ligue-o no 3,3 V.

Sem nenhum nome para seguir, o sketch descobre. Com VCC, GND e CS certos, ligue os outros quatro em qualquer ordem, a mesma nos dois displays:

| Placa | Ligue em | No alto do `.ino` |
| --- | --- | --- |
| Super Mini | 6, 7, 1 e 3 | `DESCOBRIR_FIOS = true` |
| T8-C3 | IO6, IO7, IO1 e IO3 | `DESCOBRIR_FIOS = true` e `TELA_RESET = 3` |

Ele tenta as 24 combinações, uma a cada 3 segundos, e mostra na tela qual é a certa. Aperte o botão, anote e siga o README que vem no `.zip` para terminar.
</details>

### Devil's Eye V6.0

> [!IMPORTANT]
> O Muse ainda não foi testado em uma Devil's Eye real, só no emulador. Os pinos foram medidos em uma placa de verdade. Se você tem uma, o seu teste ajuda: [conte como foi](https://github.com/IgorIsaiasBanlian/muse-devils-eye/issues).

Os dois displays já vêm ligados, mas em paralelo: de fábrica, mostram a mesma imagem. **Um fio** resolve.

![Na Devil's Eye, o fio amarelo de um dos cabos sai do conector P4 e é soldado no pad P20. Os outros seis fios continuam no lugar](imagens/ligacao-devils-eye-displays.png)

O pad P20 fica entre os dois conectores dos displays, e aparece também no verso da placa.

**Não quer soldar?** Ponha `TELAS_ESPELHADAS = true` no alto do `.ino`. Os dois displays passam a mostrar a mesma tela, com o avatar e os textos juntos.

### Microfone e botão, opcionais

O botão **BOOT** da Super Mini e do T8-C3 já serve para tudo. Um botão externo faz a mesma coisa, em um lugar melhor: ligue-o entre o **9** (IO9) e o **GND**, sem resistor.

Para falar com o Muse, solde um **INMP441**:

![O INMP441 na Super Mini e no T8-C3: L/R no GND, WS no 2, SCK no 4, SD no 5, VDD no 3,3 V e GND no GND](imagens/microfone.png)

| INMP441 | Super Mini | T8-C3 | Devil's Eye |
| --- | --- | --- | --- |
| VDD | 3.3 | 3V3 | pad 3.3V |
| GND e L/R | G | GND | pad GND |
| SCK | 4 | IO4 | pad P24 |
| WS | 2 | IO2 | perna sozinha do Q3 |
| SD | 5 | IO5 | pad do LED1 mais longe do LED2 |

<details>
<summary><b>Botão e microfone na Devil's Eye</b></summary>
<br>

Ela não tem botão, e um faz falta: ele abre o menu e confirma o pareamento. Sem ele, unir os dois furos do S1 com uma pinça, por um instante, vale um toque. Os pontos do microfone são pequenos, então use fio bem fino e prenda-o com cola depois.

![Na Devil's Eye: botão nos dois furos do S1; microfone com SCK no P24, GND e L/R no GND, VDD no 3.3V, SD no pad do LED1 mais longe do LED2 e WS na perna sozinha do Q3](imagens/ligacao-devils-eye-microfone.png)

> [!CAUTION]
> Os furos **quadrados** do S1 e do S2 têm **12 V**. O do S1 só pode encostar no redondo ao lado, pelo botão. No S2 não ligue nada.

No lugar do microfone, o pad P24 aceita uma **fita de LEDs** WS2812B. Ela precisa de uma fonte de 5 V própria, com o GND unido ao da placa: **nunca a alimente pelo regulador da placa**. No `.ino`, use `VOZ = false` e `FITA_PINO = 4`.
</details>

**Antes de ligar na energia,** confira com o multímetro, em continuidade, que o 3,3 V e o GND **não** apitam entre si.

## Passo 2: preparar a IDE do Arduino

Só na primeira vez.

1. Instale a [**IDE do Arduino**](https://www.arduino.cc/en/software), versão 2.
2. Abra **Arquivo, Preferências** e cole este endereço em **URLs adicionais para gerenciadores de placas**:

   ```
   https://espressif.github.io/arduino-esp32/package_esp32_index.json
   ```

3. Abra **Ferramentas, Placa, Gerenciador de placas**, procure `esp32` e instale o **esp32, da Espressif Systems**, na versão **4.0.0**.
4. Extraia o `.zip` da sua placa **inteiro**. No Windows: botão direito, **Extrair tudo**.
5. Dê dois cliques no `.ino` de dentro da pasta. Não o separe dos outros arquivos: o Muse está neles.

Não precisa instalar nenhuma biblioteca.

## Passo 3: gravar

### Escolha no menu Ferramentas

| Menu | Super Mini e T8-C3 | Devil's Eye |
| --- | --- | --- |
| Placa | **ESP32C3 Dev Module** | **ESP32 Dev Module** |
| Partition Scheme | **Custom** | **Custom** |
| Flash Size | **4MB (32Mb)** | **16MB (128Mb)** |
| Flash Mode | **QIO** | como está |
| PSRAM | não aparece | **Enabled** |
| Upload Speed | como está | **230400** |
| Erase All Flash Before Sketch Upload | **Disabled** | **Disabled** |
| Porta | a que aparece ao ligar a placa | a do adaptador |

O resto fica como está. Vale conferir o **Partition Scheme** e o **Erase All Flash** a cada gravação: o segundo, ligado, apaga o pareamento e o Wi-Fi.

### Super Mini e T8-C3

1. No T8-C3, confira a chave em **ON**.
2. Ligue o cabo USB-C no computador e escolha a **Porta**. Não apareceu nenhuma? Troque o cabo por um de dados. No T8-C3, tente também **virar o conector USB-C**: só um dos lados serve.
3. Clique em **Carregar**, a seta no alto da janela.
4. Espere. Os displays mostram "COPIANDO", com um anel enchendo, e depois "NAO DESLIGUE". Em uns 20 segundos o Muse aparece sozinho.

> [!TIP]
> Ficou parado em "Connecting..."? Segure **BOOT**, aperte e solte **RST**, solte **BOOT** e carregue de novo. No fim, aperte **RST** uma vez.

### Devil's Eye

![Gravação da Devil's Eye: GND do adaptador no GND, TX no RX e RX no TX. Só durante a gravação, um fio une o RTS ao 3.3V e outro une o DTR ao GND](imagens/gravar-devils-eye.png)

1. Com tudo desligado, faça as três ligações do adaptador e ponha os dois fios amarelos do desenho.
2. Ligue o adaptador no computador, depois a fonte de 12 V, e escolha a **Porta**.
3. Clique em **Carregar** e espere o fim.
4. Desligue, **tire os dois fios amarelos** e ligue de novo.
5. O anel enche, fica verde, e o Muse aparece. Se a gravação falhar no meio, use `115200` em Upload Speed.

> [!TIP]
> Quer poder voltar ao firmware original? Copie-o antes de gravar, com o `esptool`: são 16 MB, a partir do endereço 0.

## Passo 4: a primeira vez

O display 2 mostra o que fazer. Deixe o celular à mão, com o Bluetooth ligado.

![Os seis passos: pegar o código pelo primeiro QR code, entrar na rede da placa pelo segundo, colar o código na página, abrir o app Muse, tocar no botão para confirmar e escolher o Wi-Fi](imagens/primeira-vez.png)

1. **Pegue o código.** Aponte a câmera para o primeiro QR code. No site, entre com a **mesma conta do app Muse**, leia e aceite os termos, toque em **Generate token** e em **Copy**.
2. **Entre na rede da placa.** Aponte para o segundo QR code. Ele leva o celular ao Wi-Fi da própria placa, que não tem internet.
3. **Cole o código** na página que se abre e toque em **Enviar para a placa**. A página não abriu? Vá a `http://192.168.4.1`.
4. **Abra o app Muse.** Em **Ajustes, Dispositivos, Modo desenvolvedor**, permita dispositivos da comunidade. Volte, toque em **+** e escolha o nome que aparece no display.
5. **Toque no botão** da placa quando ela perguntar "Parear agora?".
6. **Escolha o Wi-Fi** no app. Precisa ser uma rede de **2,4 GHz**.

Aponte para os QR codes do **seu** display, porque os da figura são só um exemplo. Eles se alternam sozinhos, e um toque no botão passa para o próximo.

> [!CAUTION]
> O código, que começa com `mgst_`, é **pessoal como uma senha**. Não o escreva no `.ino`, não o publique e não o mostre em fotos. Ele fica guardado só na placa.

## No dia a dia

### Fale com ele

![Três momentos: segurar o botão e falar, soltar e esperar, e ler a resposta no segundo display](imagens/falar.png)

São até 15 segundos por vez, e a tela conta os últimos cinco. Sem o microfone, converse pelo app: o avatar reage do mesmo jeito.

### Um botão para tudo

| Situação | Um toque | Segurar |
| --- | --- | --- |
| Tela normal | abre o menu | grava a sua voz, e soltar envia |
| Menu | desce um item | escolhe o item |
| "Parear agora?" | confirma | confirma, se for o primeiro pareamento |
| Pergunta do Muse | passa para a próxima opção | responde com a opção marcada |
| "Nova versão" | deixa para depois | instala |

![O menu em quatro momentos: Cores do painel, Procurar atualização, Versão nova e a página Saúde da placa](imagens/menu.png)

O menu mostra só o que faz efeito na sua placa:

| Item | O que faz |
| --- | --- |
| **Brilho** | das duas telas |
| **Girar** as duas telas, o avatar ou o painel | vira 180 graus |
| **Cores do painel** | passa pelos temas prontos |
| **Procurar atualização** | pergunta na hora, sem reiniciar a placa |
| **Versão nova** | o que fazer ao achar uma: avisar, instalar de madrugada ou só quando você pedir |
| **Testar o microfone** | ouve por 10 segundos e diz se está captando, ou qual fio conferir |
| **Ganho do mic** | quanto a sua voz é ampliada. Só com o microfone ligado |
| **Tamanho do texto** | das respostas do Muse |
| **Wi-Fi** | desliga e liga |
| **Status** e **Saúde da placa** | rede, memória, tempo ligada, e quantas vezes ela reiniciou por defeito |
| **Refazer pareamento** | para trocar de rede, de celular ou de conta |
| **Apagar a tela** | as duas, até você tocar no botão |
| **Reiniciar** | sem perder nenhum ajuste |

No T8-C3 com bateria aparecem ainda **Repouso automático** e **Bateria**.

> [!NOTE]
> Na Super Mini e no T8-C3, não segure o BOOT **enquanto liga a placa**: ela entra em modo de gravação e a tela fica apagada. Se acontecer, aperte RST.

### Peça ao Muse

Fale do seu jeito, por voz ou pelo app. Alguns exemplos:

| Peça | O que acontece |
| --- | --- |
| "Escreva no display: reunião às 15h" | o texto aparece no painel |
| "Mostre a previsão do tempo no painel" | o clima, com os símbolos |
| "Baixe o brilho para 30%" | muda as duas telas e fica gravado |
| "Gire as telas" ou "gire só o painel" | vira 180 graus |
| "Deixe o painel verde" ou "aro azul e texto branco" | muda as cores do painel |
| "Faça uma cara feliz" | o avatar comemora |
| "Como está a saúde da placa?" | ele conta há quanto tempo ela está ligada e se algo falhou |
| "Procure uma atualização" | a placa procura agora, e volta em segundos com a resposta |

### Escolha as cores do painel

![O painel em seis temas: Padrão, Roxo, Verde, Vermelho, Âmbar e Preto e branco](imagens/temas.png)

Passe pelos temas em **Cores do painel**, no menu do botão, ou peça ao Muse. Ele também aceita as cores que você quiser, uma por uma: fundo, aro, texto, título, horas e ícones. Se um texto fosse sumir no fundo, ele recusa e diz por quê. Enjoou? "Volte às cores padrão".

O avatar não muda, e a escolha fica gravada.

### Montou de cabeça para baixo?

Gire as duas telas, ou só uma, pelo menu do botão ou pedindo ao Muse. A escolha fica gravada, mesmo depois de desligar ou atualizar.

![Telas em três posições: normal, só o painel girado e as duas giradas](imagens/girar.png)

## Use o seu avatar

Na **Super Mini** e no **T8-C3**, dá para trocar o personagem original pelo avatar que você usa no app Muse, com todas as poses animadas em pixel art.

### [Abrir a página do avatar](https://igorisaiasbanlian.github.io/muse-devils-eye/)

[![A página do avatar, com um diabinho de exemplo no lugar do seu personagem](imagens/pagina-do-avatar.png)](https://igorisaiasbanlian.github.io/muse-devils-eye/)

Use o **Chrome ou o Edge em um computador**, com a placa ligada pelo cabo USB, pareada e mostrando "Pronto". Feche antes o Monitor Serial da IDE.

1. **Conectar pela USB** e escolher a porta.
2. **Capturar do meu Muse.** A própria placa busca a imagem e os vídeos do seu avatar. Leva alguns minutos.
3. **Conferir** o rosto e as poses. A página acha os olhos e a boca sozinha. Se errar, clique no ponto certo.
4. **Enviar para a placa.** Ele aparece na hora.

O avatar continua lá depois de desligar e de atualizar. Trocou de avatar no app? Capture e envie de novo. As imagens ficam no seu computador e na sua placa: a página não manda nada para a internet.

## Versões novas, sem cabo

A placa procura uma versão nova quando liga e uma vez por dia. Achou? Ela avisa e espera você. Não quer esperar? Escolha **Procurar atualização** no menu do botão.

![Três momentos: o aviso de nova versão, a porcentagem do download e a confirmação de que atualizou](imagens/atualizar.png)

Ela só aceita versões publicadas aqui e assinadas com a chave deste projeto. O que mudou em cada uma está em [Releases](https://github.com/IgorIsaiasBanlian/muse-devils-eye/releases).

Em **Versão nova**, no menu do botão, você decide o que ela faz:

| Escolha | O que a placa faz |
| --- | --- |
| **Avisar** | mostra o aviso e espera o botão. É o padrão |
| **Instalar de madrugada** | instala sozinha, entre 3h e 5h |
| **Só quando eu pedir** | não procura. Peça pelo menu ou ao Muse |

## Se algo der errado

### Ao gravar

| Sinal | O que fazer |
| --- | --- |
| Nenhuma porta no computador | Use um cabo de **dados**. No T8-C3, ponha a chave em ON e vire o conector USB-C. Na Devil's Eye, instale o driver do seu adaptador |
| "Connecting..." que não passa | Segure BOOT, aperte e solte RST, solte BOOT e carregue de novo. Na Devil's Eye, confira os dois fios amarelos |
| "Sketch too big" | Partition Scheme em **Custom** |
| `'C:\Users\Nome' não é reconhecido` | O nome da sua pasta de usuário tem espaço. Ponha o projeto em `C:\Arduino` e aponte os dados da IDE para `C:\Arduino15`, no arquivo `.arduinoIDE\arduino-cli.yaml` |
| "bootloader desta placa não é o do Muse" | Abra o `.ino` de dentro da pasta completa, sem separar os arquivos |
| Devil's Eye: nada aparece depois de gravar | Os dois fios amarelos ainda estão ligados |

### Nas telas

| Sinal | O que fazer |
| --- | --- |
| Tudo apagado | Confira o cinza no 3,3 V e o vermelho no GND, depois os outros. Ainda nada? O sketch pode [descobrir os fios](#os-fios-do-display) |
| Os dois displays iguais | Os dois CS estão no mesmo pino. Na Devil's Eye, falta mudar o fio amarelo |
| O avatar no display errado | `TROCAR_TELAS = true` no `.ino` |
| Imagem de cabeça para baixo | Os itens **Girar**, no menu do botão |
| Imagem de lado | `GIRO_TELA_1` ou `GIRO_TELA_2` no `.ino` |
| Chuvisco | Encurte os fios. Na Super Mini e no T8-C3, também dá para baixar `TELA_MHZ` para 27 ou 20 |
| O avatar para por instantes | Normal: ele cede a memória para a conversa |

### Na conexão

| Sinal | O que fazer |
| --- | --- |
| O app não encontra a placa | Permita dispositivos da comunidade, ligue o Bluetooth e fique a menos de 2 m |
| O app encontra, mas recusa | O código pode ser de outra conta, ou ter sido revogado. Na tela "Parear", segure o botão por 5 segundos e cole outro |
| "Sem Wi-Fi" que não passa | A rede precisa ser de 2,4 GHz. Aproxime a placa do roteador |
| Super Mini: a rede cai | Deixe a antena livre. Se cai com a placa parada, use `DESCANSO_WIFI = false` |
| Hora errada | Mude `FUSO_MINUTOS` no `.ino`. O padrão, -180, é o de Brasília |

### No microfone e na energia

| Sinal | O que fazer |
| --- | --- |
| Segurar o botão não grava | A placa procura o microfone **ao ligar**: tire da energia e ligue de novo. Depois escolha **Testar o microfone** no menu: ela diz se está captando, ou qual fio conferir |
| "A tensão caiu", ou reinícios | Troque o cabo ou o carregador por um de 1 A ou mais |
| Reiniciou sozinha | Veja **Saúde da placa**, no menu do botão: ela anota o motivo e a hora |

Mudou um ajuste no `.ino`? Grave de novo: o pareamento, o Wi-Fi e o avatar continuam. Para começar do zero, ponha `APAGAR_TUDO = true`, grave uma vez e volte para `false`.

**Não resolveu?** [Abra uma issue](https://github.com/IgorIsaiasBanlian/muse-devils-eye/issues) dizendo qual é a placa, a versão que aparece no pé do display 2 e o que você já tentou. Se puder, junte a resposta de `>health?` no Monitor Serial: ela não traz senha nem código.

## Perguntas frequentes

<details>
<summary><b>O microfone fica me ouvindo?</b></summary>
<br>
Não. Ele só grava com o botão apertado. Na Super Mini e no T8-C3, no resto do tempo ele fica parado: a placa só o liga por um instante, ao ligar, para saber se está lá.
</details>

<details>
<summary><b>Preciso deixar o celular ou o computador ligados?</b></summary>
<br>
Não. Depois de pareada, a placa fala direto com o Muse pelo seu Wi-Fi.
</details>

<details>
<summary><b>Funciona sem o microfone?</b></summary>
<br>
Sim. O avatar, o painel, os pedidos pelo app, o menu e as atualizações funcionam igual. Dá para soldar o microfone depois, sem gravar de novo: desligue, solde e ligue.
</details>

<details>
<summary><b>Ele responde em voz alta?</b></summary>
<br>
Não. Nestas placas não sobram pinos para um alto-falante, então as respostas chegam escritas.
</details>

<details>
<summary><b>Posso ter mais de uma placa?</b></summary>
<br>
Sim. Crie um código para cada uma no site do Muse e pareie uma de cada vez.
</details>

<details>
<summary><b>Como troco a rede Wi-Fi?</b></summary>
<br>
Escolha <b>Refazer pareamento</b> no menu do botão e pareie de novo, com a rede nova. O código do Muse continua guardado na placa, mas o avatar que você enviou é apagado: envie-o outra vez.
</details>

<details>
<summary><b>Ela esquenta. É normal?</b></summary>
<br>
Morna, sim. A Super Mini esquenta mais, porque o regulador dela alimenta os dois displays. Se ele queima o dedo, use um módulo step-down de 3,3 V só para os displays: o README que vem no <code>.zip</code> mostra a ligação.
</details>

<details>
<summary><b>Posso usar a placa em outro projeto depois?</b></summary>
<br>
Sim. Grave o outro sketch pela IDE, com as opções dele. Para voltar ao Muse, ponha <code>APAGAR_TUDO = true</code> na primeira gravação.
</details>

## O que já foi testado

| | Placa real | Emulador do chip |
| --- | --- | --- |
| **ESP32-C3 Super Mini** | até a 1.8.3: displays, pareamento, Wi-Fi, textos, expressões, brilho, giro, menu, avatar próprio e atualização pela internet | instalação, telas, menu, conversa, avatar próprio, atualização e um microfone simulado |
| **LILYGO T8-C3** | até a 1.6: displays, pareamento e avatar próprio | o mesmo da Super Mini: é o mesmo programa |
| **Devil's Eye V6.0** | só os pinos, medidos na placa | instalação, telas, menu e atualização |

O emulador não tem rádio, displays nem microfone de verdade. O **microfone** ainda não foi testado em uma placa real, em nenhuma das três: no emulador, a nota de voz foi gravada, enviada e respondida por um Muse de teste.

## Para quem desenvolve

O código das placas é um porte do [SDK do Muse](https://github.com/facebookincubator/muse-gadget-sdk), compilado, assinado e publicado pelo GitHub Actions deste repositório.

- **[PUBLICAR.md](PUBLICAR.md)**: ter o seu próprio repositório, com a sua chave, e publicar versões.
- **[muse/ALTERACOES.md](muse/ALTERACOES.md)**: o que muda em relação ao SDK, e por quê.
- **[NOVIDADES.md](NOVIDADES.md)**: o que há de novo na versão atual.

```
├── README.md
├── PUBLICAR.md            compilar, assinar e publicar a sua versão
├── NOVIDADES.md           o texto do release atual
├── versao.txt             mudar este arquivo publica uma versão
├── muse/                  o porte das placas, em um patch sobre o SDK
├── ci/                    o que o GitHub Actions executa
├── docs/                  a página do avatar (GitHub Pages)
└── imagens/               as imagens deste README
```

Cada `.zip` traz ainda um README com os detalhes da placa: todos os ajustes do `.ino`, o diagnóstico pelo Monitor Serial e o roteiro de teste do microfone.

## Créditos e licença

Projeto de **Igor Isaias Banlian**, com a ajuda do **Claude**, da Anthropic. Do mesmo autor, para os mesmos displays: [contador de seguidores do TikTok](https://github.com/IgorIsaiasBanlian/tiktok_followers_display).

- [Muse Gadget SDK](https://github.com/facebookincubator/muse-gadget-sdk), da Meta: o Muse para placas ESP32 e o avatar original. Licença Apache 2.0.
- [Arduino-ESP32](https://github.com/espressif/arduino-esp32) e [ESP-IDF](https://github.com/espressif/esp-idf), da Espressif.
- [Jersey 10](https://fonts.google.com/specimen/Jersey+10) e [Figtree](https://fonts.google.com/specimen/Figtree): as letras da página e das imagens. SIL Open Font License, em `docs/fontes`.

Este repositório usa a licença [Apache 2.0](LICENSE). O código do Muse que você cria no site tem [termos próprios](https://gadgets.muse.ai/sdk-terms): leia-os antes de aceitar, principalmente se for dar ou vender placas prontas.

Projeto independente, sem vínculo com a Meta, a LILYGO ou os fabricantes das placas. Os nomes e marcas são dos seus donos. Solda e gravação ficam por sua conta e risco.

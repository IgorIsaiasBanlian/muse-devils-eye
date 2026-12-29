# Muse no Devil's Eye, com atualização pela internet

Este repositório compila o [Muse](https://github.com/facebookincubator/muse-gadget-sdk) para três placas, assina com uma chave só sua e publica em **Releases**. Cada placa procura uma versão nova uma vez por dia e se atualiza por aí. Uma página, na pasta `docs`, leva o avatar que você usa no Muse para as placas ESP32-C3.

| Placa | Gravar pelo cabo | O que ela baixa sozinha |
| --- | --- | --- |
| LILYGO T8-C3 com os displays do Devil's Eye | `MuseT8C3.zip` | `muse-t8-c3.bin` |
| ESP32-C3 Super Mini com os displays do Devil's Eye | `MuseSuperMini.zip` | `muse-t8-c3.bin`: é o mesmo programa |
| Devil's Eye V6.0 (LL-CARDIS-M V1.1) | `MuseDevilsEye.zip` | `muse-devils-eye.bin` |

| Pasta ou arquivo | O que é |
| --- | --- |
| `versao.txt` | a versão. Mudar este arquivo publica uma nova |
| `NOVIDADES.md` | o texto que aparece no release |
| `docs/` | a página que captura, converte e envia o seu avatar |
| `muse/` | o porte das placas, em um patch, e o commit do SDK sobre o qual ele se aplica |
| `ci/` | o que o GitHub Actions executa |
| `.github/workflows/publicar.yml` | quando e como ele executa |

## Configurar, uma vez só

### 1. Criar o repositório

Em [github.com/new](https://github.com/new), dê o nome `muse-devils-eye` e marque **Public**. A placa não tem senha do GitHub, então só enxerga releases de repositório público. Não marque "Add a README".

### 2. Enviar os arquivos

Na página do repositório vazio, clique em **uploading an existing file** e arraste as pastas `ci`, `docs` e `muse` e os arquivos `versao.txt`, `NOVIDADES.md`, `README.md` e `LICENSE`. Clique em **Commit changes**.

O site ignora pastas que começam com ponto, por isso o workflow vai à parte:

1. **Add file, Create new file**.
2. No nome, digite `.github/workflows/publicar.yml`. As barras criam as pastas.
3. Na sua cópia, abra `.github\workflows\publicar.yml` no Bloco de Notas, copie tudo e cole.
4. **Commit changes**.

Quem usa git pode enviar a pasta inteira de uma vez:

```sh
git init -b main
git add -A
git commit -m "Muse no Devil's Eye"
git remote add origin https://github.com/SEU_USUARIO/muse-devils-eye.git
git push -u origin main
```

Nesse caso a primeira execução para sozinha, avisando que falta a chave. É o esperado: siga para o passo 3.

### 3. Gerar a chave

O `espsecure` já veio com o núcleo esp32 4.0.0 da IDE do Arduino. No **PowerShell**:

```powershell
cd $HOME
& "$env:LOCALAPPDATA\Arduino15\packages\esp32\tools\esptool_py\5.3.1\espsecure.exe" generate-signing-key --version 2 --scheme rsa3072 chave-devils-eye.pem
```

O arquivo fica em `C:\Users\SEU_USUARIO`. Se o PowerShell não achar o programa, este comando mostra onde ele está:

```powershell
Get-ChildItem "$env:LOCALAPPDATA\Arduino15" -Recurse -Filter espsecure.exe
```

- **Guarde duas cópias** de `chave-devils-eye.pem` fora do computador, por exemplo em um pendrive e em um gerenciador de senhas. O GitHub não mostra um segredo depois de salvo.
- **Se perder a chave**, as placas já gravadas recusam as próximas versões. O conserto é gravar cada uma pelo cabo, com uma chave nova.
- **Nunca envie esse arquivo** para o repositório nem para ninguém. Quem tem a chave assina firmware que a sua placa aceita.

### 4. Guardar a chave como segredo

Copie o conteúdo inteiro para a área de transferência:

```powershell
Get-Content $HOME\chave-devils-eye.pem -Raw | Set-Clipboard
```

No repositório: **Settings, Secrets and variables, Actions, New repository secret**.

| Campo | Valor |
| --- | --- |
| Name | `CHAVE_DE_ASSINATURA` |
| Secret | cole com Ctrl+V, da linha `BEGIN` até a linha `END` |

### 5. Publicar a primeira versão

Em **Actions**, escolha **Compilar e publicar** e clique em **Run workflow**. Leva perto de meia hora, porque são duas compilações. Quando os dois trabalhos ficarem verdes, o release aparece em **Releases** com os arquivos da tabela do começo e o `chave-publica.txt`, a impressão digital da sua chave, para o próximo release conferir que ela não mudou.

### 6. Gravar a placa pelo cabo, uma vez

Baixe o `.zip` da sua placa **deste release**, extraia, abra na IDE e siga o README que vem dentro. Este é assinado com a sua chave e conhece o seu repositório. Um sketch de outra origem não recebe as suas atualizações.

### 7. Configurar pelo celular

O display 2 mostra dois QR codes. O primeiro abre o site em que você pega o seu código do Muse. O segundo coloca o celular na rede da própria placa, e uma página em português recebe o código. Depois é só parear no aplicativo Muse. Uma placa que já tem o código pula esta parte.

## A página do avatar

Ela funciona no **Chrome ou no Edge de um computador**, porque só eles deixam uma página usar a porta USB. Dá para usar de dois jeitos:

- **Pelo GitHub.** No repositório, abra **Settings, Pages**. Em **Source** escolha **Deploy from a branch**, em **Branch** escolha `main` e a pasta `/docs`, e clique em **Save**. Em um ou dois minutos a página está em `https://SEU_USUARIO.github.io/muse-devils-eye/`.
- **Sem publicar nada.** Abra o arquivo `docs\index.html` da sua cópia com dois cliques.

Ela pede o Muse **1.7.0 ou mais novo** na placa. Com um mais antigo dá para capturar, mas não para enviar, e a própria página oferece o botão que procura a atualização.

A página abre com um personagem de exemplo, um diabinho, só para você ver tudo funcionando. O seu avatar entra no lugar dele no passo 2.

O caminho dentro dela:

1. **Conectar pela USB**, com a placa pareada e mostrando "Pronto", e o Monitor Serial fechado.
2. **Capturar do meu Muse**. A placa pede ao seu Muse a imagem e os vídeos do avatar em uso e os entrega à página. Leva alguns minutos. Um pedaço que chega estragado é pedido de novo, e um arquivo que falha volta para o fim da fila, sem você fazer nada.
3. **Conferir** o rosto e as poses. O Muse entrega parado, acordando, trabalhando, criando, esperando e comemorando. Ouvindo, falando, erro e despedida a página monta sobre o vídeo dele parado. Os olhos fechados e a boca aberta ela procura nos próprios vídeos e só desenha quando nenhum deles mostra. Se ela errar o lugar, escolha a parte e clique no ponto certo do rosto. Qualquer pose pode ser trocada por uma imagem, um GIF ou um vídeo seu.
4. **Enviar para a placa**. O avatar aparece na hora.

Trocou de avatar no app? Capture e envie de novo: não precisa de versão nova nem de compilação. **Salvar o arquivo** guarda o avatar pronto, para outra placa ou para voltar a ele depois.

As imagens ficam no seu computador e na sua placa. A página não manda nada para a internet, e nenhum avatar entra no repositório.

As letras da página, Jersey 10 e Figtree, são livres (SIL Open Font License) e vão junto na pasta `docs/fontes`, com as licenças.

## Publicar uma versão nova

1. Faça a mudança, por exemplo trocando os arquivos de `muse/`, e escreva em `NOVIDADES.md` o que mudou.
2. Edite `versao.txt` com um número maior, como `1.8.0`, e salve com **Commit changes**.

O resto é automático. A placa avisa em até um dia. Para não esperar, peça ao Muse que procure uma atualização, ou mande `>update.check` no Monitor Serial.

Para testar o caminho inteiro sem mudar nada, publique `1.8.3` e veja a placa se atualizar.

## Se algo der errado no Actions

O motivo aparece em vermelho no resumo da execução.

| Mensagem | O que fazer |
| --- | --- |
| falta o segredo `CHAVE_DE_ASSINATURA` | passo 4: o nome precisa ser exatamente esse |
| não é uma chave RSA de 3072 bits | cole o arquivo inteiro, com as linhas `BEGIN` e `END` |
| a versão não é maior que a última publicada | aumente o número em `versao.txt` |
| a chave mudou desde o último release | volte o segredo para a chave antiga. Se ela se perdeu, rode à mão com "trocar a chave" marcado e grave as placas pelo cabo |
| falha ao baixar o ESP-IDF ou um componente | **Re-run failed jobs**: costuma ser passageiro |

## Como a segurança funciona

- A compilação, que executa código baixado da internet, roda sem a chave e sem permissão de escrita. A assinatura fica em um trabalho separado, que recebe só os dados e não executa nada que veio da compilação.
- O ESP-IDF, as ações do GitHub e o `espsecure` estão fixos por hash. As bibliotecas vêm do registro da Espressif, nas versões que o SDK pede.
- A placa só instala o que for maior em versão, desta placa e assinado com a mesma chave que ela já tem. O T8-C3 confere tudo antes de apagar a versão atual, mas não guarda uma cópia dela: se uma versão nova ligar e não funcionar, grave a anterior pelo cabo.
- O firmware publicado não contém token, senha de Wi-Fi nem pareamento: isso fica só na placa.
- Ative a verificação em duas etapas na sua conta do GitHub. Quem entra nela publica versões em seu nome.

O código do Muse e este porte usam a licença Apache 2.0.

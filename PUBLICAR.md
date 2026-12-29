# Publicar a sua própria versão

Este guia é para quem quer **compilar o Muse, assinar com a própria chave e publicar** atualizações no próprio repositório. Só quer usar o Muse na sua placa? Você não precisa de nada daqui: volte ao [README](README.md).

- [O que há no repositório](#o-que-há-no-repositório)
- [Configurar, uma vez só](#configurar-uma-vez-só)
- [Publicar a página do avatar](#publicar-a-página-do-avatar)
- [Publicar uma versão nova](#publicar-uma-versão-nova)
- [Se algo der errado no Actions](#se-algo-der-errado-no-actions)
- [Como a segurança funciona](#como-a-segurança-funciona)

## O que há no repositório

O GitHub Actions compila o [SDK do Muse](https://github.com/facebookincubator/muse-gadget-sdk) com o porte destas placas, assina e publica em **Releases**. Cada placa procura uma versão nova lá e se atualiza.

| Pasta ou arquivo | O que é |
| --- | --- |
| `versao.txt` | a versão. Mudar este arquivo publica uma nova |
| `NOVIDADES.md` | o texto que aparece no release |
| `muse/` | o porte das placas, em um patch, e o commit do SDK sobre o qual ele se aplica |
| `ci/` | o que o GitHub Actions executa |
| `.github/workflows/publicar.yml` | quando e como ele executa |
| `docs/` | a página que captura, converte e envia o avatar |
| `imagens/` | as imagens do README |

O que cada placa usa:

| Placa | Gravar pelo cabo | O que ela baixa sozinha |
| --- | --- | --- |
| Devil's Eye V6.0 (LL-CARDIS-M V1.1) | `MuseDevilsEye.zip` | `muse-devils-eye.bin` |
| LILYGO T8-C3 | `MuseT8C3.zip` | `muse-t8-c3.bin` |
| ESP32-C3 Super Mini | `MuseSuperMini.zip` | `muse-t8-c3.bin`: é o mesmo programa |

## Configurar, uma vez só

### 1. Criar o repositório

Em [github.com/new](https://github.com/new), dê o nome `muse-devils-eye` e marque **Public**. A placa não tem senha do GitHub, então só enxerga releases de repositório público. Não marque "Add a README".

### 2. Enviar os arquivos

Na página do repositório vazio, clique em **uploading an existing file** e arraste as pastas `ci`, `docs`, `imagens` e `muse` e os arquivos `versao.txt`, `NOVIDADES.md`, `README.md`, `PUBLICAR.md` e `LICENSE`. Clique em **Commit changes**.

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

No `README.md`, troque `IgorIsaiasBanlian` pelo seu usuário: são os links dos downloads, da página e dos selos do topo.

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

> [!CAUTION]
> - **Guarde duas cópias** de `chave-devils-eye.pem` fora do computador, por exemplo em um pendrive e em um gerenciador de senhas. O GitHub não mostra um segredo depois de salvo.
> - **Se perder a chave**, as placas já gravadas recusam as próximas versões. O conserto é gravar cada uma pelo cabo, com uma chave nova.
> - **Nunca envie esse arquivo** para o repositório nem para ninguém. Quem tem a chave assina firmware que a sua placa aceita.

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

Em **Actions**, escolha **Compilar e publicar** e clique em **Run workflow**. Leva perto de meia hora, porque são duas compilações. Quando os dois trabalhos ficarem verdes, o release aparece em **Releases** com os sketches, os programas assinados e o `chave-publica.txt`, a impressão digital da sua chave, para o próximo release conferir que ela não mudou.

### 6. Gravar a placa pelo cabo, uma vez

Baixe o `.zip` da sua placa **deste release** e siga o [README](README.md#passo-2-preparar-a-ide-do-arduino). Este é assinado com a sua chave e conhece o seu repositório. Um sketch de outra origem não recebe as suas atualizações.

## Publicar a página do avatar

No repositório, abra **Settings, Pages**. Em **Source** escolha **Deploy from a branch**, em **Branch** escolha `main` e a pasta `/docs`, e clique em **Save**. Em um ou dois minutos a página está em `https://SEU_USUARIO.github.io/muse-devils-eye/`.

Ela também funciona sem publicar nada: abra o arquivo `docs\index.html` da sua cópia com dois cliques, no Chrome ou no Edge.

## Publicar uma versão nova

1. Faça a mudança, por exemplo trocando os arquivos de `muse/`, e escreva em `NOVIDADES.md` o que mudou.
2. Edite `versao.txt` com um número maior que o atual, no formato `1.9.0`, e salve com **Commit changes**.

O resto é automático. A placa avisa em até um dia. Para não esperar, peça ao Muse que procure uma atualização, ou mande `>update.check` no Monitor Serial.

Para testar o caminho inteiro sem mudar nada, aumente só o último número de `versao.txt` e veja a placa se atualizar.

Mudar o `README.md`, este guia, as imagens ou a página do avatar **não** publica uma versão: só `versao.txt` faz isso.

### Mudar o código do Muse

`muse/ll-cardis-m.patch` se aplica ao commit do SDK escrito em `muse/SDK.txt`, e `muse/ALTERACOES.md` explica cada mudança. Depois de aplicar o patch, a referência de cada placa está dentro do SDK:

| Arquivo | Assunto |
| --- | --- |
| `esp32/devices/ll-cardis-m.md` | a Devil's Eye: pinos, compilação e gravação |
| `esp32/devices/lilygo-t8-c3.md` | o T8-C3 e a Super Mini: pinos, memória e flash |
| `esp32/tools/muse/devils_eye_arduino/` | os três sketches e o programa que os gera |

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
- A placa só instala o que for maior em versão, desta placa e assinado com a mesma chave que ela já tem. As placas ESP32-C3 conferem tudo antes de apagar a versão atual, mas não guardam uma cópia dela: se uma versão nova ligar e não funcionar, grave a anterior pelo cabo.
- O firmware publicado não contém token, senha de Wi-Fi nem pareamento: isso fica só na placa.
- Ative a verificação em duas etapas na sua conta do GitHub. Quem entra nela publica versões em seu nome.

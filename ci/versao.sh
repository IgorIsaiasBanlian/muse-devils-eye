#!/bin/bash
# Confere versao.txt antes de gastar tempo compilando: o formato, e se é maior que a do último release.
set -euo pipefail

versao=$(tr -d ' \r\n' < versao.txt)
if ! [[ $versao =~ ^(0|[1-9][0-9]{0,4})\.(0|[1-9][0-9]{0,4})\.(0|[1-9][0-9]{0,4})$ ]]; then
    echo "::error file=versao.txt::escreva só três números separados por ponto, como 1.2.0 (está \"$versao\")"
    exit 1
fi
ultima=$(gh release list --exclude-drafts --exclude-pre-releases --limit 1 --json tagName --jq '.[0].tagName // ""')
ultima=${ultima#v}
if [ -n "$ultima" ] && { [ "$ultima" = "$versao" ] || [ "$(printf '%s\n%s\n' "$ultima" "$versao" | sort -V | tail -1)" != "$versao" ]; }; then
    echo "::error file=versao.txt::a versão $versao não é maior que a última publicada ($ultima), e a placa só instala versões maiores"
    exit 1
fi
if [ "${TEM_CHAVE:-false}" != true ]; then
    echo "::error::falta o segredo CHAVE_DE_ASSINATURA. Crie em Settings, Secrets and variables, Actions (PUBLICAR.md, passo 4)"
    exit 1
fi
echo "Versão $versao, depois de ${ultima:-nenhuma}"
echo "versao=$versao" >> "$GITHUB_OUTPUT"

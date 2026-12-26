#!/bin/bash
# Assina o que ci/compilar.sh deixou em saida/ e monta os arquivos do release em saida/release/.
# De saida/ só saem dados: nada que a compilação produziu é executado aqui, onde está a chave.
# CHAVE: o conteúdo do segredo CHAVE_DE_ASSINATURA. CHAVE_ANTERIOR: o arquivo chave-publica.txt do último release, se há um.
set -euo pipefail
: "${CHAVE:?falta o segredo CHAVE_DE_ASSINATURA}" "${VERSAO:?}"

umask 077
privada=$(mktemp)
trap 'rm -f "$privada"' EXIT
printf '%s\n' "$CHAVE" | tr -d '\r' > "$privada"
unset CHAVE

bits=$(openssl rsa -in "$privada" -noout -text 2>/dev/null | sed -n 's/^.*Private-Key: (\([0-9]*\) bit.*/\1/p' || true)
if [ "$bits" != 3072 ]; then
    echo "::error::o segredo CHAVE_DE_ASSINATURA não é uma chave RSA de 3072 bits. Cole o arquivo .pem inteiro, com as linhas BEGIN e END"
    exit 1
fi
publica=$(openssl rsa -in "$privada" -pubout -outform DER 2>/dev/null | sha256sum | cut -d' ' -f1)
# A chave de desenvolvimento do SDK é pública (esp32/cmake/signing_key.cmake): com ela qualquer um assinaria.
if [ "$publica" = ad81bb60d2b0428e64da51fbe748c33053bc16ff7191c5078acc75ed95adc66b ]; then
    echo "::error::essa é a chave de desenvolvimento do SDK, que é pública. Gere uma só sua (README, passo 3)"
    exit 1
fi
if [ -s "${CHAVE_ANTERIOR:-}" ] && [ "$(cat "$CHAVE_ANTERIOR")" != "$publica" ] && [ "${TROCAR_CHAVE:-false}" != true ]; then
    echo "::error::a chave mudou desde o último release, e as placas já gravadas recusariam esta versão. Volte o segredo para a chave antiga. Se ela se perdeu, rode o workflow à mão com \"trocar a chave\" marcado e grave cada placa pelo cabo"
    exit 1
fi

release=saida/release
mkdir -p "$release"
espsecure sign-data --version 2 --keyfile "$privada" --output "$release/muse-devils-eye.bin" saida/muse-gadget.bin
espsecure verify-signature --version 2 --keyfile "$privada" "$release/muse-devils-eye.bin"
rm -f "$privada"
echo "$publica" > "$release/chave-publica.txt"

# O sketch da IDE do Arduino leva a mesma imagem assinada. O gerador vem do patch deste repositório.
ferramenta=$(mktemp -d)
git -C "$ferramenta" init -q
git -C "$ferramenta" apply --whitespace=nowarn --include='esp32/tools/muse/devils_eye_arduino/*' "$PWD/muse/ll-cardis-m.patch"
cp "$release/muse-devils-eye.bin" saida/muse-gadget.bin
python3 "$ferramenta/esp32/tools/muse/devils_eye_arduino/make_sketch.py" saida
mv saida/MuseDevilsEye.zip "$release/"
chmod 644 "$release"/*
ls -l "$release"

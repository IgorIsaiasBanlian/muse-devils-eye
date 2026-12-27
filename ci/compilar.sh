#!/bin/bash
# Baixa o SDK do Muse, aplica o porte das placas e compila cada uma, sem assinar. Roda dentro do contêiner do ESP-IDF 6.0.3.
#   VERSAO=1.2.0 REPOSITORIO=dono/nome bash ci/compilar.sh
set -euo pipefail
: "${VERSAO:?}" "${REPOSITORIO:?}"

raiz=$PWD
if ! [[ $REPOSITORIO =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]]; then
    echo "::error::nome de repositório inesperado: $REPOSITORIO"
    exit 1
fi
git config --global --add safe.directory '*'   # a pasta é do usuário do runner, e aqui dentro somos root

{ read -r endereco; read -r commit; } < <(tr -d '\r' < muse/SDK.txt)
rm -rf sdk saida
git init -q sdk
git -C sdk fetch -q --depth 1 "$endereco" "$commit"
git -C sdk checkout -q FETCH_HEAD
git -C sdk apply --whitespace=nowarn "$raiz/muse/ll-cardis-m.patch"
# shellcheck disable=SC1091
. "$IDF_PATH/export.sh" > /dev/null
cd sdk/esp32

# compilar ARQUIVO CHIP PERFIL...: deixa em saida/ARQUIVO o que ci/assinar.sh precisa. ARQUIVO é o nome no release.
compilar() {
    local nome=$1 chip=$2 b=build-$1 saida=$raiz/saida/$1
    shift 2
    mkdir -p "$b"
    cat > "$b/publicar.defaults" <<FIM
# De onde a placa busca atualizações.
CONFIG_MUSE_LL_CARDIS_M_UPDATE_REPO="$REPOSITORIO"
# A assinatura é feita depois, em um trabalho separado que não roda código baixado (ci/assinar.sh).
CONFIG_SECURE_BOOT_BUILD_SIGNED_BINARIES=n
FIM
    local partes=(sdkconfig.defaults devices/sdkconfig.muse "$@" "$b/publicar.defaults")
    echo "::group::$nome"
    idf.py -B "$b" "-DIDF_TARGET=$chip" "-DPROJECT_VER=$VERSAO" "-DSDKCONFIG=$b/sdkconfig" \
        "-DSDKCONFIG_DEFAULTS=$(IFS=';'; echo "${partes[*]}")" build
    echo "::endgroup::"
    grep -qx 'CONFIG_GADGET_SDK_TOKEN=""' "$b/sdkconfig"   # nenhum token na imagem
    mkdir -p "$saida/bootloader"
    cp "$b/sdkconfig" "$b/muse-gadget.bin" "$b/muse-gadget.elf" "$saida/"
    cp "$b/bootloader/bootloader.bin" "$saida/bootloader/"
    ls -l "$saida"
}
compilar muse-devils-eye esp32 devices/sdkconfig.muse-ll-cardis-m devices/sdkconfig.muse-ll-cardis-m-arduino
compilar muse-t8-c3 esp32c3 devices/sdkconfig.muse-lilygo-t8-c3

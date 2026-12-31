#!/usr/bin/env bash
# Rebuild only U-Boot and update the fixed BL33 slot in the frozen V2 FIP.
# The ATF/BL2 build is intentionally skipped: BL31/BL2 stay at the validated V2 bytes.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="${ROOT}/src/bl-mt798x-dhcpd"
UB="${SRC}/uboot-mtk-20250711"
ATF="${SRC}/atf-20260123"
OUT="${ROOT}/out"
PREBUILT="${ROOT}/files-v2/bl-mt798x-dhcpd/prebuilt"
TEMPLATE="${PREBUILT}/DS100_V2_fip-template.bin"
BL2="${PREBUILT}/DS100_V2_bl2-mt7981_ds100_SP2.bin"
VERSION="${DS100_VERSION:?DS100_VERSION is required, e.g. V2}"
# build.sh exports this for its U-Boot make invocation; the standalone path needs it too.
export CROSS_COMPILE="${CROSS_COMPILE:-aarch64-linux-gnu-}"

test -d "${UB}"
test -f "${TEMPLATE}"
test -f "${BL2}"
mkdir -p "${OUT}"

echo "=== Build U-Boot only (NO ATF/BL2 rebuild) ==="
cp -f "${UB}/configs/mt7981_ds100_multi_layout_defconfig" "${UB}/.config"
# Same configuration adjustments as build.sh for this fixed multi-layout target.
echo "CONFIG_MEDIATEK_UBI_FIXED_MTDPARTS=y" >> "${UB}/.config"
echo "CONFIG_MTK_FIXED_MTD_MTDPARTS=y" >> "${UB}/.config"
echo 'CONFIG_WEBUI_FAILSAFE_BUILD_VARIANT="default"' >> "${UB}/.config"
echo "CONFIG_MTK_TELNETD=y" >> "${UB}/.config"
make -C "${UB}" olddefconfig
make -C "${UB}" clean
make -C "${UB}" -j"$(nproc)" all
test -s "${UB}/u-boot.bin"
echo "U-Boot rebuilt: $(stat -c%s "${UB}/u-boot.bin") bytes"

echo "=== Build host fiptool (no ATF firmware targets) ==="
make -C "${ATF}/tools/fiptool" PLAT=mt7981
FIPTOOL="$(find "${ATF}/build" -type f -name fiptool -perm -u+x | head -n 1)"
test -x "${FIPTOOL}"

echo "=== Fixed BL2/template integrity checks ==="
echo "a307a93d071c360bb4d86a1c95c2ddf3d90e49b694ab9d41d6a7c3a731ac411a  ${BL2}" | sha256sum -c -
echo "8fda4f35d192eea5a3ceb39cf21196aff6d2535e8beff09a9284677daf01cfd7  ${TEMPLATE}" | sha256sum -c -

echo "=== Replace only BL33 (nt-fw) in fixed FIP template ==="
NEW_FIP="${OUT}/.DS100_${VERSION}_new_fip.bin"
cp -f "${TEMPLATE}" "${NEW_FIP}"
"${FIPTOOL}" update --nt-fw "${UB}/u-boot.bin" "${NEW_FIP}"
"${FIPTOOL}" info "${NEW_FIP}"

MD5="$(md5sum "${NEW_FIP}" | awk '{print $1}')"
RAW_NAME="fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-${MD5}"
FINAL_NAME="DS100_${VERSION}_${RAW_NAME}.bin"
rm -f "${OUT}"/DS100_"${VERSION}"_fip-*.bin "${OUT}/sha256sums"
mv "${NEW_FIP}" "${OUT}/${FINAL_NAME}"
# BL2 is never rebuilt or reversioned: always ship the fixed validated V2 file.
cp -f "${BL2}" "${OUT}/DS100_V2_bl2-mt7981_ds100_SP2.bin"
(cd "${OUT}" && sha256sum "${FINAL_NAME}" DS100_V2_bl2-mt7981_ds100_SP2.bin > sha256sums)
echo "=== FIP-only output ==="
ls -lh "${OUT}"
cat "${OUT}/sha256sums"

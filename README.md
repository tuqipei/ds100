# Dinstar DS100 自动化编译仓库（ImmortalWrt 固件 V3 已编译发布 + FIP V3）

仓库：<https://github.com/tuqipei/ds100> · 更新记录：[CHANGELOG.md](CHANGELOG.md)（按用户要求清空） · 固件V3：[docs/DS100_V3_FIRMWARE_RELEASE.md](docs/DS100_V3_FIRMWARE_RELEASE.md) · FIP：[docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)

当前发布：<https://github.com/tuqipei/ds100/releases/tag/ds100-fip-v3-20261231>  
上一版 V2 按用户要求保留：<https://github.com/tuqipei/ds100/releases/tag/ds100-fip-v2-20261231>（有“上电自动进Web”问题，实际使用请刷 V3）。
ImmortalWrt 固件 V3 Release：<https://github.com/tuqipei/ds100/releases/tag/ds100-v3-20270101>。

## 版本规则（板卡显示只改 V 数字）

- 新序列 FIP：**V3 当前**（V2 pinctrl 修复版；V1 诊断版已撤回），下一次 **V4**。
- U-Boot model 当前 `Dinstar DS100 V3 (128/256MiB SPI-NAND)`；不追加 FIP 等其它文字。以后每次只把 `V3` 改为 `V4`…，并与 FIP 版本同步。硬件按用户说明为 DS100 V4、256 MiB 内存、230m 布局。
- ImmortalWrt 固件独立：**V3 已由 GitHub Actions 编译成功并发布**（run 53098269399，全部步骤成功）；下一次重编 **V4**。旧 firmware Releases/tags/artifacts 已删除；当前 Release：FIP V2、FIP V3、固件 V3。

## V3：串口已实机确认的根因与修复

用户刷 V2 的串口（GPIO/pinctrl 已正常绑定）：

```
MTD layout: 'default' not found, falling back to '120m'
...
glbtn: checking reset,wps
glbtn: diag env glbtn_key=(unset) glbtn_gpio=(unset) key_count=2
glbtn: diag button 'reset' state=0
glbtn: diag button 'wps' state=1
wps is pressed for:  3 second(s)
Web failsafe UI started
```

1. **WPS 实际是低有效**：V2 的 `wps state=1` 在未按键时成立、于是上电自动进入 Web。V2 DTS 的 flags=0（ACTIVE_HIGH，来自原厂 Linux DTS）是错的；V3 把 WPS gpios 改为 **`<0x0d 0x00 0x01>`（ACTIVE_LOW）**。reset 空闲 state=0 正确，保持 `<0x0d 0x01 0x01>`。未按键时两键都应为 state=0，不会再自动进入 Web；按住 reset 或 wps（拉低到地）才触发。
2. **MTD 默认布局错选 120m**：DTB 只有 `120m`、`230m`，无 `default`，`mtd_layout.c` fallback 到第一个子节点 120m。V2 固件只有 256m profile，必须 230m。V3 新增 `layout@2 { label="default"; mtdparts=…0xe600000(ubi)… }`，mtdids/mtdparts 与 230m 完全相同；同时保留 `230m` 和 `120m` 标签。默认应选 230m（UBI 长度 0xe600000）。
3. 保留 V2 已修好的 pinctrl `reg-names = gpio,iocfg_rt,...`（无 `_base`，与 MT7981 驱动匹配）；保留 glbtn 无条件 reset/wps by-label + direct GPIO fallback + diag。用户给的 reset/wps 节点只把 WPS flags 从0改1，phandle 0x0d、reset gpios 0x0d0101、键码均不变；gpio-controller phandle0x0d、reset-gpios同步、bootph-all保留。

## BL2 固定复用（不再每次重编）

- 已验证的 V2 BL2 固定为 `files-v2/bl-mt798x-dhcpd/prebuilt/DS100_V2_bl2-mt7981_ds100_SP2.bin`，SHA-256 `a307a93d071c360bb4d86a1c95c2ddf3d90e49b694ab9d41d6a7c3a731ac411a`，以后所有 FIP 版本都复用此文件，不再重新编译或按新版本改名。
- FIP 的 ATF BL31 模板固定为 `files-v2/bl-mt798x-dhcpd/prebuilt/DS100_V2_fip-template.bin`。`scripts/build-fip-reuse-bl2.sh` **只编译 U-Boot**，再构建 host fiptool、`update --nt-fw` 替换 BL33 并重算 FIP checksum；**不编译 ATF/BL2**。脚本导出 `CROSS_COMPILE=aarch64-linux-gnu-`。
- **V3 已实际用该脚本编出**：U-Boot 945,184 字节，无新 BL2；输出固定 BL2 仍是 V2 同一 SHA-256。workflow 构建步骤调用该脚本，并验证输出只有一个 `DS100_${VERSION}_fip-*.bin` 及 `DS100_V2_bl2-…bin` 哈希始终 a307a93d…。

## 当前 V3 产物（唯一 FIP）

- FIP：`DS100_V3_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-ac022a8193dd2a681ad17f8e8b7c82ad.bin`，987,020 字节；MD5 `ac022a8193dd2a681ad17f8e8b7c82ad`；SHA-256 `a055be392b33dd210cecd0ae3978e202314d2c1f4d2d3750ed15739e339eca01`。
- 配套固定 BL2：`DS100_V2_bl2-mt7981_ds100_SP2.bin`，172,544 字节；MD5 `4991cc4872a5431c8eec5c6377702c68`；SHA-256 `a307a93d071c360bb4d86a1c95c2ddf3d90e49b694ab9d41d6a7c3a731ac411a`（与 V2 同一文件，V3 未重编 BL2）。
- U-Boot 945,184 字节、DTB 12,040 字节。`u-boot.bin` 的 SHA-256 `5343c221922cd197ed47be1a5a714c49f0075a251dcd1f7042908f03e4afc8a3`；FIP 中 BL33 大小 0xE6C20，由固定 V2 模板 BL31 0xA294 + V3 U-Boot 组成。
- 固定 U-Boot 源：`tuqipei/bl-mt798x-dhcpd:ds100-fip@bfc6fcb760554cc60d4f03fff9366d86008193c0`（父 `563c3fe9…`；含 WPS DTS active-low、default 230m、direct GPIO WPS fallback 也改 active-low）。workflow `.github/workflows/build-fip.yml` 单 job、`DS100_VERSION=V3`、`BL_REF=bfc6fcb7…`。
- 静态验证：解 DTB 的 model 仅 V3；reset gpios `<0x0d 0x01 0x01>`、wps `<0x0d 0x00 0x01>`；gpio-controller phandle0x0d、reset-gpios同步、reg-names 驱动兼容、bootph-all；layout 120m/230m/default，default 的 UBI 0xe600000 与230m相同；u-boot.bin 含 diag 与 direct fallback 字符串；DTB 在 u-boot.bin 与 FIP、u-boot.bin 在 FIP；MD5/文件名一致。**V3 尚待用户刷机串口确认。**

## 使用 / 刷写

断电→需要恢复时按住 **RESET 或 WPS/MESH**→上电持续按住，建议≥10秒，直到串口 glbtn 计数约4秒并启动 httpd。正常上电不按键应直接启动系统、不进入 Web。LAN 访问 `http://192.168.1.1/`。请用 V3 FIP + 同一固定 V2 BL2；刷后发启动日志确认：`MTD layout...` 应为230m、未按键 `reset state=0`、`wps state=0`、没有 `is pressed for`。
仅256MiB NAND DS100；UART/bootROM BL2→`0x0`，FIP→`0x3c0000`。不得用120m固件；128MiB NAND不支持。bdinfo不动；默认root密码root。

## ImmortalWrt V3（qfirehose + QModem，GitHub Actions 成功）

- workflow `.github/workflows/build-firmware-v3-immortalwrt.yml`，基于用户上传的 V3 workflow，规范文件名并移除旧V2 workflow与`(1)`重复文件。修复浅克隆：feeds update后显式 `git fetch --depth=1 origin <固定SHA>` 再detached checkout luci/packages/qmodem；packages master已前进，直接checkout旧pin `2ae29a3…`曾报 `unable to read tree`。
- 构建run [53098269399](https://github.com/tuqipei/ds100/actions/runs/53098269399) 于2027-01-01完成 `success`：下载源码→feeds→Build 256MiB variant→Collect→Upload artifact全部成功。调度提交`98d66670440c2600df910b25e629d0621a3b98c8`。
- 源码仍按你上传workflow固定：ImmortalWrt `685c1c807b089185b18979466c3b93303dad7fca`、LuCI `d350e7c5…`、packages `2ae29a3b…`、QModem `cf4185da…`(3.4.0_rc3)、qfirehose 1.4.17-r1。**注意：Linux DTS源码未改，仍写 model `Dinstar DS100 V2 256MiB SPI-NAND`、WPS `GPIO_ACTIVE_HIGH`；本次只编出V3固件产物，U-Boot FIP V3的低有效修复不等于Linux源码已改。**
- [Sysupgrade固件](https://github.com/tuqipei/ds100/releases/tag/ds100-v3-20270101) `DS100_V3_ImmortalWrt_256m_squashfs-sysupgrade.bin`：15,974,674字节，SHA-256 `e03144efaac54b6d96f0a419d2a759f65f51a20e05b25b7b69c37f83152e881d`。initramfs 15,126,980字节 SHA-256 `ce099110699e7e6fa7b5cee36070f2f5d91f619c11572a2e7aed807fda01f62e`；manifest 8,700字节 SHA-256 `6a555c6248fc50537d4c075c2414094463bf664da17f2b230d8be8d141da428c`。Release另含packages.zip、完整bundle、SHA256SUMS、README与build-log.zip。
- 校验：下载的Actions artifact ZIP SHA-256 `d837e32060f31e94b900f81b30b1fb91b3b96c7848c0c04c16d595606de834a9` 与GitHub digest一致；固件sha256sums 3项、packages sha256sums 8项全部通过；manifest含qmodem、luci-app-qmodem-next、qfirehose、ds100、luci-app-ds100及5个中文包。详见 [固件V3发布说明](docs/DS100_V3_FIRMWARE_RELEASE.md)。
- 这是 **固件 sysupgrade**，不是FIP；不要写进FIP分区。仅256MiB NAND DS100、230m布局；刷前备份，`sysupgrade -n`/LuCI升级，清除旧配置。FIP版本与固件版本独立。

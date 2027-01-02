# DS100 源码快照（ImmortalWrt + 新序列 FIP V3）

> **2027-01-02 当前状态**：固件已是 **V4 RG200U-CN 精简版**（Release `ds100-v4-20270102`），ImmortalWrt pin `883c86f0…`，QModem精简分支 `ds100-rg200u-slim @ 8decc04b…`，manifest 282→222包并移除qfirehose。本目录表内部分旧快照说明晚于V4，仅作历史；当前权威信息见根目录README、version.json、docs/DS100_V4_FIRMWARE_RELEASE.md。

当前 FIP **V3**：修复 WPS 极性导致上电自动进入 Web，并令默认 MTD 布局实际选中230m；只编U-Boot，复用固定V2 BL2。FanchmWrt/OpenWrt已删除。

| 目录 | 源码 |
|---|---|
| `immortalwrt/` | `tuqipei/immortalwrt:ds100-firmware` @ `685c1c807b089185b18979466c3b93303dad7fca` |
| `luci-app-ds100/` | DS100 信息页、USB 模式、中文词条 |
| `bl-mt798x-dhcpd/` | `tuqipei/bl-mt798x-dhcpd:ds100-fip` @ `bfc6fcb760554cc60d4f03fff9366d86008193c0`；含两份相同DTS、`cmd/glbtn.c`、`prebuilt/`固定V2 BL2和FIP模板 |

## ImmortalWrt

qfirehose 1.4.17-r1 vendored `package/qfirehose/`（C源nippynetworks@fbbb4fee…经tuqipei@81b0964）、`filogic.mk`选择、workflow config/manifest/apk断言；QModem cf4185da…、LuCI d350e7c5…、Packages 2ae29a3b…、`package/ds100`、`luci-app-ds100`、DTS/LED/MAC/升级脚本。当前pin `685c1c80…`。已发布固件V2早于qfirehose；固件下次重编V3。旧firmware Releases/tags/artifacts已按用户要求删除；GitHub保留V2、V3两个FIP Release。

## FIP V3（U-Boot）

- V2串口实机：`glbtn checking reset,wps`；`reset state=0`、`wps state=1`未按键却成立；`wps is pressed for:3 second(s)`→自动进入Web。证明WPS实际低有效，V2 flags=0(ACTIVE_HIGH)错。
- V3 WPS改 `gpios = <0x0d 0x00 0x01>`（active-low）；reset保持 `<0x0d 0x01 0x01>`；gpio-controller phandle0x0d、reset-gpios同步、bootph-all。另将 glbtn direct WPS fallback (`mt7981_pinctrl0`) 的 active_low 从false改true。
- V2串口：`MTD layout: default not found, falling back to120m`。V3添加 `layout@2 label="default"`，mtdids/mtdparts与`230m`一致（`…0xe600000(ubi)`）；保留`120m`、`230m`标签。V2固件仅256m profile必须230m。
- V2已修 pinctrl `reg-names="gpio","iocfg_rt","iocfg_rm","iocfg_rb","iocfg_lb","iocfg_bl","iocfg_tm","iocfg_tl","eint"`（无`_base`，驱动base_names匹配）。glbtn无条件by-label reset/wps + direct GPIO fallback + diag串口打印。
- 型号只改V数字：`Dinstar DS100 V3 (128/256MiB SPI-NAND)`；新序列V3当前，下次V4。硬件DS100 V4、256MiB、230m。
- **固定V2 BL2不再每次重编**：`prebuilt/DS100_V2_bl2-mt7981_ds100_SP2.bin` 172,544字节 MD5 4991cc48… SHA-256 a307a93d…；`prebuilt/DS100_V2_fip-template.bin` 固定BL31。新脚本 `scripts/build-fip-reuse-bl2.sh` 只编U-Boot（导出CROSS_COMPILE）、构建host fiptool、`update --nt-fw`替换模板BL33并重算FIP checksum；不编译ATF/BL2。V3实际使用脚本成功。
- V3 FIP `DS100_V3_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-ac022a8193dd2a681ad17f8e8b7c82ad.bin`，987,020字节 MD5 ac022a81… SHA-256 a055be392b33dd210cecd0ae3978e202314d2c1f4d2d3750ed15739e339eca01。配套BL2固定V2同哈希未重编。U-Boot945,184字节 SHA-256 5343c221922cd197ed47be1a5a714c49f0075a251dcd1f7042908f03e4afc8a3；DTB12,040字节。
- 静态验证：解DTB的model V3；reset `<0x0d 0x01 0x01>`、wps `<0x0d 0x00 0x01>`；reg-names无_base；layout labels120m/230m/default，default与230m均0xe600000(ubi)；gpio-controller phandle0x0d；DTB在u-boot.bin/FIP，u-boot.bin在FIP；diag/fallback字符串保留；FIP MD5一致。**V3待实机确认**。
- 仅256MiB NAND DS100与230m；UART/bootROM BL2→0x0，FIP→0x3c0000；120m无配对固件、128MiB不支持。U-Boot源码提交bfc6fcb7…（父563c3fe9…和fa28abe6…）。

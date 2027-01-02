# DS100 ImmortalWrt V4 — RG200U-CN 精简固件

> **历史版本，已从GitHub仓库删除**：当前仅保留 [ImmortalWrt V5 本地构建运维插件版](DS100_V5_FIRMWARE_RELEASE.md) 与最新FIP V3。V4的Release、tag、资产及旧Actions artifacts已按用户要求删除；本文仅保留历史技术记录。V4的RG200U-CN精简基础保留在V5中，V5新增ttyd/autoreboot/commands/logrotate/luci-app-statistics/picocom。

构建日期：2027-01-02（Asia/Shanghai）
GitHub Actions run：[53271091286](https://github.com/tuqipei/ds100/actions/runs/53271091286) · `completed / success`  
触发提交：`ab8b7c8cb03518881fa4f75ddff8c0d926ca785a`

## 精简目标

按用户要求：DS100 的 USB 模组支持只保留 **Quectel RG200U-CN（Quectel / Unisoc，USB）**，并额外去掉 `qfirehose`。

QModem `modem_support.json` 中 `rg200u-cn` 的模式是 **ECM / MBIM / RNDIS / NCM**，没有 QMI。因此保留这些数据模式和 AT 口所需依赖：

- `kmod-usb3`/`kmod-usb2`、`kmod-usb-storage`、`usb-modeswitch`
- `kmod-usb-net-cdc-ether`（ECM）、`kmod-usb-net-cdc-mbim`（MBIM）、`kmod-usb-net-rndis`（RNDIS）、`kmod-usb-net-cdc-ncm`（NCM）
- `kmod-usb-serial`、`kmod-usb-serial-option`、其自动依赖 `kmod-usb-serial-wwan`
- `kmod-usb-acm`、`kmod-usb-wdm`、`umbim`
- QModem、LuCI QModem-next、SMS 工具、DS100/LuCI 板级包、WiFi（mt76/mt7915e/wpad）、基础网络和 LuCI 中文包

## 与 V3 的 manifest 差异

| 项目 | V3 | V4 精简 |
|---|---:|---:|
| manifest 包总数 | 282 | **222** |
| 删除 | - | **60** |
| 新增 | - | **0** |

变更的3个版本：`base-files` 构建标记 → `0~ab8b7c8`；`kernel 6.18.68` 构建标记更新；`luci-i18n-qmodem-next-zh-cn` → `27.002.29413~8decc04`（QModem精简提交版本）。没有新增软件包。

### 删除的软件（60项）

- **明确按要求删除**：`qfirehose`；可选功能 `qmodem-seal`、`ndisc6`。
- **QMI相关（RG200U-CN不用）**：`kmod-qmi_wwan_q`、`kmod-qmi_wwan_f`、`kmod-qmi_wwan_s`、`kmod-usb-net-qmi-wwan`、`uqmi`。
- **Quectel-CM**：`quectel-CM-5G-M`（RG200U-CN 的模式表没有 QMI 拨号路径）。
- **其他厂商/特殊调制解调器驱动**：`kmod-usb-net-huawei-cdc-ncm`、`kmod-usb-serial-qualcomm`。
- **通用USB转串口/网卡/手机/专用设备**：`kmod-usb-serial-ch341/ch348/cp210x/ftdi/pl2303/simple/belkin/sierrawireless`、`kmod-usb-net-asix/asix-ax88179/rtl8150/rtl8152/aqc111/cdc-eem/cdc-subset/lan78xx/mcs7830/pegasus/smsc75xx/smsc95xx/dm9601-ether/ipheth/hso/sierrawireless/sr9700`、对应 `r8152-firmware`。
- **USB HID/外接存储文件系统**：`kmod-usb-hid`及自动依赖`kmod-hid`/`kmod-hid-generic`/`kmod-input-core`；`kmod-usb-storage-uas`、`kmod-usb-storage-extras`；`kmod-fs-vfat/exfat/ntfs3`、相关 NLS/CRC 依赖（`kmod-nls-cp437/iso8859-1/utf8`、`kmod-lib-crc16`、`kmod-fs-exfat`/`ntfs3`/`vfat`）。
- **因此不再被依赖而自动移除的网络PHY/其他依赖**：`kmod-fixed-phy`、`kmod-libphy`、`kmod-mdio-devres`、`kmod-phylink`、`kmod-phy-ax88796b/microchip/smsc`、`kmod-crypto-sha256`、`kmod-net-selftests`、`libsodium`等。

完整保留清单见 `DS100_V4_ImmortalWrt_256m.manifest`；workflow 同时断言禁止清单中的包不能出现在 .config 或 manifest，且 qmodem、LuCI、RG200U必需驱动必须存在。

## 同步修复的 Linux 固件源

`tuqipei/immortalwrt:ds100-firmware @ 883c86f0a8b2e1b9d547f82d571f6f5406f8ad20`：

- DS100 profile 改为上述精简 `DEVICE_PACKAGES`。
- Linux DTS `model` 改为 `Dinstar DS100 V4 256MiB SPI-NAND`。
- Linux DTS WPS 由 `GPIO_ACTIVE_HIGH` 改为 `GPIO_ACTIVE_LOW`，与串口验证的 U-Boot FIP V3 硬件极性一致。

QModem：`tuqipei/QModem:ds100-rg200u-slim @ 8decc04bfd994b05f7d3b10e1e471fa1ce6ea4ca`（新分支；`main` 未动）：裁剪 `qmodem` Makefile 的 QMI/quectel-CM/Huawei NCM/Qualcomm serial/qualcomm 依赖，保留 RG200U-CN 所需接口与 UI/SMS 辅助工具。LuCI `d350e7c5…`、packages `2ae29a3b…` 保持 V3 固定版本。

## V4 产物与 SHA-256

| 文件 | 大小 | SHA-256 |
|---|---:|---|
| `DS100_V4_ImmortalWrt_256m_squashfs-sysupgrade.bin` | 15,145,234 | `0ce7988716b5625660f829e0ad8f647ea01fb8eceb68258ff74c9a8175c2f53a` |
| `DS100_V4_ImmortalWrt_256m_initramfs-kernel.bin` | 14,395,276 | `629617a8c76e0213d9ca5945dfb05a2863e327cbbadb5e7c4ce440058c3e5b6d` |
| `DS100_V4_ImmortalWrt_256m.manifest` | 6,790 | `cdee59240d4650cccdd5be487df3950c15910b30210199a9aed5ee2685f53a34` |
| `DS100_V4_ImmortalWrt_256m_packages.zip` | 245,385 | `e05c49b212c58af8c77927ef1bda329c7fe50a96fad1f99a4fa1d13c41c47011` |
| `DS100_V4_ImmortalWrt_build-log.zip` | 3,220,333 | `3606019f7e19abc0b879f915b4c80aef76d71596f264365d9a09acb7ecabc6bc` |

GitHub Actions firmware artifact ZIP SHA-256：`ef431e6823b83b4ac198fd9027b0e78cfa77cff0ab6d394f5388fffbfe233338`（29,758,595 字节；与 API digest 一致）。

已校验：firmware `sha256sums` 3/3、packages `sha256sums` 6/6 通过；manifest 中 qmodem/luci-app-qmodem-next/DS100/WiFi/ECM/MBIM/RNDIS/NCM/AT口依赖存在；qfirehose、QMI、uqmi、Quectel-CM、qmodem-seal、ndisc6、通用USB网卡/串口及外接存储相关包不存在。V4静态验证和编译成功，**尚未实机测试 RG200U-CN 联网/AT**。

## 使用提醒

- 这是 ImmortalWrt sysupgrade，不是 FIP；仅用于 DS100 256MiB NAND / 230m 布局。刷前备份。
- 建议 `sysupgrade -n DS100_V4_ImmortalWrt_256m_squashfs-sysupgrade.bin` 清配置升级，避免V3旧配置残留。然后实机确认 RG200U-CN 能被 QModem 识别、AT口正常、可选择 ECM/MBIM/RNDIS/NCM 拨号。此次基于 QModem 模式表裁剪，未经实机业务验证；若不识别需要保留相应已删驱动，请按串口/QModem日志再定位。

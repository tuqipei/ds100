# Dinstar DS100 V9 OpenWrt / V9 FanchmWrt / V9 FIP 发布清单

日期：2026-12-28

GitHub Release 下载页：<https://github.com/tuqipei/ds100-openwrt/releases/tag/ds100-v9-20261228>

> **V9 精简：** FIP 删除 `64m` 布局，只保留 `120m`、`230m`；固件删除 `128m`
> profile，只保留 `256m`，sysupgrade 文件名带 `DS100_V9_`。两种固件仍同步维护。

## 配套关系

| 组件 | 版本 | Actions | 源码 |
|---|---|---|---|
| FIP | V9 | [52250885513](https://github.com/tuqipei/ds100-openwrt/actions/runs/52250885513) | `tuqipei/bl-mt798x-dhcpd@15099371764c6092c4439c0b527383aa89270afc` |
| OpenWrt | V9 | [52250889140](https://github.com/tuqipei/ds100-openwrt/actions/runs/52250889140) | `tuqipei/openwrt@6670a393c2472f69e0ff72f2809bcd9430f4182f` |
| FanchmWrt | V9 | [52250892844](https://github.com/tuqipei/ds100-openwrt/actions/runs/52250892844) | `tuqipei/fanchmwrt@699c173f9c9e807511698a0ff1100f79dbf90c8e` |
| 5G Modem | 4.2.35 | 同上 | `tuqipei/luci-app-5gmodem@60b758c310501654afc03f811483fdae7fb9ab2e` |

## 文件与校验

### FIP V9 与配套 BL2

- FIP：`DS100_V9_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-1f42796e244cb690d60a75bdab50a87d.bin`
- FIP 大小：988,968 字节
- FIP MD5：`1f42796e244cb690d60a75bdab50a87d`
- FIP SHA-256：`84602328c548abd83474e5b376c38a57a83aaeb3b652bd92d60a76354fa45cb2`
- BL2：`DS100_V9_bl2-mt7981_ds100_SP2.bin`
- BL2 大小：172,544 字节
- BL2 MD5：`f564a357a6a56263ea470349373d87f5`
- BL2 SHA-256：`eac7b6e7c1c2cf1516003286008a4077c809ba6f2eb070e2c40b37e98320ff11`
- FIP 在 `0x3c0000`；BL2 在 `0x0`。两者必须一起用 UART/bootROM 工具刷入。
- ATF 使用 `_NAND_NMBM=y` 的 NMBM raw-FIP 启动（不扫描 UBI fip 卷）。

### OpenWrt V9

| 文件 | 大小 | SHA-256 |
|---|---|---|
| `DS100_V9_OpenWrt_256m_squashfs-sysupgrade.bin` | 16,507,150 | `cfc44ffefe65d2a96dc9f5ebdfd09d0b634e5481e8cc945e4b6ba846e7bbce0c` |
| `DS100_V9_OpenWrt_256m_initramfs-kernel.bin` | 15,458,012 | `22564bb613a5f15b38200acaee5aac4b6c881c9bb1cadb7c461c64f9286c0da4` |
| `DS100_V9_OpenWrt_256m.manifest` | 8,120 | `f0e7455986af0e39045fd157586535450fbb54d82d0057a58e15a7da52d193cb` |

- sysupgrade 的 MD5：`9e1a26ae54e2340368581d0fe9016b52`。
- 标准 OpenWrt + WiFi 默认开启（CN）+ bdinfo MAC + 5G Modem 4.2.35 +
  `luci-app-ds100`；不含 FanchmWrt 主题及 fwx 系列包。
- 镜像内 `/etc/ds100-release` 为 `DS100_FIRMWARE_VERSION=V9`。

### FanchmWrt V9

| 文件 | 大小 | SHA-256 |
|---|---|---|
| `DS100_V9_FanchmWrt_256m_squashfs-sysupgrade.bin` | 21,115,156 | `04d83c1452038fbb05815df2c4df500817b48606ff032fad8519ecb7b83e6968` |
| `DS100_V9_FanchmWrt_256m_initramfs-kernel.bin` | 19,636,376 | `8ea038c2480994a18c3d72ac3f155bae857db3822f46559a144b37ac58964fff` |
| `DS100_V9_FanchmWrt_256m.manifest` | 13,243 | `60cd311adfa6deeddcb225541b169dc2f7c19b6b340d4828f33f3da12f6fffb1` |

- sysupgrade 的 MD5：`26996b46c6288f723584744a08d6b0a3`。
- 以 FanchmWrt 25.12.7 为底，含主题、`fwxd`、`luci-app-fwx-*` 等软件包；
  WiFi 默认开启（CN）+ bdinfo MAC + 5G Modem 4.2.35 + `luci-app-ds100`。
- 镜像内 `/etc/ds100-release` 为 `DS100_FIRMWARE_VERSION=V9`。

### 完整刷机包

- `DS100_V9_FIP_Firmware_20261228.zip`，73,245,301 字节；
  SHA-256 `230c06624873b8a395eb7e309caac6d4fdd4fa473e41548fbb91a73cceb751c0`
- 包含 FIP、BL2、两种 V9 固件（sysupgrade/initramfs/manifest/packages）、
  bdinfo 和 `README-刷机说明.txt`、`SHA256SUMS.txt`。

## V9 分区与布局

| 分区 | 偏移 | 大小 |
|---|---|---|
| BL2 | 0x0 | 1 MiB |
| u-boot-env | 0x100000 | 512 KiB |
| Factory | 0x180000 | 2 MiB |
| bdinfo | 0x380000 | 256 KiB |
| FIP | 0x3c0000 | 2 MiB |
| ubi | 0x5c0000 | 按布局变化 |

| `/mtd-layout` label | UBI 大小 | 结束位置 | V9 固件 |
|---|---|---|---|
| 120m（默认值） | 0x7800000（120 MiB） | 0x7dc0000 | 当前无 120m profile，未配对 |
| 230m | 0xe600000（230 MiB） | 0xebc0000 | 文件名含 `256m` 的 V9 固件 |

`64m` 布局已从 V9 FIP 中删除；`128m` profile、128m DTS 已从两端源码中删除。
V9 的两种固件都只有 256m profile（内核 UBI 230MiB），**请选择 230m 布局**。
120m/230m 只适用于 256MiB NAND（nmbm0 240MiB）；不要在 128MiB NAND 上使用本包。

## V9 自动化 workflow

- `Build DS100 V9 FIP` → `.github/workflows/build-fip-v9.yml`：`ds100-V9-fip`
- `Build DS100 V9 OpenWrt Firmware` → `.github/workflows/build-firmware-v9-openwrt.yml`：`ds100-V9-openwrt-firmware`
- `Build DS100 V9 FanchmWrt Firmware` → `.github/workflows/build-firmware-v9-fanchmwrt.yml`：`ds100-V9-fanchmwrt-firmware`

原有旧版 workflow 保留。V9 产物文件名均以 `DS100_V9_` 开头。

## bdinfo（未变）

- `DS100_bdinfo_256KiB.bin`，262,144 字节；`0xde00` 的 MAC 为
  `d4:0d:ab:2f:bc:08`；MD5 `9fded7465b77adf510513fd6699b8ea9`；
  SHA-256 `9d9597edbd395da0e7c4d98d8c2da2dbc075d30c4a1bf2c792f4c361b985b261`。
- 写到 bdinfo 分区 `0x380000` / 256 KiB；不影响 Factory。详见
  `bdinfo/README.md`。
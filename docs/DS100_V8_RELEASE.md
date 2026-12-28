# Dinstar DS100 V8 FanchmWrt / V8 FIP 发布清单

日期：2026-12-28

GitHub Release 下载页：<https://github.com/tuqipei/ds100-openwrt/releases/tag/ds100-v8-20261228>

> 2026-12-28 BL2 修正：V8 BL2 之前使用 UBI FIP 卷查找，会报
> `No volume named fip could be found`；现改为 NMBM raw FIP 加载（FIP 0x3c0000）。
> 下面为修正后的新 FIP/BL2，旧 `c4388d6a...` / `6c05485b...` 已作废。

## 配套关系

| 组件 | 版本 | Actions | 源码 |
|---|---|---|---|
| FIP | V8 | [52244199287](https://github.com/tuqipei/ds100-openwrt/actions/runs/52244199287) | `tuqipei/bl-mt798x-dhcpd@d9e1bf7e1586578806400ed441fe8f83116759dc` |
| 固件 | V8 FanchmWrt | [52124689144](https://github.com/tuqipei/ds100-openwrt/actions/runs/52124689144) | `tuqipei/fanchmwrt@fb267df9a36a4673f686bdd7f26027212591ce8e` |
| 5G Modem | 4.2.35 | 同上 | `tuqipei/luci-app-5gmodem@60b758c310501654afc03f811483fdae7fb9ab2e` |

## 文件与校验

### FIP V8

- `fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-5eb58074b7719cd6e5ef11e53e1fdc17.bin`
- 989,128 字节
- MD5 `5eb58074b7719cd6e5ef11e53e1fdc17`
- SHA-256 `30e81f3bbfb2e1f1b502b1a133fd5e164c65175e2ed9ef9bdf7834e40e3cc020`

### 配套 BL2

- `bl2-mt7981_ds100_SP2.bin`
- 172,544 字节
- MD5 `65f93e1ab0fe56fd77941c5cfadc9f3b`
- SHA-256 `11042a26554dcd964e82e9d16ff4df348d19a2a5c7893085dfddb0cc6244ba36`
- FIP 在 `0x3c0000`，旧 BL2 找 `0x380000`；必须和 V8 FIP 一起用 UART
  /bootROM 工具刷入。

### V8 FanchmWrt 固件

| 文件名 | 适用布局 | 大小 | SHA-256 |
|---|---|---|---|
| `openwrt-mediatek-filogic-dinstar_ds100-128m-squashfs-sysupgrade.bin` | 120m | 21,115,156 | `26f4bdda58ffdce4bbadf3c762821eb537ac0cb0543bc4a47cb7a91cee258ce3` |
| `openwrt-mediatek-filogic-dinstar_ds100-256m-squashfs-sysupgrade.bin` | 230m | 21,115,156 | `0fbdddff963a0e923acc861a1e5241d9c381e084957522ab8f7bdd7879c5fb67` |

- initramfs-128m：19,632,892 字节，SHA-256
  `7fffd4dd8093d98da0cf026894328158b79d0ed3768f581bb787d2b4317b6c20`
- 两个 manifest 相同（13,243 字节），SHA-256
  `60cd311adfa6deeddcb225541b169dc2f7c19b6b340d4828f33f3da12f6fffb1`
- 包含 FanchmWrt 25.12.7 主题、`fwxd`、`luci-app-fwx-*` 等 407 个包；
  WiFi 默认开启；bdinfo MAC；5G Modem 4.2.35；luci-app-ds100。

### DS100 bdinfo（TR3000 MAC）

- `DS100_bdinfo_256KiB.bin`
- 262,144 字节（0x40000）
- `0xde00`–`0xde05`：`d4:0d:ab:2f:bc:08`（Cudy TR3000 的 MAC）
- 其余 0xFF
- MD5 `9fded7465b77adf510513fd6699b8ea9`
- SHA-256 `9d9597edbd395da0e7c4d98d8c2da2dbc075d30c4a1bf2c792f4c361b985b261`
- 写入 bdinfo 分区 `0x380000` / 256 KiB；不改 Factory；不需要重刷 FIP/BL2。
- 生成脚本与说明：`bdinfo/make_bdinfo.py`、`bdinfo/README.md`。

## V8 分区与布局

| 分区 | 偏移 | 大小 |
|---|---|---|
| BL2 | 0x0 | 1 MiB |
| u-boot-env | 0x100000 | 512 KiB |
| Factory | 0x180000 | 2 MiB |
| bdinfo | 0x380000 | 256 KiB |
| FIP | 0x3c0000 | 2 MiB |
| ubi | 0x5c0000 | 按布局变化 |

| `/mtd-layout` label | UBI 大小 | 结束位置 | 固件文件名 |
|---|---|---|---|
| 64m | 0x4000000（64 MiB） | 0x45c0000 | 本次未提供 |
| 120m | 0x7800000（120 MiB） | 0x7dc0000 | 文件名含 `128m` 的 V8 固件 |
| 230m | 0xe600000（230 MiB） | 0xebc0000 | 文件名含 `256m` 的 V8 固件 |

120m / 230m 只适用于 256MiB NAND（nmbm0 240MiB）；128MiB NAND 的 nmbm0
只有 120MiB，不能使用这两个布局。V8 布局与旧 V7 FIP 不兼容：FIP 偏移已经从
0x380000 改成 0x3c0000，必须使用 V8 FIP 和配套 BL2。

## 并行固件：OpenWrt V7

OpenWrt 和 FanchmWrt 是两种并行固件，不是新旧替代关系。以后任何更新都要
同步更新两种固件；两者共用相同 V8 FIP/BL2、分区布局和 UBI 起点 `0x5c0000`。

OpenWrt V7（run `52111491948`，`tuqipei/openwrt@ba0602`）：

- 128m 文件名：`433cfb63308edae31729f218a5050afd49a279233d51ea1a7cbd6d7daf498690`
- 256m 文件名：`2fdb49e32b7c1a271f9f3ff60a6966c53a01ed51b9f17edd3c19d0fde8174375`
- 使用标准 OpenWrt 界面和软件包，保留 DS100 的 WiFi、bdinfo MAC、
  5G Modem 4.2.35 和 `luci-app-ds100`。

## 保留的自动化 workflow

- `Build DS100 V8 FIP`：`.github/workflows/build-fip.yml`
- `Build DS100 V7 OpenWrt Firmware`：`.github/workflows/build-firmware-v7.yml`
- `Build DS100 V8 FanchmWrt Firmware`：`.github/workflows/build-firmware-v8.yml`

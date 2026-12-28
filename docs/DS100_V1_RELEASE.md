# Dinstar DS100 V1 OpenWrt / V1 FanchmWrt / V1 FIP 发布清单

日期：2026-12-28

> **2026-12-28 数据更新（未重新构建）：** 构建 workflow 里的 5G 模块已由
> `luci-app-5gmodem` 切换为 QModem `3.4.0_rc3`（`qmodem` +
> `luci-app-qmodem-next`，`tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`）。
> 按用户要求只更新数据，没有重新构建；下面记录的是切换前生成的 V1 发布
> 二进制，仍含 `luci-app-5gmodem 4.2.35`，哈希保持不变。

GitHub Release 下载页：<https://github.com/tuqipei/ds100-openwrt/releases/tag/ds100-v1-20261228>

> 仓库已重新编号为 V1，只保留当前版本；V1 之前的旧版本资料已删除。
> FIP 只保留 `120m`、`230m`；两种固件都只保留 `256m` profile；
> 所有 MAC 地址由 bdinfo 基地址派生。

## 配套关系

| 组件 | Actions | 源码 |
|---|---|---|
| FIP V1 | [52265078590](https://github.com/tuqipei/ds100-openwrt/actions/runs/52265078590) | `tuqipei/bl-mt798x-dhcpd@15099371764c6092c4439c0b527383aa89270afc` |
| OpenWrt V1 | [52266283581](https://github.com/tuqipei/ds100-openwrt/actions/runs/52266283581) | `tuqipei/openwrt@811a18784dd9a193c89a05cc7f1e6d6d0864ba88` |
| FanchmWrt V1 | [52266290482](https://github.com/tuqipei/ds100-openwrt/actions/runs/52266290482) | `tuqipei/fanchmwrt@10b1d5bf8c269a921896b8dc9eabfaa32f797f4b` |
| LuCI V1 | 同 OpenWrt | `tuqipei/luci@1ad0c5e9c63c05e745faee9e79c378d172425c4f` |
| 5G Modem | 同上 | `tuqipei/luci-app-5gmodem@60b758c310501654afc03f811483fdae7fb9ab2e` |

## FIP V1 与 BL2

- FIP：`DS100_V1_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-931f7642e952f2031d283c1a9fa6641f.bin`
- 988,968 字节；MD5 `931f7642e952f2031d283c1a9fa6641f`；SHA-256
  `d51ed6a5081c0c56ea7dde60eef68e7f1a8bbb2e5c9c8d03c3792c031919c3ed`
- BL2：`DS100_V1_bl2-mt7981_ds100_SP2.bin`；172,544 字节；
  MD5 `45425ee5e616aa6851acc0d7de86eb67`；SHA-256
  `0ccccfa825c8a18b87b067f5c062708fa5b8e5aa05d2e2a7e3e446e689cb1d64`
- BL2 → `0x0`；FIP → `0x3c0000`。必须同时用 UART/bootROM 工具刷入。
- ATF 使用 `_NAND_NMBM=y` 的 NMBM raw-FIP 启动。

## 固件 V1

### OpenWrt V1（run 52266283581）

- sysupgrade：`DS100_V1_OpenWrt_256m_squashfs-sysupgrade.bin`，16,507,150 字节；
  SHA-256 `206e51bf6ea7efe052f0f552b8a0227cdb567cba72cb6a0710c765f110e6082f`
- initramfs：15,461,028 字节；SHA-256
  `b1ca2ba619df6c7babdc6962f9aeba493b14aaba0f7cad4391ca6e2f7d654e70`
- manifest：8,120 字节；SHA-256
  `5148bb7202b0184455c3ae670ef0643692724e21f71a49e77ed83e2508d4717d`
- `/etc/ds100-release` 为 `DS100_FIRMWARE_VERSION=V1`。

### FanchmWrt V1（run 52266290482）

- sysupgrade：`DS100_V1_FanchmWrt_256m_squashfs-sysupgrade.bin`，21,115,156 字节；
  SHA-256 `a4db510fc7d4d714d9d27e5a2c48cd0a2d241d9121e88ce87f8b96bf70133c56`
- initramfs：19,633,584 字节；SHA-256
  `8bd2b2981e0aa1df341ff5d2f28216b0f54ecfe908574c8316808ae97aacc0d0`
- manifest：13,243 字节；SHA-256
  `60cd311adfa6deeddcb225541b169dc2f7c19b6b340d4828f33f3da12f6fffb1`
- `/etc/ds100-release` 为 `DS100_FIRMWARE_VERSION=V1`。

### 完整刷机包

- `DS100_V1_FIP_Firmware_20261228.zip`，73,361,927 字节；SHA-256
  `1ae9d7c362b79cd112b385177bab80d3f87386f2cf62848f2539fa7b0a505383`
- 包含 FIP、BL2、两种 V1 固件、bdinfo、`README-刷机说明.txt`、`SHA256SUMS.txt`。

## MAC 全部来自 bdinfo

bdinfo 基地址为 NAND `0xde00`（6 字节）；所有地址都从它派生：

| 接口 | 来源 |
|---|---|
| GMAC0 / label | base（DTS nvmem） |
| GMAC1 | base+1（DTS nvmem） |
| LAN | base+2（02_network） |
| WAN | base+3（02_network） |
| WiFi 2.4G（phy0） | base+4（11_fix_wifi_mac） |
| WiFi 5G（phy1） | base+5（11_fix_wifi_mac） |

不再读取 Factory 的 `0x4`/`0x2a`/`0x24` 获取 MAC。`ds100-info` 和 DS100
页面显示 bdinfo 及上述派生地址。修改 bdinfo `0xde00` 即可统一修改所有 MAC。

## 分区与布局

| 分区 | 偏移 | 大小 |
|---|---|---|
| BL2 | 0x0 | 1 MiB |
| u-boot-env | 0x100000 | 512 KiB |
| Factory | 0x180000 | 2 MiB |
| bdinfo | 0x380000 | 256 KiB |
| FIP | 0x3c0000 | 2 MiB |
| ubi | 0x5c0000 | 按布局变化 |

`/mtd-layout` 只保留 `120m`（默认，0x7800000）和 `230m`（0xe600000）。
V1 固件只有 256m profile（UBI 0x5c0000 + 0xe600000 = 230MiB），请选择 230m。
`120m` 没有可配对的 V1 固件；`128m` 固件不存在。120m/230m 只适用于 256MiB
NAND；不要在 128MiB NAND 上使用本包。

## bdinfo（替换为实际 TR3000 mtd3 文件）

- `bdinfo/TR3000.mtd3.bdinfo.bin`：用户提供的实际 TR3000 mtd3 bdinfo，262,144 字节；
  MD5 `46361fa4e78d8c0846d047f4b017fda2`；
  SHA-256 `24424c1d92aa7f4ef9fa2d36063ecc13982060bdaa7c758ae82f2e1e67b1e690`。
- `bdinfo/DS100_bdinfo_256KiB.bin` 为同内容兼容副本。
- `0xde00` 的 MAC 为 `d4:0d:ab:2f:bc:08`；文件包含 TR3000 其它原始数据，
  不是全 `0xFF` 的合成文件。V1 固件只用 `0xde00` 的 6 字节派生全部 MAC。
- 只更新仓库 bdinfo 数据，没有重新构建固件。

## V1 自动化 workflow

- `Build DS100 V1 FIP` → `.github/workflows/build-fip-v1.yml`
- `Build DS100 V1 OpenWrt Firmware` → `.github/workflows/build-firmware-v1-openwrt.yml`
- `Build DS100 V1 FanchmWrt Firmware` → `.github/workflows/build-firmware-v1-fanchmwrt.yml`

旧版 workflow 已删除。V1 产物文件名都以 `DS100_V1_` 开头。
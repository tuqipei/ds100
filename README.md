# Dinstar DS100 自动化编译仓库（V1）

仓库地址：<https://github.com/tuqipei/ds100-openwrt>

更新记录：[CHANGELOG.md](CHANGELOG.md)

V1 发布清单：[docs/DS100_V1_RELEASE.md](docs/DS100_V1_RELEASE.md)

GitHub Release（固件/FIP/BL2/bdinfo 下载）：<https://github.com/tuqipei/ds100-openwrt/releases/tag/ds100-v1-20261228>

## 当前版本：V1（2026-12-28）

仓库已重新编号为 **V1**，只保留当前版本的文档、参数和 workflow；
V1 之前的旧版本资料已删除。

- **FIP V1**：只保留 `120m`、`230m` 两个 `/mtd-layout`，没有 `64m`。
- **固件 V1**：只保留 `256m` profile；没有 `128m` 固件。
- **两种固件同步维护**：OpenWrt V1 + FanchmWrt V1，不是新旧替代。
- 文件、设备树、`/etc/ds100-release` 和 workflow artifact 均带 V1。
- **所有 MAC 地址从 bdinfo 基地址派生**（offset `0xde00`），不读取 Factory MAC：
  - GMAC0 = base
  - GMAC1 = base + 1
  - LAN = base + 2
  - WAN = base + 3
  - WiFi 2.4G（phy0）= base + 4
  - WiFi 5G（phy1）= base + 5

## 自动化编译

三个手动触发（`workflow_dispatch`）的 V1 workflow：

| workflow | 文件 | 产物 |
|---|---|---|
| Build DS100 V1 FIP | `.github/workflows/build-fip-v1.yml` | `ds100-V1-fip`（V1 FIP + V1 BL2） |
| Build DS100 V1 OpenWrt Firmware | `.github/workflows/build-firmware-v1-openwrt.yml` | `ds100-V1-openwrt-firmware` |
| Build DS100 V1 FanchmWrt Firmware | `.github/workflows/build-firmware-v1-fanchmwrt.yml` | `ds100-V1-fanchmwrt-firmware` |

V1 之前的旧 workflow 已移除。构建产物文件名以 `DS100_V1_` 开头。

### 本仓库内的构建文件

- `.github/workflows/build-fip-v1.yml`
- `.github/workflows/build-firmware-v1-openwrt.yml`
- `.github/workflows/build-firmware-v1-fanchmwrt.yml`
- `files/bl-mt798x-dhcpd/`：当前 U-Boot/ATF 构建改动快照
- `files/openwrt/`、`files/fanchmwrt-ds100/`、`files/luci-app-ds100/`：
  两种 V1 固件及 LuCI 应用改动快照
- `files/README.md`：各快照对应的源码提交
- `bdinfo/`：bdinfo 文件、说明和生成脚本

## V1 FIP 与 BL2

- FIP 文件：`DS100_V1_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-931f7642e952f2031d283c1a9fa6641f.bin`
- FIP 大小：988,968 字节
- FIP MD5：`931f7642e952f2031d283c1a9fa6641f`
- FIP SHA-256：`d51ed6a5081c0c56ea7dde60eef68e7f1a8bbb2e5c9c8d03c3792c031919c3ed`
- FIP Actions：run `52265078590`（成功）
- 配套 BL2：`DS100_V1_bl2-mt7981_ds100_SP2.bin`
  - 172,544 字节
  - MD5 `45425ee5e616aa6851acc0d7de86eb67`
  - SHA-256 `0ccccfa825c8a18b87b067f5c062708fa5b8e5aa05d2e2a7e3e446e689cb1d64`
- U-Boot/ATF 源码：`tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip`，commit
  `15099371764c6092c4439c0b527383aa89270afc`
- ATF 配置：`_NAND_NMBM=y`，`OVERRIDE_FIP_BASE=0x3c0000`，
  `OVERRIDE_FIP_SIZE=0x200000`（NMBM raw FIP，不扫描 UBI fip 卷）。

### 分区表

| 分区 | 偏移 | 大小 |
|---|---|---|
| BL2 | 0x0 | 1 MiB |
| u-boot-env | 0x100000 | 512 KiB |
| Factory | 0x180000 | 2 MiB |
| bdinfo | 0x380000 | 256 KiB（0x40000） |
| FIP | 0x3c0000 | 2 MiB |
| ubi | 0x5c0000 | 按布局变化 |

### `/mtd-layout`

| label | UBI 大小 | UBI 起止 |
|---|---|---|
| `120m`（默认第一项） | `0x7800000`（120 MiB） | 0x5c0000–0x7dc0000 |
| `230m` | `0xe600000`（230 MiB） | 0x5c0000–0xebc0000 |

V1 固件只有 256m profile（内核 UBI 230MiB，0x5c0000–0xebc0000），
请选择 **`230m` 布局**。`120m` 布局仍在 FIP 中，但没有对应的 V1 固件
profile；`128m` 固件已删除，不能在 128MiB NAND 上使用 V1 固件。

## V1 两种固件

OpenWrt 和 FanchmWrt 都只有 256m profile，文件名分别为：

- `DS100_V1_OpenWrt_256m_squashfs-sysupgrade.bin`
- `DS100_V1_FanchmWrt_256m_squashfs-sysupgrade.bin`

两者共同包含：WiFi 首次启动启用（CN）；MAC 全部由 bdinfo 派生；
5G Modem 4.2.35；`luci-app-ds100` 页面（显示 bdinfo 派生出的各 MAC）。

### OpenWrt V1

- Actions：run `52266283581`（成功）
- 源码：`tuqipei/openwrt` 分支 `ds100-firmware`，commit
  `811a18784dd9a193c89a05cc7f1e6d6d0864ba88`
- LuCI feed：`tuqipei/luci` 分支 `master`，commit
  `1ad0c5e9c63c05e745faee9e79c378d172425c4f`
- sysupgrade：16,507,150 字节；SHA-256
  `206e51bf6ea7efe052f0f552b8a0227cdb567cba72cb6a0710c765f110e6082f`
- initramfs：15,461,028 字节；SHA-256
  `b1ca2ba619df6c7babdc6962f9aeba493b14aaba0f7cad4391ca6e2f7d654e70`
- manifest：8,120 字节；SHA-256
  `5148bb7202b0184455c3ae670ef0643692724e21f71a49e77ed83e2508d4717d`
- 标准 OpenWrt + 5G Modem 4.2.35 + `luci-app-ds100`，不含 FanchmWrt
  主题和 fwx 系列软件包。

### FanchmWrt V1

- Actions：run `52266290482`（成功）
- 源码：`tuqipei/fanchmwrt` 分支 `ds100-firmware`，commit
  `10b1d5bf8c269a921896b8dc9eabfaa32f797f4b`
- sysupgrade：21,115,156 字节；SHA-256
  `a4db510fc7d4d714d9d27e5a2c48cd0a2d241d9121e88ce87f8b96bf70133c56`
- initramfs：19,633,584 字节；SHA-256
  `8bd2b2981e0aa1df341ff5d2f28216b0f54ecfe908574c8316808ae97aacc0d0`
- manifest：13,243 字节；SHA-256
  `60cd311adfa6deeddcb225541b169dc2f7c19b6b340d4828f33f3da12f6fffb1`
- 以 FanchmWrt 25.12.7 为底，包含 FanchmWrt 主题、fwxd 及
  `luci-app-fwx-*` 等软件包；`luci-app-ds100` 直接放在 FanchmWrt 源码树中。

## MAC 全部来自 bdinfo

- 基地址：bdinfo 分区 offset `0xde00`（6 字节）。
- DTS：`gmac0` 的 nvmem 为 base，`gmac1` 为 base+1。
- `02_network`：LAN = base+2、WAN = base+3，不再读取 Factory 0x2a/0x24/0x4。
- `11_fix_wifi_mac`：WiFi 2.4G = base+4，WiFi 5G = base+5（phy0/phy1）。
- `ds100-info` 和 DS100 页面同样显示上述所有 bdinfo 派生地址。
- 因此换 bdinfo 的 `0xde00` 基地址即可统一改变 GMAC、LAN、WAN、2.4G、5G MAC。

## 固定源码（V1）

- U-Boot/ATF：`tuqipei/bl-mt798x-dhcpd`，分支 `ds100-fip`，commit
  `15099371764c6092c4439c0b527383aa89270afc`
- OpenWrt：`tuqipei/openwrt`，分支 `ds100-firmware`，commit
  `811a18784dd9a193c89a05cc7f1e6d6d0864ba88`
- FanchmWrt：`tuqipei/fanchmwrt`，分支 `ds100-firmware`，commit
  `10b1d5bf8c269a921896b8dc9eabfaa32f797f4b`
- LuCI：`tuqipei/luci`，分支 `master`，commit
  `1ad0c5e9c63c05e745faee9e79c378d172425c4f`
- luci-app-5gmodem：`tuqipei/luci-app-5gmodem`，commit
  `60b758c310501654afc03f811483fdae7fb9ab2e`

## DS100 bdinfo 文件

- [bdinfo/DS100_bdinfo_256KiB.bin](bdinfo/DS100_bdinfo_256KiB.bin)
- 262,144 字节（0x40000）；`0xde00` 的 MAC 为 `d4:0d:ab:2f:bc:08`（TR3000）
- MD5 `9fded7465b77adf510513fd6699b8ea9`
- SHA-256 `9d9597edbd395da0e7c4d98d8c2da2dbc075d30c4a1bf2c792f4c361b985b261`
- 写入 bdinfo 分区 `0x380000` / 256 KiB；不需要重刷 FIP/BL2 或固件
- 生成脚本与说明：[bdinfo/README.md](bdinfo/README.md)、
  [bdinfo/make_bdinfo.py](bdinfo/make_bdinfo.py)

## 注意

- 用 UART/bootROM 工具把 V1 BL2 写到 `0x0`，V1 FIP 写到 `0x3c0000`。
- 旧 U-Boot 网页升级按旧偏移写 0x380000，不能用于迁移到当前布局。
- 只能使用 V1 配套的 FIP/BL2 和 256m V1 固件；不要与旧版本文件混用。

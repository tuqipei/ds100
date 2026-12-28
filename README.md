# Dinstar DS100 自动化编译仓库（V8 FIP / V7 OpenWrt / V8 FanchmWrt）

仓库地址：<https://github.com/tuqipei/ds100-openwrt>

更新记录：[docs/DS100_FIP_更新记录.md](docs/DS100_FIP_更新记录.md)

V8 发布清单：[docs/DS100_V8_RELEASE.md](docs/DS100_V8_RELEASE.md)

GitHub Release（固件/FIP/BL2/bdinfo 下载）：<https://github.com/tuqipei/ds100-openwrt/releases/tag/ds100-v8-20261228>

## 自动化编译（保留）

仓库保留三个手动触发的 workflow（Actions → `workflow_dispatch`）：

| workflow | 文件 | 产物 |
|---|---|---|
| Build DS100 V8 FIP | `.github/workflows/build-fip.yml` | V8 FIP + 配套 BL2 |
| Build DS100 V7 OpenWrt Firmware | `.github/workflows/build-firmware-v7.yml` | OpenWrt V7 固件（`tuqipei/openwrt@ba0602`） |
| Build DS100 V8 FanchmWrt Firmware | `.github/workflows/build-firmware-v8.yml` | FanchmWrt V8 固件（`tuqipei/fanchmwrt@fb267`） |

**OpenWrt 和 FanchmWrt 是两种并行维护的固件，不是新旧替代关系：**
OpenWrt 对应 V7 固件，FanchmWrt 对应 V8 固件。以后任何底层更新（内核、驱动、
WiFi、5G、bdinfo 等）都必须同步更新两种固件，并分别运行对应的 workflow。

源码：`tuqipei/openwrt`（OpenWrt V7）、`tuqipei/fanchmwrt`（FanchmWrt V8）、
`tuqipei/bl-mt798x-dhcpd`、`tuqipei/luci-app-5gmodem`。

## DS100 bdinfo 文件

- 文件：[bdinfo/DS100_bdinfo_256KiB.bin](bdinfo/DS100_bdinfo_256KiB.bin)
- 大小 262,144 字节（0x40000）；`0xde00` 起 6 字节 MAC：
  `d4:0d:ab:2f:bc:08`（按要求使用 TR3000 的 MAC），其余全部 `0xFF`
- MD5 `9fded7465b77adf510513fd6699b8ea9`
- SHA-256 `9d9597edbd395da0e7c4d98d8c2da2dbc075d30c4a1bf2c792f4c361b985b261`
- 写入 bdinfo 分区（NAND 绝对偏移 `0x380000`，256 KiB）；不改 Factory，
  不需要重刷 FIP/BL2 或固件
- 本文件以 TR3000 MAC 制作，未保留 Cudy 的其它二进制数据，是 DS100 使用的
  最小 bdinfo。详见
  [bdinfo/README.md](bdinfo/README.md)，生成脚本
  [bdinfo/make_bdinfo.py](bdinfo/make_bdinfo.py)

## 当前 FIP：V8（2026-12-28 BL2 修正版）

> 2026-12-28 重新构建：BL2 此前误用了 UBI FIP 卷查找，会在启动时出现
> `UBI error: No volume named fip could be found`。现在 ATF 配置改为
> `_NAND_NMBM=y`，BL2 从 NMBM 管理的 raw NAND 直接读取 FIP（0x3c0000）。
> 旧版 V8 FIP/BL2（MD5 `c4388d6a...` / `6c05485b...`）已作废，必须换用下面的
> 新 FIP 和新 BL2。

- 文件：`fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-5eb58074b7719cd6e5ef11e53e1fdc17.bin`
- 大小：989,128 字节
- MD5：`5eb58074b7719cd6e5ef11e53e1fdc17`
- SHA-256：`30e81f3bbfb2e1f1b502b1a133fd5e164c65175e2ed9ef9bdf7834e40e3cc020`
- GitHub Actions：https://github.com/tuqipei/ds100-openwrt/actions/runs/52244199287
- U-Boot 源码提交：`d9e1bf7e1586578806400ed441fe8f83116759dc`
- 配套 BL2（**必须一起刷**）：`bl2-mt7981_ds100_SP2.bin`
  - 大小 172,544 字节，MD5 `65f93e1ab0fe56fd77941c5cfadc9f3b`
  - SHA-256 `11042a26554dcd964e82e9d16ff4df348d19a2a5c7893085dfddb0cc6244ba36`
- 构建配方：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`

### 分区表（内核标签）

| 分区 | 偏移 | 大小 |
|---|---|---|
| BL2 | 0x0 | 1 MiB |
| u-boot-env | 0x100000 | 512 KiB |
| **Factory** | 0x180000 | **2 MiB** |
| **bdinfo** | **0x380000** | **256 KiB（0x40000）** |
| **FIP** | **0x3c0000** | 2 MiB |
| **ubi** | **0x5c0000** | 按布局变化 |

### 三套 `/mtd-layout`

| label | UBI 大小 | UBI 起止 |
|---|---|---|
| 64m | `0x4000000`（64 MiB） | 0x5c0000–0x45c0000 |
| 120m | `0x7800000`（120 MiB） | 0x5c0000–0x7dc0000 |
| 230m | `0xe600000`（230 MiB） | 0x5c0000–0xebc0000 |

### V8 FIP 内容

- 分区顺序改为 `Factory 2MiB -> bdinfo 256KiB -> FIP 2MiB -> ubi`；
  bdinfo 位于 0x380000，FIP 移到 0x3c0000，UBI 起点移到 0x5c0000。
- DS100 ATF 配置启用 `OVERRIDE_FIP_BASE=0x3c0000` 和
  `OVERRIDE_FIP_SIZE=0x200000`，重编了 BL2（FIP 偏移改变，必须与 V8 FIP
  一起刷入）。
- 三套 `/mtd-layout`：`64m`、`120m`、`230m`，UBI 容量分别为
  `0x4000000`、`0x7800000`、`0xe600000`；默认第一项 64m。
- 升级完成后不自动重启；`mtd_layout` 缺失时回退到第一项（64m）；
  保存布局时保留/重新生成 `mtdids`/`mtdparts`。
- 保留 SP2 / ATF 20260123、`TELNETD=1`、2.5G 链路、UART0/SPI0 时钟等修复。

> 因为 FIP 偏移从 0x380000 改到了 0x3c0000，**旧 BL2 无法引导 V8 FIP**。
> 请通过 UART/bootROM 工具先把新 BL2 写到 0x0（1MiB），把 V8 FIP 写到
> 0x3c0000（2MiB）。旧 U-Boot 网页升级仍按旧分区写入 0x380000，不能用来
> 迁移到 V8 布局。

> 120m / 230m 布局只适用于 256MiB NAND（nmbm0 240MiB）；本包没有 64m
> 布局对应的固件 profile。

## 历史 V7 FIP（旧布局，仅归档）

- 文件：[legacy/v7-fip/...md5-81e0cc3c69339a8a82b934c03bf619f0.bin](legacy/v7-fip/fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-81e0cc3c69339a8a82b934c03bf619f0.bin)
- 989,128 字节；MD5 `81e0cc3c69339a8a82b934c03bf619f0`；
  SHA-256 `57b535f5a9412d4f5d852c084b56d1107b59607564bd41fbf39d06b0596f4474`
- 构建 run `52073729337`；U-Boot/ATF commit
  `3770969b4a01c6046aa33760f9abee46e4aca445`
- 旧布局：factory 0x180000/1792KiB，bdinfo 0x340000/256KiB，
  FIP 0x380000/2MiB，ubi 0x580000 起；布局 64m/122m/230m。

> **这是旧的 V7 FIP，不是当前 V7 OpenWrt 固件或 V8 FanchmWrt 固件用的 FIP。**
> 当前两种固件都使用 V8 FIP（FIP 0x3c0000、UBI 0x5c0000）。
> 旧 V7 FIP 只适用于旧布局固件（如旧 V5 固件），并需要 FIP base=0x380000
> 的旧 BL2；当前 V8 BL2 不能引导它。本归档只含 FIP，不含旧 BL2。详见
> [legacy/v7-fip/README.txt](legacy/v7-fip/README.txt)。

## 两种固件

OpenWrt 和 FanchmWrt 并行维护，以后更新两种固件。两者共用 V8 FIP、BL2 和
分区布局；配对关系相同：120m 布局配 128m 文件名固件（内核 UBI 120MiB，
0x5c0000–0x7dc0000），230m 布局配 256m 文件名固件（内核 UBI 230MiB，
0x5c0000–0xebc0000）。

两者共同包含：Factory 2MiB、bdinfo 0x380000/0x40000、FIP 0x3c0000、
ubi 0x5c0000 的内核分区；bdinfo MAC 优先，无效回退 Factory 0x4；
`/etc/uci-defaults/60-ds100-wireless` 首次启动启用 WiFi（CN）；5G Modem
4.2.35；`luci-app-ds100` 页面。

### OpenWrt V7

- GitHub Actions：https://github.com/tuqipei/ds100-openwrt/actions/runs/52111491948
- 源码：`tuqipei/openwrt` 分支 `ds100-firmware`，commit
  `ba0602bb82bd3fbaad6458b5b2cc94d2cbdc834f`
- 文件名与哈希（两个 sysupgrade 都 16,507,150 字节）：
  - 128m：`433cfb63308edae31729f218a5050afd49a279233d51ea1a7cbd6d7daf498690`
  - 256m：`2fdb49e32b7c1a271f9f3ff60a6966c53a01ed51b9f17edd3c19d0fde8174375`
- 标准 OpenWrt + 5G Modem 4.2.35 + `luci-app-ds100`，不含 FanchmWrt 主题和
  fwx 系列软件包。

### FanchmWrt V8

- GitHub Actions：https://github.com/tuqipei/ds100-openwrt/actions/runs/52124689144
- 源码：`tuqipei/fanchmwrt` 分支 `ds100-firmware`，commit
  `fb267df9a36a4673f686bdd7f26027212591ce8e`
- 文件名与哈希（两个 sysupgrade 都 21,115,156 字节）：
  - 128m：`26f4bdda58ffdce4bbadf3c762821eb537ac0cb0543bc4a47cb7a91cee258ce3`
  - 256m：`0fbdddff963a0e923acc861a1e5241d9c381e084957522ab8f7bdd7879c5fb67`
- 以 FanchmWrt 25.12.7 为底，包含 FanchmWrt 主题、fwxd 及 luci-app-fwx-* 等
  407 个软件包；`luci-app-ds100` 直接放在 FanchmWrt 源码树中。

## 固定源码

- U-Boot/ATF：`tuqipei/bl-mt798x-dhcpd`，分支 `ds100-fip`，commit
  `d9e1bf7e1586578806400ed441fe8f83116759dc`
- FanchmWrt：`tuqipei/fanchmwrt`，分支 `ds100-firmware`，commit
  `fb267df9a36a4673f686bdd7f26027212591ce8e`
- OpenWrt V7 源码：`tuqipei/openwrt`，分支 `ds100-firmware`，commit
  `ba0602bb82bd3fbaad6458b5b2cc94d2cbdc834f`
- FanchmWrt 所用 LuCI 是 feeds 固定提交
  `4574ce50db23612dffab7edd4ea2c3ac4bdc72c6` + `feeds_patches/luci`
  （`luci-app-ds100` 已放进 FanchmWrt 源码树）
- luci-app-5gmodem：`tuqipei/luci-app-5gmodem`，commit
  `60b758c310501654afc03f811483fdae7fb9ab2e`

## 注意

- 三个 workflow 均为手动触发，按上表运行对应构建；V7 / V8 固件共用 V8 FIP
  和配套 BL2（FIP 偏移 0x3c0000，UBI 起点 0x5c0000）。
- **同步更新规则：OpenWrt 和 FanchmWrt 是两种固件。以后任何更新都要同时
  更新两种固件（分别更新 `tuqipei/openwrt` 和 `tuqipei/fanchmwrt` 的
  `ds100-firmware` 分支，并分别触发两个 firmware workflow）。**
- 更新 U-Boot/ATF 源码时，提交到 `tuqipei/bl-mt798x-dhcpd` 的
  `ds100-fip` 分支，再把新 commit 写入 `build-fip.yml` 的 `BL_REF`。
- 旧 BL2/FIP 不要用于当前固件；V7 FIP 旧文件仅作历史归档保留在
  `legacy/v7-fip/`。

# Dinstar DS100 自动化编译仓库（V9）

仓库地址：<https://github.com/tuqipei/ds100-openwrt>

更新记录：[CHANGELOG.md](CHANGELOG.md)

V9 发布清单：[docs/DS100_V9_RELEASE.md](docs/DS100_V9_RELEASE.md)

GitHub Release（固件/FIP/BL2/bdinfo 下载）：<https://github.com/tuqipei/ds100-openwrt/releases/tag/ds100-v9-20261228>

## 当前版本：V9（2026-12-28）

- **V9 FIP**：只保留 `120m`、`230m` 两个 `/mtd-layout`，删除 `64m`。
- **V9 固件**：只保留 `256m` profile，删除 `128m` profile 和 128m DTS。
- 文件名带版本：
  - FIP：`DS100_V9_fip-...md5-1f42796e244cb690d60a75bdab50a87d.bin`
  - BL2：`DS100_V9_bl2-mt7981_ds100_SP2.bin`
  - OpenWrt：`DS100_V9_OpenWrt_256m_squashfs-sysupgrade.bin`
  - FanchmWrt：`DS100_V9_FanchmWrt_256m_squashfs-sysupgrade.bin`
- **两种固件仍同步维护**：OpenWrt V9 和 FanchmWrt V9 都是当前版本，
  不是新旧替代。

## 自动化编译

### 当前 V9（手动触发 workflow_dispatch）

| workflow | 文件 | 产物 |
|---|---|---|
| Build DS100 V9 FIP | `.github/workflows/build-fip-v9.yml` | `ds100-V9-fip`（V9 FIP + V9 BL2） |
| Build DS100 V9 OpenWrt Firmware | `.github/workflows/build-firmware-v9-openwrt.yml` | `ds100-V9-openwrt-firmware`（仅 256m） |
| Build DS100 V9 FanchmWrt Firmware | `.github/workflows/build-firmware-v9-fanchmwrt.yml` | `ds100-V9-fanchmwrt-firmware`（仅 256m） |

### 保留的旧版 workflow

手动触发的旧版 workflow 仍保留，固定到原来的源码 commit，不随 V9 更改：

- Build DS100 V8 FIP：`.github/workflows/build-fip-v8.yml`（V8 FIP + BL2）
- Build DS100 V8 OpenWrt Firmware：`.github/workflows/build-OpenWrt-v8.yml`
- Build DS100 V8 FanchmWrt：`.github/workflows/build-FanchmWrt-v8.yml`

以后任何底层更新（内核、驱动、WiFi、5G、bdinfo 等）仍要同时更新
`tuqipei/openwrt` 和 `tuqipei/fanchmwrt` 的 `ds100-firmware` 分支，
并分别运行两个 firmware workflow。

## 当前 V9 FIP 与 BL2

- FIP 文件：`DS100_V9_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-1f42796e244cb690d60a75bdab50a87d.bin`
- FIP 大小：988,968 字节
- FIP MD5：`1f42796e244cb690d60a75bdab50a87d`
- FIP SHA-256：`84602328c548abd83474e5b376c38a57a83aaeb3b652bd92d60a76354fa45cb2`
- FIP Actions：https://github.com/tuqipei/ds100-openwrt/actions/runs/52250885513
- U-Boot/ATF 源码：`tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip`，
  commit `15099371764c6092c4439c0b527383aa89270afc`
- 配套 BL2（必须一起刷）：`DS100_V9_bl2-mt7981_ds100_SP2.bin`
  - 大小 172,544 字节
  - MD5 `f564a357a6a56263ea470349373d87f5`
  - SHA-256 `eac7b6e7c1c2cf1516003286008a4077c809ba6f2eb070e2c40b37e98320ff11`
- 构建配方：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`
- ATF 配置：`_NAND_NMBM=y`，`OVERRIDE_FIP_BASE=0x3c0000`，
  `OVERRIDE_FIP_SIZE=0x200000`（NMBM raw FIP，不扫描 UBI fip 卷）。

### 分区表（内核标签）

| 分区 | 偏移 | 大小 |
|---|---|---|
| BL2 | 0x0 | 1 MiB |
| u-boot-env | 0x100000 | 512 KiB |
| Factory | 0x180000 | 2 MiB |
| bdinfo | 0x380000 | 256 KiB（0x40000） |
| FIP | 0x3c0000 | 2 MiB |
| ubi | 0x5c0000 | 按布局变化 |

### V9 `/mtd-layout`（两套）

| label | UBI 大小 | UBI 起止 |
|---|---|---|
| `120m`（默认第一项） | `0x7800000`（120 MiB） | 0x5c0000–0x7dc0000 |
| `230m` | `0xe600000`（230 MiB） | 0x5c0000–0xebc0000 |

- `64m` 已删除；`120m`/`230m` 只适用于 256MiB NAND（nmbm0 240MiB）。
- **V9 固件只有 256m profile**（内核 UBI 230MiB，0x5c0000–0xebc0000），
  所以 V9 固件请配 **`230m` 布局**。
- `120m` 布局仍在 FIP 中，但当前没有 V9 120m 固件 profile；`128m` 文件名
  固件已经按要求删除，不要在 128MiB NAND 上使用 V9 固件。

### V9 FIP 内容

- 在 V8 FIP 布局基础上删除 `64m` 布局（U-Boot DTS 只保留 120m/230m），
  默认第一项从 64m 变为 120m。
- 其余保持：`Factory 2MiB -> bdinfo 256KiB -> FIP 2MiB -> ubi`；
  bdinfo 0x380000、FIP 0x3c0000、UBI 起点 0x5c0000。
- 升级完成后不自动重启；`mtd_layout` 缺失时回退第一项（现在是 120m）；
  保存布局时保留/重新生成 `mtdids`/`mtdparts`。
- 保留 SP2 / ATF 20260123、`TELNETD=1`、2.5G 链路、UART0/SPI0 时钟等修复。

> 必须同时刷 V9 BL2 到 `0x0` 和 V9 FIP 到 `0x3c0000`。旧 U-Boot 网页升级
> 按旧偏移写 0x380000，不能用来迁移到当前布局。

## 当前 V9 两种固件

两者共同包含：Factory 2MiB、bdinfo 0x380000/0x40000、FIP 0x3c0000、
ubi 0x5c0000 的内核分区；bdinfo MAC 优先，无效回退 Factory 0x4；
`/etc/uci-defaults/60-ds100-wireless` 首次启动启用 WiFi（CN）；5G Modem
4.2.35；`luci-app-ds100` 页面。两者都只有 256m sysupgrade。

### OpenWrt V9

- Actions：https://github.com/tuqipei/ds100-openwrt/actions/runs/52250889140
- 源码：`tuqipei/openwrt` 分支 `ds100-firmware`，commit
  `6670a393c2472f69e0ff72f2809bcd9430f4182f`
- sysupgrade：`DS100_V9_OpenWrt_256m_squashfs-sysupgrade.bin`
  - 16,507,150 字节
  - SHA-256 `cfc44ffefe65d2a96dc9f5ebdfd09d0b634e5481e8cc945e4b6ba846e7bbce0c`
- initramfs：15,458,012 字节；SHA-256
  `22564bb613a5f15b38200acaee5aac4b6c881c9bb1cadb7c461c64f9286c0da4`
- manifest：8,120 字节；SHA-256
  `f0e7455986af0e39045fd157586535450fbb54d82d0057a58e15a7da52d193cb`
- 标准 OpenWrt + 5G Modem 4.2.35 + `luci-app-ds100`，不含 FanchmWrt
  主题和 fwx 系列软件包。

### FanchmWrt V9

- Actions：https://github.com/tuqipei/ds100-openwrt/actions/runs/52250892844
- 源码：`tuqipei/fanchmwrt` 分支 `ds100-firmware`，commit
  `699c173f9c9e807511698a0ff1100f79dbf90c8e`
- sysupgrade：`DS100_V9_FanchmWrt_256m_squashfs-sysupgrade.bin`
  - 21,115,156 字节
  - SHA-256 `04d83c1452038fbb05815df2c4df500817b48606ff032fad8519ecb7b83e6968`
- initramfs：19,636,376 字节；SHA-256
  `8ea038c2480994a18c3d72ac3f155bae857db3822f46559a144b37ac58964fff`
- manifest：13,243 字节；SHA-256
  `60cd311adfa6deeddcb225541b169dc2f7c19b6b340d4828f33f3da12f6fffb1`
- 以 FanchmWrt 25.12.7 为底，包含 FanchmWrt 主题、fwxd 及 `luci-app-fwx-*`
  等软件包；`luci-app-ds100` 直接放在 FanchmWrt 源码树中。

## 固定源码（V9）

- U-Boot/ATF：`tuqipei/bl-mt798x-dhcpd`，分支 `ds100-fip`，commit
  `15099371764c6092c4439c0b527383aa89270afc`
- OpenWrt V9：`tuqipei/openwrt`，分支 `ds100-firmware`，commit
  `6670a393c2472f69e0ff72f2809bcd9430f4182f`
- FanchmWrt V9：`tuqipei/fanchmwrt`，分支 `ds100-firmware`，commit
  `699c173f9c9e807511698a0ff1100f79dbf90c8e`
- FanchmWrt 所用 LuCI 是 feeds 固定提交
  `4574ce50db23612dffab7edd4ea2c3ac4bdc72c6` + `feeds_patches/luci`
  （`luci-app-ds100` 已放进 FanchmWrt 源码树）
- luci-app-5gmodem：`tuqipei/luci-app-5gmodem`，commit
  `60b758c310501654afc03f811483fdae7fb9ab2e`

## DS100 bdinfo 文件

- 文件：[bdinfo/DS100_bdinfo_256KiB.bin](bdinfo/DS100_bdinfo_256KiB.bin)
- 大小 262,144 字节（0x40000）；`0xde00` 起 6 字节 MAC：
  `d4:0d:ab:2f:bc:08`（按要求使用 TR3000 的 MAC），其余全部 `0xFF`
- MD5 `9fded7465b77adf510513fd6699b8ea9`
- SHA-256 `9d9597edbd395da0e7c4d98d8c2da2dbc075d30c4a1bf2c792f4c361b985b261`
- 写入 bdinfo 分区（NAND 绝对偏移 `0x380000`，256 KiB）；不改 Factory，
  不需要重刷 FIP/BL2 或固件
- 本文件以 TR3000 MAC 制作，未保留 Cudy 的其它二进制数据，是 DS100 使用的
  最小 bdinfo。详见 [bdinfo/README.md](bdinfo/README.md)，生成脚本
  [bdinfo/make_bdinfo.py](bdinfo/make_bdinfo.py)

## 注意

- V9 三个 workflow 均为手动触发；V9 两种固件共用 V9 FIP 和 V9 BL2。
- 命名规则：V9 产物以 `DS100_V9_` 开头；artifact 名为 `ds100-V9-fip`、
  `ds100-V9-openwrt-firmware`、`ds100-V9-fanchmwrt-firmware`。
- 旧 BL2/FIP 不要与 V9 混用；更早的 V7 FIP 归档已从仓库移除。
- 后续改动 U-Boot/ATF 时，提交到 `tuqipei/bl-mt798x-dhcpd` 的 `ds100-fip`
  分支，再把新 commit 写入对应的 `BL_REF`。
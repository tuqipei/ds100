# Dinstar DS100 FIP 自动编译仓库（V7）

仓库地址：<https://github.com/tuqipei/ds100-openwrt>

更新记录：[docs/DS100_FIP_更新记录.md](docs/DS100_FIP_更新记录.md)

> **只编译 FIP。** 本仓库默认只保留 `build-fip.yml`，固件 workflow 已删除。
> 本轮为加入 `bdinfo` 分区并生成 V5 固件，曾临时恢复固件 workflow 一次；
> V5 固件构建完成后已再次删除。
> `tuqipei/openwrt` 与 `tuqipei/bl-mt798x-dhcpd` 只作为源码仓库，
> 旧的 DS100 自动编译 workflow 均已禁用。

## 当前 FIP：V7

- 文件：`fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-81e0cc3c69339a8a82b934c03bf619f0.bin`
- 大小：989,128 字节
- MD5：`81e0cc3c69339a8a82b934c03bf619f0`
- SHA-256：`57b535f5a9412d4f5d852c084b56d1107b59607564bd41fbf39d06b0596f4474`
- GitHub Actions：https://github.com/tuqipei/ds100-openwrt/actions/runs/52073729337
- U-Boot 源码提交：`3770969b4a01c6046aa33760f9abee46e4aca445`
- 构建配方：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`

### 固定分区（三套布局共用）

| 分区 | 偏移 | 大小 |
|---|---|---|
| bl2 | 0x0 | 1 MiB |
| u-boot-env | 0x100000 | 512 KiB |
| factory | 0x180000 | 1.75 MiB（0x1c0000） |
| bdinfo | 0x340000 | **256 KiB（0x40000）** |
| fip | 0x380000 | 2 MiB |
| ubi | 0x580000 | 按布局变化 |

### 三套布局

| label | UBI 大小 | UBI 结束位置 |
|---|---|---|
| 64m | `0x4000000`（64 MiB） | 0x4580000 |
| 122m | `0x7a00000`（122 MiB） | 0x7f80000 |
| 230m | `0xe600000`（230 MiB） | 0xeb80000 |

### V7 FIP 内容

- 添加 256 KiB `bdinfo` 分区：factory 从 2 MiB 缩为 1.75 MiB，
  `bdinfo` 占 0x340000–0x380000；FIP 仍在 0x380000，不改 BL2/FIP 偏移。
- 三套 `/mtd-layout`：`64m`、`122m`、`230m`，UBI 容量分别为
  `0x4000000`、`0x7a00000`、`0xe600000`，默认第一项 64m。
- 升级完成后不自动重启，返回 failsafe 并提示手动重启；
  `setenv failsafe_auto_reboot 1` 可恢复自动重启。
- `mtd_layout` 为空或 label 不存在时回退到第一个布局节点（64m），
  不再出现零分区及 `MTD partition 'fip' not found`（code 19）。
- 保存布局时保留并重新生成 `mtdids`/`mtdparts`。
- SP2 / ATF 20260123、`TELNETD=1`；保留此前 2500base-x / 2.5G 链路、
  UART0/SPI0 时钟、`topmisc` / `mediatek,infracfg`、`mediatek,hwver`、
  GPT timer 等修复。

## 当前固件：V5

本次 V5 固件已构建完成：

- GitHub Actions：https://github.com/tuqipei/ds100-openwrt/actions/runs/52079127608
- OpenWrt 源码提交：`d68972be996ded72cbae684767c2e1278f9cb62b`
- 两个 sysupgrade 均 16,496,910 字节：
  - 128m：`openwrt-mediatek-filogic-dinstar_ds100-128m-squashfs-sysupgrade.bin`
    SHA-256 `8b7c8bd229de451ad40e31ca7a25306264e885bb22ca400217e1d29af634420e`
  - 256m：`openwrt-mediatek-filogic-dinstar_ds100-256m-squashfs-sysupgrade.bin`
    SHA-256 `4336b53272f0e85a07d1b0064644e32b27793240c3ac52aaaa7a05ef6c0d01e3`
- V5 的 128m profile 内核 DTS `ubi` = `0x580000` 起、`0x7a00000`（122 MiB），
  与 `122m` 布局匹配。
- V5 的 256m profile 内核 DTS `ubi` = `0x580000` 起、`0xe600000`（230 MiB），
  与 `230m` 布局匹配。
- 两个 profile 都包含 `factory` 1.75 MiB + `bdinfo` 256 KiB 的分区表。
- 注意：122m / 230m 布局只能用于 256 MiB NAND（nmbm0 240 MiB）。128 MiB
  NAND 的 nmbm0 只有 120 MiB，放不下 122 MiB 的 UBI。本次没有编译 64m
  布局对应的固件 profile。

## 用法

1. 在 GitHub Actions 页面选择 **Build DS100 V7 FIP** → **Run workflow**。
2. 完成后下载 artifact `ds100-V7-fip`。
3. 将 FIP 写入 FIP 分区（0x380000 偏移）。

该 workflow 只支持 `workflow_dispatch` 手动触发，push 不会自动编译。
构建在 `ubuntu-22.04` 上运行，约 1～2 分钟。

布局与固件要成对：`122m` 布局配 128m profile 的 V5 固件，
`230m` 布局配 256m profile 的 V5 固件（均在 256 MiB NAND 上使用）。
`64m` 布局本次没有对应固件；不要与 122m/230m 固件跨口径混用。

## 固定源码

- U-Boot/ATF：`tuqipei/bl-mt798x-dhcpd`，分支 `ds100-fip`，commit
  `3770969b4a01c6046aa33760f9abee46e4aca445`
  （tag `ds100-v7-256kbdinfo-64-122-230`）
- OpenWrt：`tuqipei/openwrt`，分支 `ds100-firmware`，commit
  `d68972be996ded72cbae684767c2e1278f9cb62b`
  （tag `ds100-v5-bdinfo-256k-ubi122-230`）
- luci-app-5gmodem：`235e183f0d953cac18ba102b683196f86e7c657f`

OpenWrt 仅用于本轮 V5 固件构建及 files/patches 留档；仓库日常仍以 FIP 为主。

## 注意

- 以后只更新 U-Boot 源码并提交到 `tuqipei/bl-mt798x-dhcpd` 的
  `ds100-fip` 分支，再把新的 commit 写入 `build-fip.yml` 的 `BL_REF`，
  手动运行 FIP workflow。
- 不要恢复固件 workflow，除非再次明确需要重新编译固件。
- 旧的 FIP 不要继续使用。

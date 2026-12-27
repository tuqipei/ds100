# Dinstar DS100 FIP 自动编译仓库（V6）

仓库地址：<https://github.com/tuqipei/ds100-openwrt>

更新记录：
[docs/DS100_FIP_更新记录.md](docs/DS100_FIP_更新记录.md)

> **只编译 FIP。** 从 2026-12-27 起，本仓库不再生成固件：
> 固件 workflow 已删除，只保留 `build-fip.yml`。
> `tuqipei/openwrt` 与 `tuqipei/bl-mt798x-dhcpd` 只作为源码仓库，
> 它们原来的 DS100 自动编译 workflow 已手动禁用。

## 当前 FIP：V6

- GitHub Actions 构建文件：
  `fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-a0439ea7c116c60371a8c4f797023d04.bin`
- 大小：989,080 字节
- MD5：`a0439ea7c116c60371a8c4f797023d04`
- SHA-256：`d213f6d018e6d9a98e2463f7543cb617731315b1beb89bf6b60430e19d894c6e`
- GitHub Actions：https://github.com/tuqipei/ds100-openwrt/actions/runs/52061441348
- artifact：`ds100-V6-fip`
- U-Boot 源码提交：`0b4f655842f04a484d2fdb3442b05f94ad8b1137`
- 构建配方：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`
- 组件：ATF 20260123（SP2）+ U-Boot uboot-mtk-20250711（2025.07.0-Mediatek）

Doubao 线程另外在本地用相同源码构建过一版 V6：
989,080 字节，MD5 `9ea7a6d426ef24ba0324644b517647aa`，
SHA-256 `5f88248978b0bcf3e6b7c0888af9aacc5ba551ec9be1694bc7a6e41664bee28a`。
两版只有构建环境/时间差异导致哈希不同，布局和代码相同。

### V6 FIP 内容

- 三套 `/mtd-layout`，默认第一套为 `64m`：
  - `64m`：`ubi` = `0x4000000`（0x580000–0x4580000）
  - `128m`：`ubi` = `0x7280000`（0x580000–0x7800000）
  - `256m`：`ubi` = `0xea80000`（0x580000–0xf000000）
- 升级完成后**不自动重启**：停回 failsafe 并提示手动重启。
  如要恢复自动重启：`setenv failsafe_auto_reboot 1` 后保存。
- `mtd_layout` 为空或指向不存在的布局 label 时，回退到第一个布局节点
  （`64m`），不再出现零分区及 `MTD partition 'fip' not found` (code 19)。
- 保存布局时保留并重新生成 `mtdids`/`mtdparts`。
- `SP2` / ATF 20260123、`TELNETD=1`。
- 保留此前的 2500base-x / 2.5G 链路、UART0/SPI0 时钟、
  `topmisc` / `mediatek,infracfg`、`mediatek,hwver`、GPT timer 等修复。

## 用法

1. 在 GitHub Actions 页面选择 **Build DS100 V6 FIP** → **Run workflow**。
2. 完成后下载 artifact `ds100-V6-fip`。
3. 将 FIP 写入 FIP 分区（0x380000 偏移）。

该 workflow 只支持 `workflow_dispatch` 手动触发，push 不会自动编译。
构建在 `ubuntu-22.04` 上运行，约 1～2 分钟。

布局与固件要成对：`64m` 配 64m 口径固件、`128m` 配 128m 固件、
`256m` 配 256m 固件。不要跨口径混用，否则 UBI 会按错误的 PEB 数 attach
并被重建。

## 仓库结构

```
.github/workflows/build-fip.yml          只编译 FIP 的 workflow
docs/DS100_FIP_更新记录.md               六版 FIP 更新记录与实机问题
files/                                    关键源文件快照
    openwrt/...                           DS100 内核 DTS、board.d、ds100 包
    bl-mt798x-dhcpd/...                   U-Boot DTS、配置、failsafe 与 mtd_layout 代码
patches/                                  OpenWrt / U-Boot 完整补丁
version.json                             固定源码与版本信息
README.md
VERSION.txt
CHANGELOG.md
```

## 固定源码

- U-Boot/ATF：`tuqipei/bl-mt798x-dhcpd`，分支 `ds100-fip`，commit
  `0b4f655842f04a484d2fdb3442b05f94ad8b1137`
- OpenWrt（仅供文件/补丁参考，不再用于本仓库编译）：
  `3358a5cec64910a21ad78f5cb43cec11983912e4`
- luci-app-5gmodem：`235e183f0d953cac18ba102b683196f86e7c657f`

这些固定提交写在 `.github/workflows/build-fip.yml` 顶部的 `env:` 中，
也记录在 `version.json`。

## 注意

- 以后只更新 U-Boot 源码并提交到 `tuqipei/bl-mt798x-dhcpd` 的
  `ds100-fip` 分支，再把新的 commit 写入 `build-fip.yml` 的 `BL_REF`，
  手动运行 FIP workflow。
- 不要再创建或恢复固件编译 workflow。
- 旧的 FIP 不要继续使用。

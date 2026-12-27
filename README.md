# Dinstar DS100 FIP 自动编译仓库

仓库地址：<https://github.com/tuqipei/ds100-openwrt>

> **只编译 FIP。** 从 2026-12-27 起，本仓库不再生成固件：
> 固件 workflow 已删除，只保留 `build-fip.yml`。
> `tuqipei/openwrt` 与 `tuqipei/bl-mt798x-dhcpd` 只作为源码仓库，
> 它们原来的 DS100 自动编译 workflow 已手动禁用。

## 当前 FIP：V4

- 文件：`fip-mt7981_ds100_2025-multi-layout.bin`
- 大小：984,908 字节
- SHA-256：`793881da9e0b0b9b16a9dad2ebb226b5f19f4bfe25e583564b5eda6322abbc62`
- 原始文件名 md5：`46c44167ebd5e7adf11f6f241052b536`
- GitHub Actions：https://github.com/tuqipei/ds100-openwrt/actions/runs/51963773198
- U-Boot 源码提交：`df54c77378d1994d0d8db6da51c45e4125b68d9f`

### V4 FIP 内容

- NMBM 分区大小修正：
  - `128m` layout：`ubi` = `0x7280000`（从 0x580000 到 0x7800000）
  - `256m` layout：`ubi` = `0xea80000`（从 0x580000 到 0xf000000）
- 固件升级成功后自动重启（`failsafe_auto_reboot` 未设置时默认开启）
- 保存 MTD 布局时保留并重新生成 `mtdids`/`mtdparts`，不会在升级后丢失分区
- GMAC0 到 MT7531 的 2500base-x / 2.5G 链路
- UART0 / SPI0 使用当前 `mt7981-infracfg` clock provider
- `topmisc` / `mediatek,infracfg`、`mediatek,hwver`、GPT timer
- CPU 端口、`/mtd-layout` 的 128m / 256m 两个布局保留

## 用法

1. 在 GitHub Actions 页面选择 **Build DS100 V4 FIP** → **Run workflow**。
2. 完成后下载 artifact `ds100-V4-fip`。
3. 将 FIP 写入 FIP 分区（0x380000 偏移）。

该 workflow 只支持 `workflow_dispatch` 手动触发，push 不会自动编译。
一次运行约 1～2 分钟。

## 仓库结构

```
.github/workflows/build-fip.yml          只编译 FIP 的 workflow
files/                                    关键源文件快照
    openwrt/target/linux/mediatek/dts/... DS100 内核 DTS
    openwrt/.../board.d/02_network       网络映射
    openwrt/package/ds100/...            板级包文件
    bl-mt798x-dhcpd/...                  U-Boot DTS、配置和升级代码
patches/                                  OpenWrt / U-Boot 完整补丁
version.json                             固定源码与版本信息
README.md
VERSION.txt
CHANGELOG.md
```

## 固定源码

- U-Boot/ATF：`tuqipei/bl-mt798x-dhcpd`，commit
  `df54c77378d1994d0d8db6da51c45e4125b68d9f`
- OpenWrt（仅供文件/补丁参考，不再用于本仓库编译）：
  `3358a5cec64910a21ad78f5cb43cec11983912e4`
- luci-app-5gmodem：`235e183f0d953cac18ba102b683196f86e7c657f`

这些固定提交写在 `.github/workflows/build-fip.yml` 顶部的 `env:` 中，
也记录在 `version.json`。

## 注意

- 以后要更新 FIP：修改 U-Boot 源码并提交到 `tuqipei/bl-mt798x-dhcpd`
  的 `ds100-fip` 分支，再把新的 commit 写入 `build-fip.yml` 的 `BL_REF`，
  手动运行 workflow。
- 不要再创建或恢复固件编译 workflow。
- FIP 构建在 `ubuntu-22.04` 上运行。
- 旧的 FIP 不要继续使用。

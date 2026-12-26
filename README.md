# Dinstar DS100 OpenWrt 自动编译仓库（V3）

仓库地址：<https://github.com/tuqipei/ds100-openwrt>

更新记录见 [CHANGELOG.md](CHANGELOG.md)。

> **唯一编译入口：** 本仓库。`tuqipei/openwrt` 与 `tuqipei/bl-mt798x-dhcpd` 只作为
> 源码仓库使用，它们原来的 DS100 自动编译 workflow 已手动禁用；以后只在
> `tuqipei/ds100-openwrt` 的 Actions 页面分别运行 FIP 或固件 workflow。

本仓库保存 DS100 的 GitHub Actions 自动编译工作流、关键源文件和完整补丁。
**FIP 与固件已拆成两个独立 workflow**，各自手动触发，不会在同一次运行中
同时编译两者。

## 当前版本 V3

- 设备 profile：`dinstar_ds100-128m`、`dinstar_ds100-256m`
- 模型：`Dinstar DS100 V3 ...`
- `/etc/ds100-release`：`DS100_FIRMWARE_VERSION=V3`
- DTS 交换机端口名称（按物理顺序 port@0..port@3）：
  `wan`、`lan1`、`lan2`、`lan3`
- 默认网络：WAN = `wan`；LAN 网桥 = `lan1 lan2 lan3`
- 初始 root 密码：`root`（登录后请修改）
- USB3/XHCI、USB 存储、USB 串口、USB 网卡、USB HID、`usbutils`、5gmodem 驱动
- DS100 专用 U-Boot 以原版 FIP 内嵌 DTB 为基线，加入 hwver/psci、GPT timer、
  topmisc/mediatek,infracfg 和 `/mtd-layout`（128m、256m）
- 统一 FIP 内嵌 U-Boot DTB 的 model 为 `Dinstar DS100 V3 ...`

## 自动编译

两个 workflow 都只支持 **workflow_dispatch（手动触发）**，push 不会自动
开始编译：

1. 固件：Actions → **Build DS100 V3 Firmware** → **Run workflow**
   - 只编译 128MiB、256MiB 固件
   - 完成后下载 artifact `ds100-V3-firmware`
   - 约 1.5 小时
2. FIP：Actions → **Build DS100 V3 FIP** → **Run workflow**
   - 只编译统一 multi-layout FIP
   - 完成后下载 artifact `ds100-V3-fip`
   - 约 1～2 分钟

两个 workflow 目录互相独立；可以只跑其中一个，也可以分别手动运行。

## 固定源码

- OpenWrt：`tuqipei/openwrt`，commit `66d498683c75f9ff0022aa6afc5000a73a90fbf1`
- U-Boot/ATF：`tuqipei/bl-mt798x-dhcpd`，commit
  `263e1b48f6f970d596bd31e8b9352936bfddb524`
- luci-app-5gmodem：`tuqipei/luci-app-5gmodem`，commit
  `235e183f0d953cac18ba102b683196f86e7c657f`

这些写在两个 workflow 顶部的 `env:` 中，也记录在
`version.json`。

## 仓库结构

```
.github/workflows/build-fip.yml          只编译 FIP 的独立工作流
.github/workflows/build-firmware.yml     只编译固件的独立工作流
VERSION.txt                              当前版本 V3
version.json                             固定源码与版本信息
README.md
files/openwrt/...
    target/linux/mediatek/dts/mt7981b-dinstar-ds100-128m.dts
    target/linux/mediatek/dts/mt7981b-dinstar-ds100-256m.dts
    target/linux/mediatek/filogic/base-files/etc/board.d/02_network
    package/ds100/...                    DS100 板级包源码
files/bl-mt798x-dhcpd/...
    uboot-mtk-20250711/arch/arm/dts/mt7981-ds100.dts
    uboot-mtk-20250711/configs/mt7981_ds100*_defconfig
    atf-20250711/configs-ubi/mt7981_ds100_defconfig
patches/openwrt-ds100.patch              OpenWrt 完整改动补丁
patches/bl-mt798x-dhcpd-ds100.patch      U-Boot/ATF 完整改动补丁
```

`files/` 是从固定提交取出的关键文件，方便直接查看（尤其两份 DTS、board.d 和
U-Boot DTS）；`patches/` 是相对各自上游的完整 diff。工作流本身通过固定
commit 下载源码，不依赖把这几百 MB 源码上传到本仓库。

## V3 预构建校验值

- FIP（串口/SPI 时钟 + 2.5G 链路修复，run 51958227686）：
  `77ced9fe152b408908efe7b05ec2a075b3528efcc330a121cb4812af5ac52bc2`
- 128MiB sysupgrade：`499986f3c51ba3989b7fced18bb76afc385dbdfefe378c14689a7000bdb39f4a`
- 256MiB sysupgrade：`7bb0b43f5c4cdee1767b22e2641142a7c9c2d090e23c7eb3160011849e51b354`

固件来自 run `51919749115`；重新运行会因 U-Boot 构建时间不同而变化，请以每次
run 的 artifacts 和 `sha256sums` 为准。

## 以后升级 V4

1. 在源仓库提交新改动，拿到新的 OpenWrt / U-Boot commit；
2. 在 `build-firmware.yml` 顶部更新 `DS100_VERSION: V4`、`OPENWRT_REF`、
   `MODEM_REF`；在 `build-fip.yml` 顶部更新 `DS100_VERSION: V4`、`BL_REF`；
3. 更新 `version.json`、`VERSION.txt`、`files/` 和 `patches/`；
4. 推送后到 Actions 页面分别手动运行 `Build DS100 V4 Firmware` 和
   `Build DS100 V4 FIP`，生成 `ds100-V4-firmware` / `ds100-V4-fip`。

## 注意

- 编译使用 GitHub Actions；public 仓库免费。固件构建在 `ubuntu-latest`，
  FIP 构建在 `ubuntu-22.04`。
- V3 FIP 需要写入 FIP 分区（0x380000 偏移）后才能使用其内置的 U-Boot；
  `lan1`–`lan3` 是刷好固件后的逻辑 LAN 名，`wan` 对应第一个 RJ45 口。
- 旧的 FIP 不要继续使用。

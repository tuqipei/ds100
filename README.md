# Dinstar DS100 OpenWrt 自动编译仓库（V3）

仓库地址：<https://github.com/tuqipei/ds100-openwrt>

本仓库保存 DS100 的 GitHub Actions 自动编译工作流、关键源文件和完整补丁。
工作流会自动下载固定提交的 OpenWrt / U-Boot / luci-app-5gmodem 源码，构建
统一 multi-layout FIP、128MiB 固件和 256MiB 固件，并把结果作为 Actions
artifacts 上传。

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

在 Actions → **Build DS100 V3 Firmware and FIP** → **Run workflow** 即可手动
触发；修改 `.github/workflows/build-openwrt.yml` 并推送到 `main` 也会触发。
只改 README/version.json 不会重复触发编译。

完成后在该次运行页面的 Artifacts 下载：

- `ds100-V3-firmware`：两个 sysupgrade、两份 manifest、128m initramfs、5gmodem 包
- `ds100-V3-fip`：统一的 multi-layout FIP

完整运行约 1.5 小时，FIP 和固件是两个并行 job。

## 固定源码

- OpenWrt：`tuqipei/openwrt`，commit `66d498683c75f9ff0022aa6afc5000a73a90fbf1`
- U-Boot/ATF：`tuqipei/bl-mt798x-dhcpd`，commit
  `263e1b48f6f970d596bd31e8b9352936bfddb524`
- luci-app-5gmodem：`tuqipei/luci-app-5gmodem`，commit
  `235e183f0d953cac18ba102b683196f86e7c657f`

这些写在 `.github/workflows/build-openwrt.yml` 顶部的 `env:` 中，也记录在
`version.json`。

## 仓库结构

```
.github/workflows/build-openwrt.yml      自动编译工作流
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

## V3 预构建校验值（Actions run 51919749115）

- FIP：`c0f6f70e77ab62d3683efa1e7c3001118a58aa48d27a9612035bed6f99a2855c`
- 128MiB sysupgrade：`499986f3c51ba3989b7fced18bb76afc385dbdfefe378c14689a7000bdb39f4a`
- 256MiB sysupgrade：`7bb0b43f5c4cdee1767b22e2641142a7c9c2d090e23c7eb3160011849e51b354`

这些是 GitHub 仓库工作流实际构建出的 V3 产物；重新运行会因 U-Boot 构建时间
不同而变化，请以每次 run 的 artifacts 和 `sha256sums` 为准。

## 以后升级 V4

1. 在源仓库提交新改动，拿到新的 OpenWrt / U-Boot commit；
2. 更新 `.github/workflows/build-openwrt.yml` 顶部：
   - `DS100_VERSION: V4`
   - `OPENWRT_REF`、`BL_REF`（以及需要时的 `MODEM_REF`）
3. 更新 `version.json`、`VERSION.txt`、`files/` 和 `patches/`；
4. 推送后工作流会生成 `ds100-V4-firmware` / `ds100-V4-fip`。

## 注意

- 编译使用 GitHub Actions；public 仓库免费。固件构建在 `ubuntu-latest`，
  FIP 构建在 `ubuntu-22.04`。
- V3 FIP 需要写入 FIP 分区（0x380000 偏移）后才能使用其内置的 U-Boot；
  `lan1`–`lan3` 是刷好固件后的逻辑 LAN 名，`wan` 对应第一个 RJ45 口。
- 旧的 FIP 不要继续使用。

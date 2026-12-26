# Dinstar DS100 V1 GitHub 自动编译包

这个包只有 GitHub Actions 工作流，不包含 OpenWrt 的几百 MB 源码。工作流在
GitHub runner 上自动下载固定提交的源码、应用本项目的 DS100 改动、生成 FIP 和
两个固件，并把它们作为 Actions artifacts 上传。

## 用法

1. 在 GitHub 新建一个仓库（建议 **public**，Actions 分钟数不限）。
2. 解压本包，把隐藏目录 `.github` 和 `README.md`、`version.json` 一起
   commit / push 到仓库的 `main` 或 `master` 分支。
   - 用 GitHub 网页上传时，需要把整个解压后的目录内容上传；要确保
     `.github/workflows/build-ds100.yml` 在仓库里（网页上传隐藏目录不方便时，
     用 GitHub Desktop / `git push` 更稳妥）。
3. Push 后工作流会自动开始。也可以在 Actions → **Build DS100 V1 Firmware and FIP**
   → **Run workflow** 手动触发。
4. 完成后在该次 run 的 Artifacts 下载：
   - `ds100-V1-firmware`：两个 sysupgrade、manifest、initramfs、5gmodem 包
   - `ds100-V1-fip`：统一 multi-layout FIP（网页里可选 128m/256m）

一次完整运行约 1.5 小时。FIP 和固件是两个并行 job。

## 固定源码

- OpenWrt：`tuqipei/openwrt`，commit `d11ae962118e7d9964be6f135d110c565b255768`
- U-Boot/ATF：`tuqipei/bl-mt798x-dhcpd`，commit
  `dd0bd06f18d02c9223b5f1ba97defbf11dbe55d5`
- luci-app-5gmodem：`tuqipei/luci-app-5gmodem`，commit
  `235e183f0d953cac18ba102b683196f86e7c657f`

这些写在 `.github/workflows/build-ds100.yml` 顶部的 `env:` 中，也记录在
`version.json`。

## V1 内容

- 设备 profile：`dinstar_ds100-128m`、`dinstar_ds100-256m`
- 模型：`Dinstar DS100 V1 ...`
- `/etc/ds100-release`：`DS100_FIRMWARE_VERSION=V1`
- 默认 `lan1` 为 WAN、`lan2`–`lan4` 为 LAN；没有独立 WAN 网口
- USB3/XHCI、USB 存储、USB 串口、USB 网卡、USB HID、`usbutils`、5gmodem 驱动
- 初始 root 密码：`root`（登录后请修改）
- DS100 专用 U-Boot 来源为原版备份 FIP 的 U-Boot DTB，加 hwver/psci/timer、
  `/mtd-layout`（128m/256m）

## 以后升级 V2

改 `.github/workflows/build-ds100.yml` 顶部的：

- `DS100_VERSION: V2`
- `OPENWRT_REF` / `BL_REF` / `MODEM_REF` 改成 V2 对应的 commit

然后提交。上传的 artifacts 名称会变成 `ds100-V2-firmware` / `ds100-V2-fip`。

## 注意

- 编译在 GitHub 上进行，需要 GitHub Actions 可用；public 仓库免费。
- workflow 使用 `ubuntu-latest` 构建 OpenWrt，使用 `ubuntu-22.04` 构建 FIP。
- 生成的 FIP/固件是 DS100 V1；刷写说明见交付目录中的 README。

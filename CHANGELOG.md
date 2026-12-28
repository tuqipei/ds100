# Dinstar DS100 更新记录

更新日期：2026-12-28（Asia/Shanghai）

当前版本：**V1（FIP V1 + OpenWrt V1 + FanchmWrt V1）**

发布页：<https://github.com/tuqipei/ds100-openwrt/releases/tag/ds100-v1-20261228>

> 本仓库已重新编号为 V1，只保留当前版本；V1 以前的旧参数、旧文档、
> 旧 workflow 已删除。

## V1 — 重新编号后的首个版本（2026-12-28）

### FIP V1

- 只保留 `120m`、`230m` 两个 `/mtd-layout`（`64m` 已删除，默认第一项为
  `120m`）。
- Actions：run `52265078590`（成功）
- U-Boot/ATF：`tuqipei/bl-mt798x-dhcpd@15099371764c6092c4439c0b527383aa89270afc`
- 文件：`DS100_V1_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-931f7642e952f2031d283c1a9fa6641f.bin`
- 988,968 字节；MD5 `931f7642e952f2031d283c1a9fa6641f`；
  SHA-256 `d51ed6a5081c0c56ea7dde60eef68e7f1a8bbb2e5c9c8d03c3792c031919c3ed`
- 配套 BL2：`DS100_V1_bl2-mt7981_ds100_SP2.bin`，172,544 字节；
  MD5 `45425ee5e616aa6851acc0d7de86eb67`；
  SHA-256 `0ccccfa825c8a18b87b067f5c062708fa5b8e5aa05d2e2a7e3e446e689cb1d64`
- 分区：BL2 0x0/1MiB、u-boot-env 0x100000/512KiB、Factory 0x180000/2MiB、
  bdinfo 0x380000/256KiB、FIP 0x3c0000/2MiB、ubi 0x5c0000 起。
- ATF 使用 `_NAND_NMBM=y` 的 NMBM raw-FIP 启动（FIP base=0x3c0000，
  raw FIP，不扫描 UBI 卷）。

### OpenWrt V1

- Actions：run `52266283581`（成功）
- 源码：`tuqipei/openwrt@811a18784dd9a193c89a05cc7f1e6d6d0864ba88`
- LuCI：`tuqipei/luci@1ad0c5e9c63c05e745faee9e79c378d172425c4f`
- 只保留 `256m` profile；删除 `128m` profile 和 DTS。
- 文件：`DS100_V1_OpenWrt_256m_squashfs-sysupgrade.bin`，16,507,150 字节；
  SHA-256 `206e51bf6ea7efe052f0f552b8a0227cdb567cba72cb6a0710c765f110e6082f`
- initramfs：15,461,028 字节；SHA-256
  `b1ca2ba619df6c7babdc6962f9aeba493b14aaba0f7cad4391ca6e2f7d654e70`
- manifest：8,120 字节；SHA-256
  `5148bb7202b0184455c3ae670ef0643692724e21f71a49e77ed83e2508d4717d`

### FanchmWrt V1

- Actions：run `52266290482`（成功）
- 源码：`tuqipei/fanchmwrt@10b1d5bf8c269a921896b8dc9eabfaa32f797f4b`
- 只保留 `256m` profile；删除 `128m` profile 和 DTS。
- 文件：`DS100_V1_FanchmWrt_256m_squashfs-sysupgrade.bin`，21,115,156 字节；
  SHA-256 `a4db510fc7d4d714d9d27e5a2c48cd0a2d241d9121e88ce87f8b96bf70133c56`
- initramfs：19,633,584 字节；SHA-256
  `8bd2b2981e0aa1df341ff5d2f28216b0f54ecfe908574c8316808ae97aacc0d0`
- manifest：13,243 字节；SHA-256
  `60cd311adfa6deeddcb225541b169dc2f7c19b6b340d4828f33f3da12f6fffb1`

### MAC 全部读取 bdinfo

- bdinfo 基地址：NAND 偏移 `0xde00` 的 6 字节（`0x380000 + 0xde00`）。
- gmac0 = base，gmac1 = base+1（DTS nvmem）。
- LAN = base+2，WAN = base+3（`02_network`，不再读取 Factory MAC）。
- WiFi 2.4G = base+4，WiFi 5G = base+5（`11_fix_wifi_mac` hotplug，phy0/phy1）。
- `ds100-info` 和 DS100 页面显示 bdinfo 及派生的全部 MAC。
- 适用 256MiB NAND；`bdinfo/DS100_bdinfo_256KiB.bin` 仍是 TR3000 MAC 示例。

### 自动化 workflow（V1）

- `Build DS100 V1 FIP`：`.github/workflows/build-fip-v1.yml`
- `Build DS100 V1 OpenWrt Firmware`：`.github/workflows/build-firmware-v1-openwrt.yml`
- `Build DS100 V1 FanchmWrt Firmware`：`.github/workflows/build-firmware-v1-fanchmwrt.yml`

均为手动触发；旧版本 workflow 均已删除。

V1 源码快照和构建所需文件集中在本仓库 `files/` 目录，三个 workflow 都在
本仓库 `.github/workflows/`；清单见 `files/README.md`。

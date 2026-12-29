# Dinstar DS100 更新记录

更新日期：2026-12-29（Asia/Shanghai）

当前版本：**V2（仅固件；V1 FIP 与 V1 配置保留）**

V1 发布页：<https://github.com/tuqipei/ds100-openwrt/releases/tag/ds100-v1-20261228>

V2 发布页：<https://github.com/tuqipei/ds100-openwrt/releases/tag/ds100-v2-20261229>

> V1 配置与 V1 Release 保留；V2 已按 V1 配置重新生成（ImmortalWrt + FanchmWrt），
> 旧 V2 固件、旧 Release/tag 与旧 V2 artifacts 已清理删除。

## V2 — 基于 V1 配置重新生成：ImmortalWrt + QModem + 中文 + USB 切换（2026-12-29）

- 按用户要求以 V1 配置为基础重新生成 V2，并清理旧 V2 固件：
  - 删除旧 V2 Release、tag 和旧 V2 Actions artifacts；
  - 删除 outputs 与 F 盘中的旧 V2 固件包/目录；
  - 只保留新的 V2 固件（ImmortalWrt + FanchmWrt）。
- OpenWrt 构建源更换为 ImmortalWrt：`tuqipei/immortalwrt` 新分支 `ds100-firmware`
  @ `62e85f661a37482d67ae06f1d8fee2621de6b669`。DS100 板级支持、MAC 规则、QModem
  配置和自定义的 DS100 LuCI 应用已移植到该分支。
- V2 workflows（都只有 firmware、没有 FIP 构建）：
  - `.github/workflows/build-firmware-v2-immortalwrt.yml` → `ds100-V2-immortalwrt-firmware`
  - `.github/workflows/build-firmware-v2-fanchmwrt.yml` → `ds100-V2-fanchmwrt-firmware`
- FanchmWrt V2 源更新为 `tuqipei/fanchmwrt@56238ccaa8ef6e8e6faa3ee5d565202d3062a2d5`。
- ImmortalWrt 构建固定 `immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9`
  和 `immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd`。
- **5G 模块管理** 继续使用 QModem：`tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`
  （`qmodem` + `luci-app-qmodem-next`，v3.4.0_rc3），没有旧 `luci-app-5gmodem`。
- **简体中文**：V2 设置 `CONFIG_LUCI_LANG_zh_Hans=y`，包含 5 个中文包：
  `luci-i18n-base-zh-cn`、`luci-i18n-firewall-zh-cn`、`luci-i18n-package-manager-zh-cn`、
  `luci-i18n-qmodem-next-zh-cn`、`luci-i18n-ds100-zh-cn`；QModem 和 DS100 信息页都有中文。
- **USB 3.0 ↔ 2.0 切换**：DS100 信息页新增“USB 模式”区，可将 SuperSpeed root-hub
  端口切为仅 USB 2.0（减轻对 2.4G WiFi 的干扰），或切回 USB 3.0。设置写入
  `/etc/config/ds100` 的 `usb.usb2_only`，由 `/usr/sbin/ds100-usb`、
  `/etc/init.d/ds100-usb` 和 USB hotplug 保存/恢复；对应的中文 UI 词条已加入
  `files-v2/luci-app-ds100/po/zh_Hans/ds100.po`。
- 构建成功：
  - ImmortalWrt V2：run `52501386046`
    - sysupgrade：15,933,714 字节，SHA-256
      `41ab03ba24767de27cf26ce232e53c81ceae7a4208dc054a4950873be3f929c1`
    - initramfs：15,097,712 字节，SHA-256
      `838ce0956fdd5181561bc2a88934b2209a4bc3f11338c3921ec910003781e867`
  - FanchmWrt V2：run `52501390839`
    - sysupgrade：17,377,556 字节，SHA-256
      `8830c5b6b00b607c04c0295cc63311b25a814763328153c6e044f3ad1ec7e6eb`
    - initramfs：16,293,040 字节，SHA-256
      `1470a19f327f82d646f83008aba0db0968e9375c8c14979d542b7606a8fc8b45`
  - 完整包 `DS100_V2_Firmware_20261229.zip`：64,766,040 字节，SHA-256
    `436d905f08992af31161073a19c8f06acc76f15be62e3440ec569ed53cecdf00`。
- 两种 V2 固件均为 256m profile，使用 V1 FIP/BL2 的 230m 布局；V2 仍没有 FIP workflow，
  也没有重新编译 FIP。V1 workflow、固定源码、参数、V1 Release 和产物保持不动。

## bdinfo 替换为实际 TR3000 mtd3 文件（2026-12-28）

- 仓库 `bdinfo/TR3000.mtd3.bdinfo.bin` 已替换为用户提供的实际 TR3000
  `mtd3.bdinfo.bin`（256 KiB）；`bdinfo/DS100_bdinfo_256KiB.bin` 改为同内容
  兼容副本。
- 大小 262,144 字节；MD5 `46361fa4e78d8c0846d047f4b017fda2`；
  SHA-256 `24424c1d92aa7f4ef9fa2d36063ecc13982060bdaa7c758ae82f2e1e67b1e690`。
- `0xde00` 的基地址仍为 `d4:0d:ab:2f:bc:08`；文件含 TR3000 其它原始数据，
  不再是全 `0xFF` 的最小 bdinfo。V1 固件只取 `0xde00` 的 6 字节派生 MAC。
- 只替换 bdinfo 数据，没有重新构建固件。

## 5G 模块切换为 QModem（数据更新，未重新构建）（2026-12-28）

- 两个 V1 firmware workflow 的 5G 模块由 `tuqipei/luci-app-5gmodem@60b758c3`
  替换为 `tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`。
- QModem version：`3.4.0_rc3`；feed：
  `src-git qmodem https://github.com/tuqipei/QModem.git;main`
- OpenWrt / FanchmWrt workflow 都添加 QModem feed 并 checkout 到固定 commit；
  `.config` 选择 `qmodem` + `luci-app-qmodem-next`，不再选择 luci-app-5gmodem。
- `luci-app-ds100` 页面链接更新为 QModem 页面 `admin/modem/qmodem`；
  旧的 5gmodem 重启脚本按钮和 ACL 权限移除。
- FanchmWrt V1：`73513af7697be237f3f741dc148ec41f7fc775fd`；
  LuCI：`8215bbcb3d6238f491239e8bb71ece779f6b83c1`。
- **只更新仓库数据和构建配置，未触发构建。** 现有 V1 release 的二进制与
  SHA-256 保持不变，仍是切换前内置 `luci-app-5gmodem 4.2.35` 的镜像；
  下次触发两个 firmware workflow 才会生成 QModem 版。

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
- 源码：`tuqipei/openwrt@87f29bbefe248379c53c0e3608adcd10885bfc36`
- LuCI：`tuqipei/luci@8215bbcb3d6238f491239e8bb71ece779f6b83c1`
- 只保留 `256m` profile；删除 `128m` profile 和 DTS。
- 文件：`DS100_V1_OpenWrt_256m_squashfs-sysupgrade.bin`，16,507,150 字节；
  SHA-256 `206e51bf6ea7efe052f0f552b8a0227cdb567cba72cb6a0710c765f110e6082f`
- initramfs：15,461,028 字节；SHA-256
  `b1ca2ba619df6c7babdc6962f9aeba493b14aaba0f7cad4391ca6e2f7d654e70`
- manifest：8,120 字节；SHA-256
  `5148bb7202b0184455c3ae670ef0643692724e21f71a49e77ed83e2508d4717d`

### FanchmWrt V1

- Actions：run `52266290482`（成功）
- 源码：`tuqipei/fanchmwrt@73513af7697be237f3f741dc148ec41f7fc775fd`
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
- 适用 256MiB NAND；`bdinfo/TR3000.mtd3.bdinfo.bin` 已替换为实际 TR3000 mtd3 bdinfo 备份。

### 自动化 workflow（V1）

- `Build DS100 V1 FIP`：`.github/workflows/build-fip-v1.yml`
- `Build DS100 V1 OpenWrt Firmware`：`.github/workflows/build-firmware-v1-openwrt.yml`
- `Build DS100 V1 FanchmWrt Firmware`：`.github/workflows/build-firmware-v1-fanchmwrt.yml`

均为手动触发；旧版本 workflow 均已删除。

V1 源码快照和构建所需文件集中在本仓库 `files/` 目录，三个 workflow 都在
本仓库 `.github/workflows/`；清单见 `files/README.md`。

# Dinstar DS100 更新记录

更新日期：2026-12-29（Asia/Shanghai）

当前版本：**V2（仅固件；V1 FIP 与 V1 配置保留）**

发布页：<https://github.com/tuqipei/ds100-openwrt/releases/tag/ds100-v1-20261228>

> 本仓库已重新编号为 V1，只保留当前版本；V1 以前的旧参数、旧文档、
> 旧 workflow 已删除。

## V2 — 中文语言包构建成功（2026-12-29）

- 两个 V2 firmware workflow 已重新触发并成功：
  - OpenWrt：run `52435833597`
  - FanchmWrt：run `52435836527`
- 两种固件 manifest 均确认已安装 5 个中文包：`luci-i18n-base-zh-cn`、
  `luci-i18n-firewall-zh-cn`、`luci-i18n-package-manager-zh-cn`、
  `luci-i18n-qmodem-next-zh-cn`、`luci-i18n-ds100-zh-cn`；rootfs 已确认包含
  `luci-app-qmodem-next.zh-cn.lmo` 和 `ds100.zh-cn.lmo`。
- 修复中文化构建：V2 workflow `.config` 必须设置 `CONFIG_LUCI_LANG_zh_Hans=y`，
  否则显式中文包配置会被 defconfig 丢弃；加入 `ds100.po` 后需 touch DS100
  Makefile 再 `feeds update -i -a`，强制 feeds 重扫包索引。
- 中文化后的固件：
  - OpenWrt sysupgrade：13,066,510 字节，SHA-256
    `3dc9fbd380b6c5a4d1af545bd338b4594aa7e00dffb2d75c15260efc02750daf`；
    initramfs：12,420,952 字节，SHA-256
    `03298919e30c4c631ef65fee64e905ff52384a70d22b9d43042345f4a5d12f7e`
  - FanchmWrt sysupgrade：17,377,556 字节，SHA-256
    `6693584f5142d04efa8e0f9ccca1fa46ca4890930279afb41045063b05ceeb4c`；
    initramfs：16,292,424 字节，SHA-256
    `ec807759c9fd573f17f0e1ebce4a36301036e62a5e8085812086e975956c73ff`
  - V2 完整包 `DS100_V2_Firmware_20261229.zip`：59,215,008 字节，SHA-256
    `e98a2cbd420295a5305a6a0a2677d72c08fd70b80aeb360af11b77bce41d5b3a`。
- 仍只编译固件；V2 没有 FIP 构建，继续使用 V1 FIP/BL2。
- V1 workflow、V1 源码提交和 V1 构建产物保持不动。

## V2 — 中文化补齐：QModem + DS100 信息页（2026-12-29）

- 两个 V2 workflow 的 `.config` 选中 5 个简体中文语言包，并在 Collect 步骤用
  manifest 断言校验：`luci-i18n-base-zh-cn`、`luci-i18n-firewall-zh-cn`、
  `luci-i18n-package-manager-zh-cn`、`luci-i18n-qmodem-next-zh-cn`、
  `luci-i18n-ds100-zh-cn`。
- QModem 中文：`luci-i18n-qmodem-next-zh-cn` 来自
  `tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86` 自带的
  `luci/luci-app-qmodem-next/po/zh_Hans/luci-app-qmodem-next.po`（669 条已全部翻译）。
- DS100 信息页中文：`tuqipei/luci@8215bbcb` 的 `luci-app-ds100` 没有 `po/`，
  新增 `files-v2/luci-app-ds100/po/zh_Hans/ds100.po`（13 条），并在两个 V2
  workflow 的 feeds 步骤把它拷进 `luci-app-ds100/po/zh_Hans/`；由 `luci.mk`
  生成 `luci-i18n-ds100-zh-cn`，安装为
  `/usr/lib/lua/luci/i18n/ds100.zh-cn.lmo`。
- 只改 V2 workflow 与快照/文档，V1 未动；已重新触发两个 V2 workflow 并成功（见上节）。

## V2 — 新建仅固件构建，跳过 FIP（2026-12-29）

- 保留 V1 的 workflow、固定源码、参数、`files/` 快照和 V1 FIP 不变，V1 仍可手动编译。
- 新增两个 V2 firmware-only workflow（没有 FIP workflow，也没有 FIP 构建步骤）：
  - `.github/workflows/build-firmware-v2-openwrt.yml` → `ds100-V2-openwrt-firmware`
  - `.github/workflows/build-firmware-v2-fanchmwrt.yml` → `ds100-V2-fanchmwrt-firmware`
- V2 只把固件版本标识从 V1 改为 V2；继续使用 QModem 3.4.0_rc3、相同 MAC 规则、
  相同 256m profile 和 V1 FIP/BL2。
- V2 OpenWrt 源码：`tuqipei/openwrt@f2d7cd1d92bd16910a14266d4a0973d7780bca83`；
  FanchmWrt 源码：`tuqipei/fanchmwrt@e9dd8a37f3d36b3979b00a1239cbf86509c6ec57`。
- Actions（成功）：OpenWrt run `52319788471`；FanchmWrt run `52319793363`。
  - OpenWrt sysupgrade：13,046,030 字节，SHA-256
    `e311c924506cbfcc9b2d969b9ec6b673409ffa7399bd544de0829f97c5c05da5`
  - FanchmWrt sysupgrade：17,377,556 字节，SHA-256
    `5d78617ff9b121b0090f1d90c00d92eb6bf0b08cc3917a37b34a75e17d008bb2`
- V2 两种固件均确认内置 QModem，不再包含 `luci-app-5gmodem`；
  `/etc/ds100-release=V2`，DTS model 为 `Dinstar DS100 V2`。
- V2 源码快照：`files-v2/`；详细清单：[docs/DS100_V2_RELEASE.md](docs/DS100_V2_RELEASE.md)。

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

# Dinstar DS100 自动化编译仓库（V1 FIP / V1 + V2 Firmware）

仓库地址：<https://github.com/tuqipei/ds100-openwrt>

更新记录：[CHANGELOG.md](CHANGELOG.md)

V1 发布清单：[docs/DS100_V1_RELEASE.md](docs/DS100_V1_RELEASE.md)

GitHub Release（固件/FIP/BL2/bdinfo 下载）：<https://github.com/tuqipei/ds100-openwrt/releases/tag/ds100-v1-20261228>

## V2 构建：ImmortalWrt + FanchmWrt（仅固件，不编译 FIP）

V2 按 V1 配置重新生成：**旧 V2 固件、旧 V2 Release/tag 和旧 V2 构建 artifacts 已清理删除**。
V2 只有两个固件 workflow，没有 FIP workflow，也没有 FIP 构建步骤；继续使用 V1 FIP/BL2。
V1 的 workflow、固定源码、参数和 `files/` 快照保持不动。

| workflow | 文件 | 源码 | 产物 |
|---|---|---|---|
| Build DS100 V2 ImmortalWrt Firmware | `.github/workflows/build-firmware-v2-immortalwrt.yml` | `tuqipei/immortalwrt@62e85f661a37482d67ae06f1d8fee2621de6b669` | `ds100-V2-immortalwrt-firmware` |
| Build DS100 V2 FanchmWrt Firmware | `.github/workflows/build-firmware-v2-fanchmwrt.yml` | `tuqipei/fanchmwrt@56238ccaa8ef6e8e6faa3ee5d565202d3062a2d5` | `ds100-V2-fanchmwrt-firmware` |

- OpenWrt 构建源已从 `tuqipei/openwrt` 换成 **ImmortalWrt**：`tuqipei/immortalwrt` 的新分支 `ds100-firmware`。DS100 的板级支持、MAC 规则和 QModem 配置已移植到该分支。
- ImmortalWrt 构建使用 `immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9` 和 `immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd`。
- **5G 模块管理：QModem** `3.4.0_rc3`，`tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`；包为 `qmodem` + `luci-app-qmodem-next`，不再使用 `luci-app-5gmodem`。
- V2 相对 V1：固件版本标识 V1 → V2、ImmortalWrt 源码、简体中文语言包、DS100 USB 3.0 ↔ 2.0 切换；MAC 规则、256m profile 和布局沿用 V1。
- V2 固件均是 `/etc/ds100-release=V2`，DTS model 为 `Dinstar DS100 V2`。
- V2 源码快照：[files-v2/README.md](files-v2/README.md)

V2 固件发布页：<https://github.com/tuqipei/ds100-openwrt/releases/tag/ds100-v2-20261229>
V2 只含固件（不含 FIP）；FIP/BL2 继续使用 V1 Release。
完整包 `DS100_V2_Firmware_20261229.zip`：64,766,040 字节；SHA-256
`436d905f08992af31161073a19c8f06acc76f15be62e3440ec569ed53cecdf00`。

### V2 构建结果（成功）

- Build DS100 V2 ImmortalWrt Firmware：run `52501386046`（成功）
  - `DS100_V2_ImmortalWrt_256m_squashfs-sysupgrade.bin`
  - 15,933,714 字节；SHA-256 `41ab03ba24767de27cf26ce232e53c81ceae7a4208dc054a4950873be3f929c1`
  - initramfs：15,097,712 字节；SHA-256 `838ce0956fdd5181561bc2a88934b2209a4bc3f11338c3921ec910003781e867`
- Build DS100 V2 FanchmWrt Firmware：run `52501390839`（成功）
  - `DS100_V2_FanchmWrt_256m_squashfs-sysupgrade.bin`
  - 17,377,556 字节；SHA-256 `8830c5b6b00b607c04c0295cc63311b25a814763328153c6e044f3ad1ec7e6eb`
  - initramfs：16,293,040 字节；SHA-256 `1470a19f327f82d646f83008aba0db0968e9375c8c14979d542b7606a8fc8b45`
- 两种 V2 固件均确认包含 QModem 3.4.0_rc3；ImmortalWrt 镜像的 `/etc/openwrt_release` 为 `ImmortalWrt SNAPSHOT`，`/etc/ds100-release=V2`。
- V2 仍只有 256m profile，配 V1 FIP 的 230m 布局；不重建 FIP。

### V2 中文语言包

两个 V2 workflow 都设置 `CONFIG_LUCI_LANG_zh_Hans=y` 并选择以下 5 个中文包；Collect 步骤
用 manifest 断言校验，构建后也确认 rootfs 中有对应 `.lmo`：

| 语言包 | 覆盖界面 |
|---|---|
| `luci-i18n-base-zh-cn` | LuCI 基础界面 |
| `luci-i18n-firewall-zh-cn` | 防火墙 |
| `luci-i18n-package-manager-zh-cn` | 软件包管理 |
| `luci-i18n-qmodem-next-zh-cn` | QModem（`luci-app-qmodem-next`） |
| `luci-i18n-ds100-zh-cn` | DS100 信息页（`luci-app-ds100`） |

- QModem 中文由 QModem 自带的 `luci/luci-app-qmodem-next/po/zh_Hans/` 生成，安装为 `luci-app-qmodem-next.zh-cn.lmo`。
- DS100 信息页中文在 `files-v2/luci-app-ds100/po/zh_Hans/ds100.po`，同时已加入 ImmortalWrt/FanchmWrt 两个 V2 源码分支；安装为 `ds100.zh-cn.lmo`。DS100 信息页也已加入 USB 模式的中文词条。

### V2 USB 3.0 ↔ 2.0 切换

- LuCI → 系统 → DS100 信息 → “USB 模式” 中可选择 **仅 USB 2.0** 或 **USB 3.0**。
- 使用 Linux USB core 的 SuperSpeed root hub 端口 `disable` 属性切换：USB 2.0-only 时关闭 USB3 SuperSpeed 端口，设备改用 USB2 线缆连接，可减轻对 2.4G WiFi 的干扰；切回 USB 3.0 后可能需要重新插拔设备。
- 设置保存在 `/etc/config/ds100` 的 `ds100.usb.usb2_only`（0=USB 3.0，1=USB 2.0-only）；`/etc/init.d/ds100-usb` 和 `/etc/hotplug.d/usb/38-ds100-usb` 在重启/热插拔时自动恢复。
- 命令行工具：`/usr/sbin/ds100-usb status | mode usb2 | mode usb3 | apply`。

## V1 配置（保留：2026-12-28）

> **2026-12-28 QModem 数据更新（未重新构建）：** 两个 V1 固件 workflow 的 5G
> 模块已从 `luci-app-5gmodem` 切换为 QModem `3.4.0_rc3`（`qmodem` +
> `luci-app-qmodem-next`），QModem feed 固定在
> `cf4185da37e4b4c55d91508b359baaccb0ed8a86`。按用户要求只更新数据和构建
> 配置，未触发新构建；下方已列出的 V1 构建 run、固件哈希和 Release 二进制
> 仍是切换前的 5gmodem 版。


仓库已重新编号为 **V1**，只保留当前版本的文档、参数和 workflow；
V1 之前的旧版本资料已删除。

- **FIP V1**：只保留 `120m`、`230m` 两个 `/mtd-layout`，没有 `64m`。
- **固件 V1**：只保留 `256m` profile；没有 `128m` 固件。
- **两种固件同步维护**：OpenWrt V1 + FanchmWrt V1，不是新旧替代。
- 文件、设备树、`/etc/ds100-release` 和 workflow artifact 均带 V1。
- **所有 MAC 地址从 bdinfo 基地址派生**（offset `0xde00`），不读取 Factory MAC：
  - GMAC0 = base
  - GMAC1 = base + 1
  - LAN = base + 2
  - WAN = base + 3
  - WiFi 2.4G（phy0）= base + 4
  - WiFi 5G（phy1）= base + 5

## 自动化编译

三个手动触发（`workflow_dispatch`）的 V1 workflow：

| workflow | 文件 | 产物 |
|---|---|---|
| Build DS100 V1 FIP | `.github/workflows/build-fip-v1.yml` | `ds100-V1-fip`（V1 FIP + V1 BL2） |
| Build DS100 V1 OpenWrt Firmware | `.github/workflows/build-firmware-v1-openwrt.yml` | `ds100-V1-openwrt-firmware` |
| Build DS100 V1 FanchmWrt Firmware | `.github/workflows/build-firmware-v1-fanchmwrt.yml` | `ds100-V1-fanchmwrt-firmware` |

V1 之前的旧 workflow 已移除。构建产物文件名以 `DS100_V1_` 开头。

### 本仓库内的构建文件

- `.github/workflows/build-fip-v1.yml`
- `.github/workflows/build-firmware-v1-openwrt.yml`
- `.github/workflows/build-firmware-v1-fanchmwrt.yml`
- `files/bl-mt798x-dhcpd/`：当前 U-Boot/ATF 构建改动快照
- `files/openwrt/`、`files/fanchmwrt-ds100/`、`files/luci-app-ds100/`：
  两种 V1 固件及 LuCI 应用改动快照
- `files/README.md`：各快照对应的源码提交
- `bdinfo/`：bdinfo 文件、说明和生成脚本

## 5G 模块：QModem（数据已切换，未重新构建）

- `QMODEM_REPO` = `tuqipei/QModem`，`QMODEM_REF` = `cf4185da37e4b4c55d91508b359baaccb0ed8a86`
- version：`3.4.0_rc3`
- feed：`src-git qmodem https://github.com/tuqipei/QModem.git;main`
- 两个 V1 firmware workflow 在 `feeds.conf.default` 添加 QModem feed，并在
  `feeds update` 后 checkout 到固定 commit。
- 选择包：`qmodem` + `luci-app-qmodem-next`（不再选择 `luci-app-5gmodem`）。
- `luci-app-ds100` 的 DS100 页面链接改为 `admin/modem/qmodem`；旧的 5gmodem
  重启脚本按钮和对应的 ACL 权限已移除。
- 本次只改数据/构建配置，**没有重新构建**。当前 Release 的 V1 固件哈希不变，
  仍是切换前内置 `luci-app-5gmodem 4.2.35` 的二进制；下次触发 OpenWrt 和
  FanchmWrt workflow 才会编译 QModem 版。

## V1 FIP 与 BL2

- FIP 文件：`DS100_V1_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-931f7642e952f2031d283c1a9fa6641f.bin`
- FIP 大小：988,968 字节
- FIP MD5：`931f7642e952f2031d283c1a9fa6641f`
- FIP SHA-256：`d51ed6a5081c0c56ea7dde60eef68e7f1a8bbb2e5c9c8d03c3792c031919c3ed`
- FIP Actions：run `52265078590`（成功）
- 配套 BL2：`DS100_V1_bl2-mt7981_ds100_SP2.bin`
  - 172,544 字节
  - MD5 `45425ee5e616aa6851acc0d7de86eb67`
  - SHA-256 `0ccccfa825c8a18b87b067f5c062708fa5b8e5aa05d2e2a7e3e446e689cb1d64`
- U-Boot/ATF 源码：`tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip`，commit
  `15099371764c6092c4439c0b527383aa89270afc`
- ATF 配置：`_NAND_NMBM=y`，`OVERRIDE_FIP_BASE=0x3c0000`，
  `OVERRIDE_FIP_SIZE=0x200000`（NMBM raw FIP，不扫描 UBI fip 卷）。

### 分区表

| 分区 | 偏移 | 大小 |
|---|---|---|
| BL2 | 0x0 | 1 MiB |
| u-boot-env | 0x100000 | 512 KiB |
| Factory | 0x180000 | 2 MiB |
| bdinfo | 0x380000 | 256 KiB（0x40000） |
| FIP | 0x3c0000 | 2 MiB |
| ubi | 0x5c0000 | 按布局变化 |

### `/mtd-layout`

| label | UBI 大小 | UBI 起止 |
|---|---|---|
| `120m`（默认第一项） | `0x7800000`（120 MiB） | 0x5c0000–0x7dc0000 |
| `230m` | `0xe600000`（230 MiB） | 0x5c0000–0xebc0000 |

V1 固件只有 256m profile（内核 UBI 230MiB，0x5c0000–0xebc0000），
请选择 **`230m` 布局**。`120m` 布局仍在 FIP 中，但没有对应的 V1 固件
profile；`128m` 固件已删除，不能在 128MiB NAND 上使用 V1 固件。

## V1 两种固件

OpenWrt 和 FanchmWrt 都只有 256m profile，文件名分别为：

- `DS100_V1_OpenWrt_256m_squashfs-sysupgrade.bin`
- `DS100_V1_FanchmWrt_256m_squashfs-sysupgrade.bin`

两者共同包含：WiFi 首次启动启用（CN）；MAC 全部由 bdinfo 派生；
`luci-app-ds100` 页面（显示 bdinfo 派生出的各 MAC）；已发布的 V1 二进制内置旧 5G 模块 `luci-app-5gmodem 4.2.35`，下次构建起用 QModem 3.4.0_rc3。

### OpenWrt V1

- Actions：run `52266283581`（成功）
- 源码：`tuqipei/openwrt` 分支 `ds100-firmware`，commit
  `87f29bbefe248379c53c0e3608adcd10885bfc36`
- LuCI feed：`tuqipei/luci` 分支 `master`，commit
  `8215bbcb3d6238f491239e8bb71ece779f6b83c1`
- sysupgrade：16,507,150 字节；SHA-256
  `206e51bf6ea7efe052f0f552b8a0227cdb567cba72cb6a0710c765f110e6082f`
- initramfs：15,461,028 字节；SHA-256
  `b1ca2ba619df6c7babdc6962f9aeba493b14aaba0f7cad4391ca6e2f7d654e70`
- manifest：8,120 字节；SHA-256
  `5148bb7202b0184455c3ae670ef0643692724e21f71a49e77ed83e2508d4717d`
- 标准 OpenWrt + `luci-app-ds100`，不含 FanchmWrt
  主题和 fwx 系列软件包。

### FanchmWrt V1

- Actions：run `52266290482`（成功）
- 源码：`tuqipei/fanchmwrt` 分支 `ds100-firmware`，commit
  `73513af7697be237f3f741dc148ec41f7fc775fd`
- sysupgrade：21,115,156 字节；SHA-256
  `a4db510fc7d4d714d9d27e5a2c48cd0a2d241d9121e88ce87f8b96bf70133c56`
- initramfs：19,633,584 字节；SHA-256
  `8bd2b2981e0aa1df341ff5d2f28216b0f54ecfe908574c8316808ae97aacc0d0`
- manifest：13,243 字节；SHA-256
  `60cd311adfa6deeddcb225541b169dc2f7c19b6b340d4828f33f3da12f6fffb1`
- 以 FanchmWrt 25.12.7 为底，包含 FanchmWrt 主题、fwxd 及
  `luci-app-fwx-*` 等软件包；`luci-app-ds100` 直接放在 FanchmWrt 源码树中。

## MAC 全部来自 bdinfo

- 基地址：bdinfo 分区 offset `0xde00`（6 字节）。
- DTS：`gmac0` 的 nvmem 为 base，`gmac1` 为 base+1。
- `02_network`：LAN = base+2、WAN = base+3，不再读取 Factory 0x2a/0x24/0x4。
- `11_fix_wifi_mac`：WiFi 2.4G = base+4，WiFi 5G = base+5（phy0/phy1）。
- `ds100-info` 和 DS100 页面同样显示上述所有 bdinfo 派生地址。
- 因此换 bdinfo 的 `0xde00` 基地址即可统一改变 GMAC、LAN、WAN、2.4G、5G MAC。

## 固定源码（V1）

- U-Boot/ATF：`tuqipei/bl-mt798x-dhcpd`，分支 `ds100-fip`，commit
  `15099371764c6092c4439c0b527383aa89270afc`
- OpenWrt：`tuqipei/openwrt`，分支 `ds100-firmware`，commit
  `87f29bbefe248379c53c0e3608adcd10885bfc36`
- FanchmWrt：`tuqipei/fanchmwrt`，分支 `ds100-firmware`，commit
  `73513af7697be237f3f741dc148ec41f7fc775fd`
- LuCI：`tuqipei/luci`，分支 `master`，commit
  `8215bbcb3d6238f491239e8bb71ece779f6b83c1`
- QModem：`tuqipei/QModem`，分支 `main`，commit
  `cf4185da37e4b4c55d91508b359baaccb0ed8a86`（version `3.4.0_rc3`）

## DS100 bdinfo 文件

- 实际 TR3000 mtd3 原始文件：[bdinfo/TR3000.mtd3.bdinfo.bin](bdinfo/TR3000.mtd3.bdinfo.bin)
- 同内容兼容名称：[bdinfo/DS100_bdinfo_256KiB.bin](bdinfo/DS100_bdinfo_256KiB.bin)
- 262,144 字节（0x40000）；`0xde00` 的 MAC 为 `d4:0d:ab:2f:bc:08`（TR3000）
- MD5 `46361fa4e78d8c0846d047f4b017fda2`
- SHA-256 `24424c1d92aa7f4ef9fa2d36063ecc13982060bdaa7c758ae82f2e1e67b1e690`
- 这是实际 mtd3 bdinfo 备份，包含 TR3000 的其它原始数据（不是全 `0xFF`）；
  V1 固件只使用 `0xde00` 的基地址，不把其它字段当作 MAC。
- 写入 bdinfo 分区 `0x380000` / 256 KiB；不需要重刷 FIP/BL2 或固件
- 说明与最小生成脚本：[bdinfo/README.md](bdinfo/README.md)、
  [bdinfo/make_bdinfo.py](bdinfo/make_bdinfo.py)

## 注意

- 用 UART/bootROM 工具把 V1 BL2 写到 `0x0`，V1 FIP 写到 `0x3c0000`。
- 旧 U-Boot 网页升级按旧偏移写 0x380000，不能用于迁移到当前布局。
- 只能使用 V1 配套的 FIP/BL2 和 256m V1 固件；不要与旧版本文件混用。

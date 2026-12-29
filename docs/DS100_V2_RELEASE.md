# DS100 V2 固件发布清单（ImmortalWrt + FanchmWrt，仅固件）

日期：2026-12-29

V2 按 V1 配置重新生成；旧的 V2 固件、旧 V2 Release/tag 和 Actions V2 artifacts 已清理。
V2 只编译固件，不编译 FIP；V1 FIP/BL2 和 V1 配置保持不变。

## 构建

| 固件 | Actions | 源码 |
|---|---|---|
| ImmortalWrt V2 | [52501386046](https://github.com/tuqipei/ds100-openwrt/actions/runs/52501386046) | `tuqipei/immortalwrt@62e85f661a37482d67ae06f1d8fee2621de6b669`（分支 `ds100-firmware`） |
| FanchmWrt V2 | [52501390839](https://github.com/tuqipei/ds100-openwrt/actions/runs/52501390839) | `tuqipei/fanchmwrt@56238ccaa8ef6e8e6faa3ee5d565202d3062a2d5`（分支 `ds100-firmware`） |

- OpenWrt 构建源已替换为 **ImmortalWrt**（`tuqipei/immortalwrt`）。
- LuCI feed：`immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9`
- Packages feed：`immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd`
- QModem：`tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`，版本 `3.4.0_rc3`
- V2 相对 V1：固件版本标识 V1 → V2、ImmortalWrt 源码、简体中文语言包、DS100 USB 3.0 ↔ 2.0 切换；QModem、MAC 规则和布局沿用 V1。
- 没有 FIP workflow/步骤；继续使用 V1 FIP/BL2（`DS100_V1_fip...931f7642...bin` + `DS100_V1_bl2...bin`）。

## 文件与校验

### ImmortalWrt V2

| 文件 | 大小 | SHA-256 |
|---|---|---|
| `DS100_V2_ImmortalWrt_256m_squashfs-sysupgrade.bin` | 15,933,714 | `41ab03ba24767de27cf26ce232e53c81ceae7a4208dc054a4950873be3f929c1` |
| `DS100_V2_ImmortalWrt_256m_initramfs-kernel.bin` | 15,097,712 | `838ce0956fdd5181561bc2a88934b2209a4bc3f11338c3921ec910003781e867` |
| `DS100_V2_ImmortalWrt_256m.manifest` | 8,678 | `803b33267fb9fd4743a390d84cfd2b82e804d047385e684a947460d8f73df2f2` |

ImmortalWrt 镜像内 `/etc/openwrt_release` 为 `ImmortalWrt SNAPSHOT`，`/etc/ds100-release` 为 `DS100_FIRMWARE_VERSION=V2`，DTS model 为 `Dinstar DS100 V2`。

### FanchmWrt V2

| 文件 | 大小 | SHA-256 |
|---|---|---|
| `DS100_V2_FanchmWrt_256m_squashfs-sysupgrade.bin` | 17,377,556 | `8830c5b6b00b607c04c0295cc63311b25a814763328153c6e044f3ad1ec7e6eb` |
| `DS100_V2_FanchmWrt_256m_initramfs-kernel.bin` | 16,293,040 | `1470a19f327f82d646f83008aba0db0968e9375c8c14979d542b7606a8fc8b45` |
| `DS100_V2_FanchmWrt_256m.manifest` | 13,439 | `bdb5a0bc5bbc7671c4d895dc10a7ff153060bd3224d7e4866df62e494b9b3533` |

FanchmWrt 镜像内 `/etc/ds100-release` 为 `DS100_FIRMWARE_VERSION=V2`，DTS model 为 `Dinstar DS100 V2`。

## 中文语言包

两种 V2 固件都内置 5 个简体中文语言包，构建 manifest 与 rootfs 均已确认：

| 语言包 | 覆盖界面 |
|---|---|
| `luci-i18n-base-zh-cn` | LuCI 基础界面 |
| `luci-i18n-firewall-zh-cn` | 防火墙 |
| `luci-i18n-package-manager-zh-cn` | 软件包管理 |
| `luci-i18n-qmodem-next-zh-cn` | QModem（`luci-app-qmodem-next`） |
| `luci-i18n-ds100-zh-cn` | DS100 信息页（`luci-app-ds100`） |

- **QModem 中文**来自 `tuqipei/QModem` 自带的 `luci/luci-app-qmodem-next/po/zh_Hans/luci-app-qmodem-next.po`，安装为 `luci-app-qmodem-next.zh-cn.lmo`。
- **DS100 信息页中文**来自 `files-v2/luci-app-ds100/po/zh_Hans/ds100.po`（含 USB 模式新增词条），安装为 `ds100.zh-cn.lmo`。中文包同时在 ImmortalWrt 和 FanchmWrt 的 V2 `ds100-firmware` 分支中。
- 两个 V2 workflow 均设置 `CONFIG_LUCI_LANG_zh_Hans=y` 并显式选择这些语言包。

## USB 3.0 ↔ 2.0 切换

位置：**LuCI → 系统 → DS100 信息 → USB 模式**。

- **切换到仅 USB 2.0**：通过标准 Linux USB core 的 SuperSpeed root-hub 端口 `disable` 属性关闭 USB 3 端口，设备改走 USB 2.0 线缆；可减少 USB 3.0 对 2.4G WiFi 的干扰，速度会下降。
- **切换到 USB 3.0**：重新启用 SuperSpeed 端口；已插着的设备可能需要重新插拔一次。
- 切换会重置 USB 设备；有 USB 存储时应先卸载。
- 设置保存于 `/etc/config/ds100` 的 `usb.usb2_only`（0=USB 3.0，1=仅 USB 2.0）；`/etc/init.d/ds100-usb` 和 `/etc/hotplug.d/usb/38-ds100-usb` 会在重启/热插拔时恢复。
- 命令行：`/usr/sbin/ds100-usb status | mode usb2 | mode usb3 | apply`。
- 两种 V2 固件 rootfs 已确认包含 `/usr/sbin/ds100-usb`、`/etc/init.d/ds100-usb`、hotplug 与 uci-defaults 脚本。

## V2 固件完整包（不含 FIP）

- `DS100_V2_Firmware_20261229.zip`，64,766,040 字节；SHA-256
  `436d905f08992af31161073a19c8f06acc76f15be62e3440ec569ed53cecdf00`
- 包内包含 ImmortalWrt V2、FanchmWrt V2（sysupgrade/initramfs/manifest/packages）、bdinfo 和 README-刷机说明；**不含 FIP/BL2**，请从 V1 Release 获取 V1 FIP/BL2。

## 刷写

- V2 只有 256m profile，请选择 V1 FIP 的 230m 布局。
- 继续使用 V1 FIP/BL2：BL2 → `0x0`，FIP → `0x3c0000`；V2 没有新 FIP。
- bdinfo：继续用 `bdinfo/TR3000.mtd3.bdinfo.bin`，写 `0x380000`/256KiB。
- V1 workflow、V1 源码提交和 V1 构建产物均保留，可继续手动编译 V1。
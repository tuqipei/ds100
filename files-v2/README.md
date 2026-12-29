# DS100 V2 构建源码快照（ImmortalWrt + FanchmWrt）

V2 按 V1 配置重新生成；旧的 V2 固件、Release/tag 和旧 V2 artifacts 已清理。
**V2 没有 FIP workflow，也不重新编译 FIP**；继续使用 V1 FIP/BL2。

| 目录 | 对应源码 |
|---|---|
| `immortalwrt/` | `tuqipei/immortalwrt` 分支 `ds100-firmware` @ `62e85f661a37482d67ae06f1d8fee2621de6b669`（OpenWrt 源已换成 ImmortalWrt） |
| `fanchmwrt-ds100/` | `tuqipei/fanchmwrt` 分支 `ds100-firmware` @ `56238ccaa8ef6e8e6faa3ee5d565202d3062a2d5` |
| `luci-app-ds100/` | DS100 信息页/中文/USB 模式 LuCI 应用（两个 V2 源分支的 `package/luci-app-ds100` 都同步为这个版本） |
| `bl-mt798x-dhcpd/` | V1 相同：`15099371764c6092c4439c0b527383aa89270afc`（V2 不重建 FIP） |

ImmortalWrt 构建固定 feeds：

- LuCI：`immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9`
- Packages：`immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd`
- QModem：`tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`（3.4.0_rc3，`qmodem` + `luci-app-qmodem-next`）

V2 相对 V1 的变化：固件版本标识 V1 → V2、ImmortalWrt 源码、简体中文语言包、
DS100 USB 3.0 ↔ 2.0 切换；MAC 规则、布局和其余配置沿用 V1。
V1 的 workflow、源码提交和文件仍保留不动。

## V2 中文语言包

V2 固件内置 5 个简体中文语言包：`luci-i18n-base-zh-cn`、`luci-i18n-firewall-zh-cn`、
`luci-i18n-package-manager-zh-cn`、`luci-i18n-qmodem-next-zh-cn`、
`luci-i18n-ds100-zh-cn`（QModem 及 DS100 页面均有中文）。

QModem 中文词条随 `tuqipei/QModem` 自带的 `luci/luci-app-qmodem-next/po/zh_Hans/` 编译；
DS100 的中文词条在 `files-v2/luci-app-ds100/po/zh_Hans/ds100.po`，同时已进入两个 V2
源分支的 `package/luci-app-ds100/po/zh_Hans/`。两个 V2 workflow 均设置
`CONFIG_LUCI_LANG_zh_Hans=y`，并用 manifest 断言与 rootfs 验证 `.lmo` 存在。

## V2 USB 3.0 ↔ 2.0 切换

`files-v2/luci-app-ds100` 内新增：

- `root/usr/sbin/ds100-usb`：查询/切换 USB 模式（`status | mode usb2 | mode usb3 | apply`）。
- `root/etc/config/ds100`：保存 `usb.usb2_only`（默认 0=USB 3.0）。
- `root/etc/init.d/ds100-usb`、`root/etc/hotplug.d/usb/38-ds100-usb`、
  `root/etc/uci-defaults/98-ds100-usb-enable`：开机/热插拔持久化恢复。
- DS100 信息页新增“USB 模式”区，含中文翻译；通过标准 Linux USB core 的 SuperSpeed
  root-hub 端口 `disable` 属性切换，不卸载 xHCI 驱动，5G 调制解调器仍可用。

两种 V2 固件均已确认包含 DS100 中文 UI、QModem 中文以及 USB 模式脚本/配置。
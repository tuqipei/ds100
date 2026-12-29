# DS100 V2 构建源码快照

V2 只更新固件版本标识，并沿用 V1 的 FIP/BL2。**V2 没有 FIP workflow，也不重新编译 FIP。**

- `.github/workflows/build-firmware-v2-openwrt.yml`
- `.github/workflows/build-firmware-v2-fanchmwrt.yml`

| 目录 | 对应源码 |
|---|---|
| `bl-mt798x-dhcpd/` | V1 相同：`15099371764c6092c4439c0b527383aa89270afc`（V2 不重建 FIP） |
| `openwrt/` | `tuqipei/openwrt` `ds100-firmware` @ `f2d7cd1d92bd16910a14266d4a0973d7780bca83` |
| `fanchmwrt-ds100/` | `tuqipei/fanchmwrt` `ds100-firmware` @ `e9dd8a37f3d36b3979b00a1239cbf86509c6ec57` |
| `luci-app-ds100/` | `tuqipei/luci` `master` @ `8215bbcb3d6238f491239e8bb71ece779f6b83c1` |

V2 固件与 V1 使用相同的 QModem feed：
`tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`（3.4.0_rc3，
`qmodem` + `luci-app-qmodem-next`）。

V2 相对 V1 的变化：固件版本标识（DTS model、`DEVICE_MODEL`、
`/etc/ds100-release` 由 V1 改为 V2），以及新增简体中文语言包（见下方）；
QModem、MAC 规则、布局沿用 V1。
V1 的 workflow、源码提交和文件仍保留不动，可继续单独编译。

## V2 中文语言包

V2 固件内置 5 个简体中文语言包：`luci-i18n-base-zh-cn`、`luci-i18n-firewall-zh-cn`、`luci-i18n-package-manager-zh-cn`、`luci-i18n-qmodem-next-zh-cn`、`luci-i18n-ds100-zh-cn`。

`luci-app-ds100` 没有自己的 `po/` 目录，因此词条单独放在 `files-v2/luci-app-ds100/po/zh_Hans/ds100.po`；两个 V2 workflow 在 feeds 步骤把它拷进 `luci-app-ds100/po/zh_Hans/`，由 `luci.mk` 生成 `luci-i18n-ds100-zh-cn`（安装为 `/usr/lib/lua/luci/i18n/ds100.zh-cn.lmo`）。QModem 中文词条随 `tuqipei/QModem` 自带的 `luci/luci-app-qmodem-next/po/zh_Hans/` 一起编译。

## 中文化构建状态

已在 Actions 成功重编两种 V2 固件：OpenWrt run `52435833597`、FanchmWrt run
`52435836527`。两种镜像均包含 `luci-i18n-base-zh-cn`、`luci-i18n-firewall-zh-cn`、
`luci-i18n-package-manager-zh-cn`、`luci-i18n-qmodem-next-zh-cn`、
`luci-i18n-ds100-zh-cn`，并确认 rootfs 中存在 `luci-app-qmodem-next.zh-cn.lmo`
和 `ds100.zh-cn.lmo`。workflow 设置 `CONFIG_LUCI_LANG_zh_Hans=y`，并在加入
`ds100.po` 后 touch DS100 Makefile 以强制 feeds 重扫 i18n 包。

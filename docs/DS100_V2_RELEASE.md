# DS100 V2 固件发布清单（仅固件）

日期：2026-12-29

V2 只编译固件，不编译 FIP。V1 的全部配置和 V1 FIP/BL2 保持不变。

## 构建

| 固件 | Actions | 源码 |
|---|---|---|
| OpenWrt V2 | [52435833597](https://github.com/tuqipei/ds100-openwrt/actions/runs/52435833597) | `tuqipei/openwrt@f2d7cd1d92bd16910a14266d4a0973d7780bca83` |
| FanchmWrt V2 | [52435836527](https://github.com/tuqipei/ds100-openwrt/actions/runs/52435836527) | `tuqipei/fanchmwrt@e9dd8a37f3d36b3979b00a1239cbf86509c6ec57` |

- LuCI（不变）：`8215bbcb3d6238f491239e8bb71ece779f6b83c1`
- QModem（不变）：`cf4185da37e4b4c55d91508b359baaccb0ed8a86`，版本 `3.4.0_rc3`
- V2 对 V1 的改动：固件版本标识 V1 → V2（DTS model、DEVICE_MODEL、/etc/ds100-release），并新增 5 个简体中文语言包（见“中文语言包”）
- 不编译 FIP；继续使用 V1 FIP/BL2（`DS100_V1_fip...931f7642...bin` + `DS100_V1_bl2...bin`）。

## 文件与校验

### OpenWrt V2

| 文件 | 大小 | SHA-256 |
|---|---|---|
| `DS100_V2_OpenWrt_256m_squashfs-sysupgrade.bin` | 13,066,510 | `3dc9fbd380b6c5a4d1af545bd338b4594aa7e00dffb2d75c15260efc02750daf` |
| `DS100_V2_OpenWrt_256m_initramfs-kernel.bin` | 12,420,952 | `03298919e30c4c631ef65fee64e905ff52384a70d22b9d43042345f4a5d12f7e` |
| `DS100_V2_OpenWrt_256m.manifest` | 8,154 | `74877379ae8dddcb6ebedf54e2e391363e30bd17eb0de1abd7507aa9b18c1d54` |

### FanchmWrt V2

| 文件 | 大小 | SHA-256 |
|---|---|---|
| `DS100_V2_FanchmWrt_256m_squashfs-sysupgrade.bin` | 17,377,556 | `6693584f5142d04efa8e0f9ccca1fa46ca4890930279afb41045063b05ceeb4c` |
| `DS100_V2_FanchmWrt_256m_initramfs-kernel.bin` | 16,292,424 | `ec807759c9fd573f17f0e1ebce4a36301036e62a5e8085812086e975956c73ff` |
| `DS100_V2_FanchmWrt_256m.manifest` | 13,413 | `1554254ec6a4bc8f637318e16b1c58f98a31affa9a81a500d0afd2d174164da6` |

两种 V2 固件都内置 QModem 3.4.0_rc3（`qmodem` + `luci-app-qmodem-next`），
不含旧 `luci-app-5gmodem`。镜像内 `/etc/ds100-release` 为 `DS100_FIRMWARE_VERSION=V2`。

## 中文语言包

两种 V2 固件都内置 5 个简体中文语言包：

| 语言包 | 覆盖界面 |
|---|---|
| `luci-i18n-base-zh-cn` | LuCI 基础界面 |
| `luci-i18n-firewall-zh-cn` | 防火墙 |
| `luci-i18n-package-manager-zh-cn` | 软件包管理 |
| `luci-i18n-qmodem-next-zh-cn` | QModem（`luci-app-qmodem-next`） |
| `luci-i18n-ds100-zh-cn` | DS100 信息页（`luci-app-ds100`） |

- QModem 中文来自 `tuqipei/QModem` 自带的
  `luci/luci-app-qmodem-next/po/zh_Hans/luci-app-qmodem-next.po`。
- `luci-app-ds100` 在 `tuqipei/luci@8215bbcb` 中没有 `po/` 目录，中文词条由
  本仓库 `files-v2/luci-app-ds100/po/zh_Hans/ds100.po` 提供，两个 V2 workflow
  在 feeds 步骤拷入包目录的 `po/zh_Hans/` 后由 `luci.mk` 生成
  `luci-i18n-ds100-zh-cn`。
- 语言包名后缀为 `zh-cn`（`luci.mk` 的 `LUCI_LC_ALIAS.zh_Hans=zh-cn`），
  `po` 目录名使用 `zh_Hans`。

> 2026-12-29 已用中文化后的 V2 workflow 重新构建并成功：OpenWrt run
> `52435833597`、FanchmWrt run `52435836527`。以下构建和 SHA-256 都是含全部
> 5 个中文语言包的固件。
> 
> 构建要点：workflow 必须设置 `CONFIG_LUCI_LANG_zh_Hans=y`（否则显式中文包
> 配置会被 defconfig 丢弃）；新增 `ds100.po` 后需 `touch` 对应 `luci-app-ds100/Makefile`
> 再 `./scripts/feeds update -i -a`，否则 `feeds/luci.index` 找不到新 i18n 包。

## V2 固件完整包（不含 FIP）

- `DS100_V2_Firmware_20261229.zip`，59,215,008 字节；SHA-256
  `e98a2cbd420295a5305a6a0a2677d72c08fd70b80aeb360af11b77bce41d5b3a`
- 包内包含两种 V2 固件（sysupgrade/initramfs/manifest/packages）、bdinfo 和
  README-刷机说明；**不含 FIP/BL2**，请从 V1 Release 获取 V1 FIP/BL2。

## 刷写

- V2 只有 256m profile，内核 UBI 230MiB，请使用 V1 FIP 的 `230m` 布局。
- 继续使用 V1 FIP/BL2：BL2 → `0x0`，FIP → `0x3c0000`；V2 没有新 FIP。
- bdinfo：继续用 `bdinfo/TR3000.mtd3.bdinfo.bin`，写 `0x380000`/256KiB。
- V1 workflow、V1 源码提交和 V1 构建产物均保留，可继续手动编译 V1。
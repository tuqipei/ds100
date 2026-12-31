# DS100 源码改动快照（ImmortalWrt + FIP）

当前仓库只维护 ImmortalWrt 固件和 V2 FIP/BL2；FanchmWrt 与 OpenWrt 支持已删除。

| 目录 | 对应源码 |
|---|---|
| `immortalwrt/` | `tuqipei/immortalwrt` 分支 `ds100-firmware` @ `090a1f930cbdcfd8774f9d891c97e26011cdd8b1` |
| `luci-app-ds100/` | DS100 信息页、USB 3.0 ↔ 2.0 切换、中文词条（同时已在 ImmortalWrt 源码树中） |
| `bl-mt798x-dhcpd/` | `tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip` @ `ce7abae9cd87d241da0fa81eaf45dda930dee234` |

这些目录是构建输入的改动快照，不是完整源码树；workflow 按上表固定 commit 下载完整源码。

## ImmortalWrt 改动

- `package/ds100/`、`package/luci-app-ds100/`、DTS、网络/LED/MAC、升级脚本：DS100 板级支持。
- `package/qfirehose/`（新增，14 个文件）：`qfirehose` `1.4.17-r1`，源码 vendored 自 `tuqipei/qfirehose@81b09648e8a958416bc0244cf0bd2a7530b34ecb`，C 源码对应固定的安全版本 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`，构建无需联网克隆。
- `target/linux/mediatek/image/filogic.mk`：DS100 256m 的 `DEVICE_PACKAGES` 增加 `qfirehose`（安装在 `/usr/bin/qfirehose`）。
- QModem：`tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`（`3.4.0_rc3`，`qmodem` + `luci-app-qmodem-next`）。
- 固定 feeds：LuCI `immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9`，Packages `immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd`。
- 简体中文：`CONFIG_LUCI_LANG_zh_Hans=y`，5 个中文包（base、firewall、package-manager、qmodem-next、ds100）。
- USB 模式切换、256m profile、MAC 规则与布局沿用上一版。

## FIP / U-Boot 改动

- `bl-mt798x-dhcpd/uboot-mtk-20250711/arch/arm/dts/mt7981-ds100.dts` 与 `dts/upstream/src/arm/arm/mt7981-ds100.dts` 增加 `gpio-keys/button-wps`：
  - `label = "wps"`
  - `linux,code = <0x211>`（`KEY_WPS_BUTTON`）
  - `gpios = <0x0b 0x00 0x00>`（`&pio 0 GPIO_ACTIVE_HIGH`）
- 配合 U-Boot 已有 `glbtn`/`BUTTON_GPIO`/`MTK_WEB_FAILSAFE`：开机按住 WPS 约 4 秒进入 Web failsafe。
- 同时快照上次的 `mtd_layout.c` fallback、`failsafe/core.c` 不自动重启、`failsafe/modules/upgrade.c`、ATF 配置等 DS100 改动。
- FIP 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`。
- 本次 **FIP V2**：985,856 字节，MD5 `aaebfe94fff95485a2aae74d9fe11a5c`，SHA-256 `a11a8e441af49b96e795d3be008a81e21487153fc0b9c1f82a34093c399e2d7b`。
- 本次 **BL2 V2**：172,544 字节，MD5 `98389dc89c0c848e64462ac35901a6b8`，SHA-256 `3e99dc77894a03d55d896ed35b6785f5028d722278232392000e3f307f9746a7`。
- 版本规则：FIP 从 V1 升为本次 V2，以后每次重编顺序升为 V3、V4……；固件独立编号，当前 V2，下次重编为 V3。
- 2026-12-31 在本地 Docker Linux 环境编译并验证：DTB、U-Boot、FIP 均包含 WPS 节点；ATF `_NAND_NMBM=y`、FIP `0x3c0000`/2 MiB；仅 256 MiB NAND；V2 固件配 `230m` 布局。

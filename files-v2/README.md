# DS100 源码改动快照（ImmortalWrt + FIP）

当前仓库只维护 ImmortalWrt 固件和 FIP V6 reset / V7 wps / V8 mesh；FanchmWrt 与 OpenWrt 支持已删除。

| 目录 | 对应源码 |
|---|---|
| `immortalwrt/` | `tuqipei/immortalwrt` 分支 `ds100-firmware` @ `685c1c807b089185b18979466c3b93303dad7fca` |
| `luci-app-ds100/` | DS100 信息页、USB 3.0 ↔ 2.0 切换、中文词条（同时已在 ImmortalWrt 源码树中） |
| `bl-mt798x-dhcpd/` | `tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip` @ `68fa351005349d4218e8b31a7177e57930dd458c`；`variants/` 含三个单键 DTS |

这些目录是构建输入的改动快照，不是完整源码树；workflow 按上表固定 commit 下载完整源码，再对 FIP 覆盖选中键的 DTS 变体。

## ImmortalWrt 改动

- `package/ds100/`、`package/luci-app-ds100/`、DTS、网络/LED/MAC、升级脚本：DS100 板级支持。
- `package/qfirehose/`（新增，14 个文件）：`qfirehose` `1.4.17-r1`，源码 vendored 自 `tuqipei/qfirehose@81b09648e8a958416bc0244cf0bd2a7530b34ecb`，C 源码对应固定的安全版本 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`，构建无需联网克隆。
- `target/linux/mediatek/image/filogic.mk`：DS100 256m 的 `DEVICE_PACKAGES` 增加 `qfirehose`（安装在 `/usr/bin/qfirehose`）。
- QModem：`tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`（`3.4.0_rc3`，`qmodem` + `luci-app-qmodem-next`）。
- 固定 feeds：LuCI `immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9`，Packages `immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd`。
- 简体中文：`CONFIG_LUCI_LANG_zh_Hans=y`，5 个中文包（base、firewall、package-manager、qmodem-next、ds100）。
- DTS 极性按原厂 `firmware.dtb/dts`、`live.dtb/dts`、`firmware-roundtrip.dtb`、`roundtrip.dtb/dts`：reset=PIO1 `GPIO_ACTIVE_LOW`，wps=PIO0 `GPIO_ACTIVE_HIGH`。曾误改为低有效的 ImmortalWrt commit（`52978c90…`）已由后续 `685c1c80…` 恢复为原厂高有效；`090a1f93…` 的 qfirehose 支持保留。此为源码修正，未重新编译固件。
- 2026-12-29 的 V2 发布不含 qfirehose，下一次重编按版本规则应为 V3。

## FIP / U-Boot 改动（V6 reset / V7 wps / V8 mesh）

- 原厂 DTB 显示：reset 为 `gpios=<0x0d 0x01 0x01>`（PIO1 低有效），wps 为 `gpios=<0x0d 0x00 0x00>`（PIO0 高有效）。无独立 mesh GPIO。
- U-Boot DTS 的 gpio controller 子节点 phandle 为 `0x0b`，因此基础 `button-wps` 使用 `<0x0b 0x00 0x00>`（PIO0 高有效），并加 `bootph-all;`。
- `variants/mt7981-ds100-reset.dts`：只含 `button-reset`，label=`reset`，`linux,code=<0x198>`（KEY_RESTART），`gpios=<0x0b 0x01 0x01>`（PIO1 低有效）。
- `variants/mt7981-ds100-wps.dts`：只含 `button-wps`，label=`wps`，`linux,code=<0x211>`（KEY_WPS_BUTTON），`gpios=<0x0b 0x00 0x00>`（PIO0 高有效）。
- `variants/mt7981-ds100-mesh.dts`：只含 `button-mesh`，label=`mesh`，`linux,code=<0x109>`（BTN_9），`gpios=<0x0b 0x00 0x00>`（同一 WPS/MESH 物理键 PIO0，高有效）。
- 三版都在 `gpio-keys` 加 `bootph-all`，每个 FIP 只包含一个按键节点；配合已有 `glbtn`/`BUTTON_GPIO`/`MTK_WEB_FAILSAFE`，开机按住该键，待 U-Boot 完成约 4 秒计数后进入 Web failsafe。
- 同时快照 `mtd_layout.c` fallback、`failsafe/core.c` 不自动重启、`failsafe/modules/upgrade.c`、ATF 配置等 DS100 改动。
- FIP 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`。

| 版本 / 键 | FIP SHA-256 | FIP MD5 | FIP 大小 | BL2 SHA-256 |
|---|---|---|---|---|
| V6 reset | `82334654ab4ed9b8e9f8fa68d087af5dfd9403c06c610445aacda85a8def3bdd` | `f46dd07d4b55addc2bf292f65d877f9d` | 985,872 | `3bc09bc2d91e7808361f2df92e91b46446f2c216440aa0d3b682630787ea6f21` |
| V7 wps | `8536f418d38520f274cc97779698eaa83026efef7acdcc18d54ed2a2baa0e7d6` | `020d8cbb6203fb39c6c7ed04fd883b33` | 985,872 | `9d1bc6047877683a32c500d32ef7171e0351dea9a9181abeaa7d1b4e48856eb2` |
| V8 mesh | `34350becc33c9396ff72fecaa2b5f61a99adff774804f574931b8c9988356f88` | `6963c8a79cd084dd8077717a84bc73af` | 985,872 | `278589159026b25b82f21b1fb74464ef3ce84d33ce2ad384c40b20bc2c2af6ee` |

- 2026-12-31 在本地 Docker Linux 环境分别编译并验证：解编译 DTB 只有一个期望节点，GPIO cell 与原厂极性一致，`bootph-all` 在位；DTB 字节存在于 `u-boot.bin` 与最终 FIP，`u-boot.bin` 也存在于 FIP。仅 256 MiB NAND；V2 固件配 `230m` 布局。上批实机失败、本批尚待实机确认。
- 版本规则：FIP V1 旧版 → V2（撤回）→ V3/V4/V5（实机无效，撤回）→ V6 reset → V7 wps → V8 mesh；下一次重编从 V9 开始。固件独立编号，当前 V2，下次重编 V3。

# DS100 源码改动快照（ImmortalWrt + FIP）

当前仓库只维护 ImmortalWrt 固件和 FIP V3 reset / V4 wps / V5 mesh；FanchmWrt 与 OpenWrt 支持已删除。

| 目录 | 对应源码 |
|---|---|
| `immortalwrt/` | `tuqipei/immortalwrt` 分支 `ds100-firmware` @ `52978c90e6d0e4168a5730ff88362919181ef765` |
| `luci-app-ds100/` | DS100 信息页、USB 3.0 ↔ 2.0 切换、中文词条（同时已在 ImmortalWrt 源码树中） |
| `bl-mt798x-dhcpd/` | `tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip` @ `9584f573d0bc98e7fd72876f50f4194dd49fce9e`；`variants/` 含三个单键 DTS |

这些目录是构建输入的改动快照，不是完整源码树；workflow 按上表固定 commit 下载完整源码，再对 FIP 覆盖选中键的 DTS 变体。

## ImmortalWrt 改动

- `package/ds100/`、`package/luci-app-ds100/`、DTS、网络/LED/MAC、升级脚本：DS100 板级支持。
- `package/qfirehose/`（新增，14 个文件）：`qfirehose` `1.4.17-r1`，源码 vendored 自 `tuqipei/qfirehose@81b09648e8a958416bc0244cf0bd2a7530b34ecb`，C 源码对应固定的安全版本 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`，构建无需联网克隆。
- `target/linux/mediatek/image/filogic.mk`：DS100 256m 的 `DEVICE_PACKAGES` 增加 `qfirehose`（安装在 `/usr/bin/qfirehose`）。
- QModem：`tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`（`3.4.0_rc3`，`qmodem` + `luci-app-qmodem-next`）。
- 固定 feeds：LuCI `immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9`，Packages `immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd`。
- 简体中文：`CONFIG_LUCI_LANG_zh_Hans=y`，5 个中文包（base、firewall、package-manager、qmodem-next、ds100）。
- USB 模式切换、256m profile、MAC 规则与布局沿用上一版。
- 2026-12-29 的 V2 发布早于 qfirehose；下一次重编固件按版本规则应为 V3。
- `target/linux/mediatek/dts/mt7981b-dinstar-ds100-256m.dts` 的 `button-wps` 已按硬件确认改为 `GPIO_ACTIVE_LOW`（qfirehose commit `090a1f93…` 之后的新 commit `52978c90…`）；这是源码修正，未重新编译固件。

## FIP / U-Boot 改动（V3 reset / V4 wps / V5 mesh）

- 基础 U-Boot DTS（commit `9584f57…`）在 `uboot-mtk-20250711/arch/arm/dts/mt7981-ds100.dts` 与 `dts/upstream/src/arm/arm/mt7981-ds100.dts` 含 `gpio-keys/button-wps`，label=`wps`，`linux,code=<0x211>`，`gpios=<0x0b 0x00 0x01>`（PIO0，低电平有效）。
- `variants/mt7981-ds100-reset.dts`：只含 `button-reset`，label=`reset`，`linux,code=<0x198>`（KEY_RESTART），`gpios=<0x0b 0x01 0x01>`（PIO1，低有效）。
- `variants/mt7981-ds100-wps.dts`：只含 `button-wps`，label=`wps`，`linux,code=<0x211>`（KEY_WPS_BUTTON），`gpios=<0x0b 0x00 0x01>`（PIO0，低有效）。
- `variants/mt7981-ds100-mesh.dts`：只含 `button-mesh`，label=`mesh`，`linux,code=<0x109>`（BTN_9），`gpios=<0x0b 0x00 0x01>`（同一 WPS/MESH 物理键 PIO0，低有效）。
- 三个变体都是低电平有效。每个 FIP 只包含一个按键节点，配合已有 `glbtn`/`BUTTON_GPIO`/`MTK_WEB_FAILSAFE`，开机按住该键约 4 秒进入 Web failsafe。
- 原 Linux DTS 记录 WPS 为高有效；按最新硬件确认全部按键低有效后，FIP 统一改为 active-low。未发现独立 mesh GPIO，mesh 与 wps 共用 PIO0，仅节点 label/键码不同。
- 同时快照 `mtd_layout.c` fallback、`failsafe/core.c` 不自动重启、`failsafe/modules/upgrade.c`、ATF 配置等 DS100 改动。
- FIP 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`。

| 版本 / 键 | FIP SHA-256 | FIP MD5 | FIP 大小 | BL2 SHA-256 |
|---|---|---|---:|---|
| V3 reset | `9023be1f0bf3b103488d0c828ac24a03da9553dd2cb00590395e905be1033a99` | `e2e033412b6991c1cf41315fd1d3dfa9` | 985,872 | `f2096ed82ef343dce919af849f6911efc7bca5ea96524d009b266176baf7b572` |
| V4 wps | `5fb75821bfb64d36b5b6aec2203b2587c7eb68932485028b8a4828da1c2b3432` | `02f0e46136a0317c5d6cf2c4a2069663` | 985,856 | `12a8e688772583435ebd67ac65e69152a8d1dd2f63b847001200d4a66184c24a` |
| V5 mesh | `ab9bd61859712724641071e4db4a94c2a36f7cacb6298be514a621a175c5c1ea` | `e2478d02bc427ff6c0cbd627a9d73bbb` | 985,856 | `086a36243a58256805bd8917d8f84e6374cafbeaa0bdc9ab680adad73dc73900` |

- 2026-12-31 在本地 Docker Linux 环境分别编译并验证：解编译 DTB 只有一个期望节点，flags 均为 1（低有效）；DTB 字节存在于 `u-boot.bin` 与最终 FIP，`u-boot.bin` 也存在于 FIP。仅 256 MiB NAND；V2 固件配 `230m` 布局。未实机按键验证。
- 版本规则：FIP V1 旧版 → V2（已撤回，错误高有效）→ V3 reset → V4 wps → V5 mesh；下一次重编从 V6 开始。固件独立编号，当前 V2，下次重编 V3。

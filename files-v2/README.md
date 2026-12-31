# DS100 源码改动快照（ImmortalWrt + 合并按键 FIP）

当前仓库只维护 ImmortalWrt 固件和合并版 **FIP V9**（一个文件支持 RESET 与 WPS/MESH）；FanchmWrt 与 OpenWrt 支持已删除。

| 目录 | 对应源码 |
|---|---|
| `immortalwrt/` | `tuqipei/immortalwrt` 分支 `ds100-firmware` @ `685c1c807b089185b18979466c3b93303dad7fca` |
| `luci-app-ds100/` | DS100 信息页、USB 3.0 ↔ 2.0 切换、中文词条（同时已在 ImmortalWrt 源码树中） |
| `bl-mt798x-dhcpd/` | `tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip` @ `02ac9ae1c640a1c76605135793186a1af897cdb6`；U-Boot 合并 DTS 含 reset + wps 两个原厂物理键 |

这些目录是构建输入的改动快照，不是完整源码树；workflow 按上表固定 commit 下载完整源码。**不再保留按 reset/wps/mesh 分开的 variants 目录**，只需构建一次合并镜像 V9。

## ImmortalWrt 改动

- `package/ds100/`、`package/luci-app-ds100/`、DTS、网络/LED/MAC、升级脚本：DS100 板级支持。
- `package/qfirehose/`（新增，14 个文件）：`qfirehose` `1.4.17-r1`，源码 vendored 自 `tuqipei/qfirehose@81b09648e8a958416bc0244cf0bd2a7530b34ecb`，C 源码对应固定安全版本 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`，构建无需联网克隆。
- `target/linux/mediatek/image/filogic.mk`：DS100 256m 的 `DEVICE_PACKAGES` 增加 `qfirehose`（`/usr/bin/qfirehose`）。
- QModem：`tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`（`3.4.0_rc3`，`qmodem` + `luci-app-qmodem-next`）。
- 固定 feeds：LuCI `immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9`，Packages `immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd`。
- 简体中文：`CONFIG_LUCI_LANG_zh_Hans=y`，5 个中文包（base、firewall、package-manager、qmodem-next、ds100）。
- DTS 极性按原始备份 `firmware.dtb/dts`、`live.dtb/dts`、`firmware-roundtrip.dtb`、`roundtrip.dtb/dts`：reset=PIO1 `GPIO_ACTIVE_LOW`；wps=PIO0 `GPIO_ACTIVE_HIGH`。曾误改为低有效的 commit `52978c90…` 已由 `685c1c80…` 恢复原厂高有效，`090a1f93…` 的 qfirehose 支持保留。只修正源码和 pin，未重新编译固件。
- 当前已发布 V2 早于 qfirehose；下一次固件重编按规则为 V3。

## FIP / U-Boot 改动（合并版 V9）

- 原厂 DTB 只有两个物理键：reset 为 `gpios=<0x0d 0x01 0x01>`（PIO1 低有效、键码 `0x198`）；wps 为 `gpios=<0x0d 0x00 0x00>`（PIO0 高有效、键码 `0x211`）。无独立 mesh GPIO。
- U-Boot GPIO controller 子节点 phandle 为 `0x0b`。两份 `mt7981-ds100.dts` 在同一个 `gpio-keys`（`bootph-all`）中包含：
  - `button-reset`：label=`reset`，`linux,code=<0x198>`，`gpios=<0x0b 0x01 0x01>`（PIO1，低有效）。
  - `button-wps`：label=`wps`，`linux,code=<0x211>`，`gpios=<0x0b 0x00 0x00>`（PIO0，高有效；WPS/MESH 共用物理键，mesh 无独立 GPIO）。
- 单个 FIP 同时包含这两个按键节点；`glbtn` 默认查找 `reset,wps,mesh`，RESET 与 WPS/MESH 任一按住即可在计数完成后启动 httpd。不重复申请同一 PIO0，所以不再放单独虚 `button-mesh` 节点。
- 同时快照 `mtd_layout.c` fallback、`failsafe/core.c` 不自动重启、`failsafe/modules/upgrade.c`、ATF 配置等 DS100 改动。
- FIP 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`。
- V9 FIP：985,952 字节，MD5 `6fbd67dfd6b03905d2ca9cbbb484bf73`，SHA-256 `8f9a54453642afbf2eec58e8a51de97f51a8cdf4c605bdd48e5993a384cdbd78`。
- V9 BL2：172,544 字节，MD5 `71073acea1c80dc398fef73585ab1f58`，SHA-256 `72104fc71d7a51eddba94ab33553ceeff1a051ba8a785579a7bb41f43397e67f`。
- 2026-12-31 本地 Docker Linux 编译验证：解编译 DTB 有且仅有 reset/wps 两节点，GPIO cell 与原厂一致，`bootph-all` 在位；DTB 字节存在于 `u-boot.bin` 和 FIP，`u-boot.bin` 也存在于 FIP。仅 256 MiB NAND，V2 固件配 `230m` 布局。上批实机失败；本版按原厂极性修正并加长保持时间指引，尚待实机确认。
- 版本：FIP V1→V2（撤回）→V3–V5（低有效错误，撤回）→V6–V8（分别编译未发布）→**V9（唯一合并版）**→下次 V10。固件独立：当前 V2，下次 V3。

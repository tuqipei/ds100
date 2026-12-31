# DS100 源码改动快照（ImmortalWrt + FIP V11）

当前仓库只维护 ImmortalWrt 固件和 **FIP V11**（单个文件，移植已验证可进入 Web 的 360T7 reset/mesh 按键逻辑）；FanchmWrt 与 OpenWrt 支持已删除。

| 目录 | 对应源码 |
|---|---|
| `immortalwrt/` | `tuqipei/immortalwrt` 分支 `ds100-firmware` @ `685c1c807b089185b18979466c3b93303dad7fca` |
| `luci-app-ds100/` | DS100 信息页、USB 3.0 ↔ 2.0 切换、中文词条 |
| `bl-mt798x-dhcpd/` | `tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip` @ `37e810a07177096fdafc8d49160d8cec73c6028c`；含合并 DTS 与增强 `cmd/glbtn.c` |

这些目录是构建输入的改动快照，不是完整源码树；workflow 按上表固定 commit 下载完整源码。只构建一次一个 FIP，不再有 variants/多个镜像。

## ImmortalWrt 改动

- `package/ds100/`、`package/luci-app-ds100/`、DTS、网络/LED/MAC、升级脚本：DS100 板级支持。
- `package/qfirehose/`（新增 14 文件）：qfirehose `1.4.17-r1`，源码 vendored 自 `tuqipei/qfirehose@81b09648e8a958416bc0244cf0bd2a7530b34ecb`，C 源对应 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`，构建无需联网克隆。
- `target/linux/mediatek/image/filogic.mk`：DS100 256m 的 `DEVICE_PACKAGES` 增加 `qfirehose`（`/usr/bin/qfirehose`）。
- QModem `tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`（`3.4.0_rc3`，`qmodem` + `luci-app-qmodem-next`）。
- 固定 feeds：LuCI `immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9`，Packages `immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd`。
- 简体中文：`CONFIG_LUCI_LANG_zh_Hans=y`，5 个中文包（base、firewall、package-manager、qmodem-next、ds100）。
- Linux DTS 仍按 DS100 原始备份：reset=PIO1 `GPIO_ACTIVE_LOW`，wps=PIO0 `GPIO_ACTIVE_HIGH`。此前 `52978c90…` 曾误改低有效，已由 `685c1c80…` 恢复原厂值；`090a1f93…` 的 qfirehose 支持保留。只改源码/pin，未重新编译固件；下一次重编为 V3。

## FIP / U-Boot 改动（V11，参考 360T7 可用 FIP）

- 参考 FIP `…qihoo_360t7…5b5aef09…bin` 内嵌 U-Boot DTB 的按键是 `reset-button`（label reset，code `0x198`，PIO1，**active-low**）和 `mesh-button`（label mesh，code `0x109`/BTN_9，PIO0，**active-low**）。参考的 `glbtn` 带 reset 永远作为兜底检查项，并在启动时设默认 `glbtn_key=reset,wps,mesh`。
- 两份 `mt7981-ds100.dts` 均在同一个 `gpio-keys`（含 `bootph-all`）中定义：
  - `reset-button { label = "reset"; linux,code=<0x198>; gpios=<0x0b 0x01 0x01>; }` → PIO1，低有效（360T7 phandle 0x0a → DS100 U-Boot 0x0b）。
  - `mesh-button { label = "mesh"; linux,code=<0x109>; gpios=<0x0b 0x00 0x01>; }` → PIO0，低有效；WPS/MESH 为同一物理键，按参考版使用 `mesh` 标签，不再有高有效 wps 节点。
- `uboot-mtk-20250711/cmd/glbtn.c`：在解析 env 前无条件加入 reset 与 mesh 两个 by-label 检查项；旧 u-boot-env 中任何 `glbtn_key`（包括旧值或 none）都不能屏蔽这两个硬件键。环境指定的额外键/GPIO 仍照常追加；更新了 help 文本。这比参考版仅 reset 兜底更稳健：reset+mesh 都兜底。
- 同时快照 mtd_layout fallback、failsafe core/upgrade、ATF 配置等既有 DS100 改动。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`。
- 唯一 V11 FIP：986,208 字节，MD5 `e13f5c1964ada56472cb8e9050770e17`，SHA-256 `b63692ab07f5cb5a602501c94d9e3f4d1045352bd7085f045125207575416612`。
- 配套 BL2：172,544 字节，MD5 `a886ecb4522d2e900f64687152f90034`，SHA-256 `4fb6f76fb3e55d3950607d41f7f63609571d20ae54c978ace3145467c7af11d3`。U-Boot 944,368 字节、DTB 11,936 字节。
- 2026-12-31 本地 Docker 编译验证：解编译只有 reset-button、mesh-button 两节点，均低有效、`bootph-all` 在位；DTB 字节在 u-boot.bin 及 FIP，u-boot.bin 也在 FIP；u-boot.bin 含新增 glbtn 兜底 help 字符串“DS100 always checks the hardware reset and mesh keys as a fallback.”，确认不是旧 glbtn 构建。仅 256 MiB NAND、V2 固件配 230m。参考 FIP 在 360T7 已可进 Web；本 V11 尚待 DS100 实机确认。
- 版本：V1 旧 → V2/V3–V5 撤回 → V6–V8 未发布 → V9 实机失败撤回 → V10 未发布 → **V11 当前** → 下次 V12；固件当前 V2、下次 V3。

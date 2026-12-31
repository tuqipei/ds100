# Dinstar DS100 更新记录

更新日期：2026-12-31（Asia/Shanghai）  
当前版本：**FIP V9（一个文件，同时支持原厂 RESET 与 WPS/MESH 两键进入 U-Boot Web）**；ImmortalWrt 当前已发布 V2，下一次重编按规则升 V3。

## 2026-12-31（最终合并）：单个 FIP V9 同时支持 RESET 与 WPS/MESH

- 用户要求把 reset、wps、mesh 合成一个文件。原厂 DTB 证明只有两个物理键：reset（PIO1 低有效）与 WPS/MESH（PIO0 高有效），没有独立 mesh GPIO。因此只构建 **一个 FIP V9**，其 U-Boot `gpio-keys` 同时包含 `button-reset` 与 `button-wps` 两个节点；WPS/MESH 共用 PIO0，按任一实体键均由共享的 `button-wps` 节点识别。不再有分开的 reset/wps/mesh FIP 或 `variants/`。
- 原厂证据：`default-workspace/original-backups/20261225/DS100_固件备份_20261225/05_设备树/` 的 `firmware.dtb/dts`、`live.dtb/dts`、`firmware-roundtrip.dtb`、`roundtrip.dtb/dts` 一致：reset `gpios=<0x0d 0x01 0x01>`（低有效）、wps `gpios=<0x0d 0x00 0x00>`（高有效）。U-Boot GPIO controller 子节点 phandle `0x0b`，故映射为 `<0x0b 0x01 0x01>`、`<0x0b 0x00 0x00>`。`bootph-all` 确保 `gpio-keys` 保留在 U-Boot 控制 DTB。
- 版本处理：V2 撤回删除；V3/V4/V5 错用全低有效，实机无法触发，撤回删除；V6/V7/V8 是按原厂极性分别编译的三个单键版，未发布，被本次合并版取代。**当前唯一发布为 V9；下一次新编译从 V10 开始**；固件仍当前 V2，下次重编 V3。旧号不复用。
- U-Boot 源 `tuqipei/bl-mt798x-dhcpd:ds100-fip` 新 commit `02ac9ae1c640a1c76605135793186a1af897cdb6`（父 `68fa3510…`）：两份 `mt7981-ds100.dts` 均在同一 `gpio-keys/bootph-all` 下定义 reset 与 wps 两节点。工作流 `build-fip.yml` 改为单 job `DS100_VERSION=V9`，不再 matrix：下载该 commit → 断言两原厂节点/键码/极性/`bootph-all`/无独立 mesh 节点 → 构建 → 解编译 DTB 复核 → 收集唯一 FIP 与 BL2。
- 本地 Docker Linux 编译成功（未触发 Actions）：FIP `DS100_V9_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-6fbd67dfd6b03905d2ca9cbbb484bf73.bin`，985,952 字节，MD5 `6fbd67dfd6b03905d2ca9cbbb484bf73`，SHA-256 `8f9a54453642afbf2eec58e8a51de97f51a8cdf4c605bdd48e5993a384cdbd78`。
- 配套 BL2 `DS100_V9_bl2-mt7981_ds100_SP2.bin`，172,544 字节，MD5 `71073acea1c80dc398fef73585ab1f58`，SHA-256 `72104fc71d7a51eddba94ab33553ceeff1a051ba8a785579a7bb41f43397e67f`。U-Boot 944,112 字节，DTB 11,936 字节。
- 静态验证：解编译 DTB 有且仅有 `button-reset`（label reset，code 0x198，`gpios=<0x0b 0x01 0x01>` 低有效）与 `button-wps`（label wps，code 0x211，`gpios=<0x0b 0x00 0x00>` 高有效）；`bootph-all` 在位；DTB 字节在 `u-boot.bin` 与最终 FIP，`u-boot.bin` 也在 FIP。MD5 与文件名一致。尚未取得本版实机确认；若仍失败请保留串口日志。
- 使用提示：上电后一直按住目标键，直到 U-Boot `glbtn` 完成约 4 秒计数并启动 httpd；建议上电后至少保持 10 秒（旧指引上电满 4 秒就松开可能早于 glbtn 开始计时）。
- 新 Release：`ds100-fip-v9-20261231`（唯一 FIP V9 + BL2、说明、校验、bundle）。V2、V3–V5 的 Release/tag/资产已删除；V6–V8 未发布。

## 2026-12-31（历史更正与撤回）

- **原厂极性与低有效误配**：此前一度把 reset/wps/mesh 全部设为 `GPIO_ACTIVE_LOW`（V3–V5）并发布，实机不能触发。原厂 firmware/live/roundtrip DTB 明确 WPS 为高有效，故 V3–V5 撤回，V2 也撤回。U-Boot `68fa3510…`、ImmortalWrt `685c1c80…` 已恢复 WPS 高有效；这些提交保留在合并 V9 来源历史中。
- ImmortalWrt `ds100-firmware`：`090a1f93…` 增加 qfirehose 支持（vendored `package/qfirehose/` `1.4.17-r1`、`filogic.mk` 选择、workflow 断言/manifest/apk 收集）；后曾错误低有效（`52978c90…`），现由 `685c1c80…` 恢复原厂 WPS 高有效。当前 workflow pin `685c1c80…`，仅源码修正，未重编固件；下一次重编仍应为 V3。
- FanchmWrt/OpenWrt 支持已删除：删除其三个 workflow、旧 `files/`、`files-v2/fanchmwrt-ds100/`、`docs/DS100_V1_RELEASE.md`；GitHub 仓库由 `ds100-openwrt` 更名 `ds100`；历史 Release 旧目标固件仅归档，不再维护。
- 历史核对：旧 FIP V1 `…md5-931f7642e952f2031d283c1a9fa6641f.bin`，988,968 字节，SHA-256 `d51ed6a5081c0c56ea7dde60eef68e7f1a8bbb2e5c9c8d03c3792c031919c3ed`；旧 BL2 SHA-256 `0ccccfa825c8a18b87b067f5c062708fa5b8e5aa05d2e2a7e3e446e689cb1d64`。已被合并 V9 取代。
- 2026-12-29 V2 固件曾提供 ImmortalWrt 与 FanchmWrt（QModem、中文、USB 模式）；FanchmWrt 已移除，旧 V2 Release 仅归档。2026-12-28 V1 曾提供 OpenWrt、FanchmWrt 固件和 V1 FIP，OpenWrt/FanchmWrt 已删除。

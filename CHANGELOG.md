# Dinstar DS100 更新记录

更新日期：2026-12-31（Asia/Shanghai）  
当前版本：**FIP V6 reset / V7 wps / V8 mesh（按原厂 DTB 极性，单键 Web failsafe）；ImmortalWrt 已发布 V2，下一次重编按规则升 V3**

## 2026-12-31（再次更正）：按原厂 DTB 恢复极性，重新构建 FIP V6–V8

用户提供原始备份 `default-workspace/original-backups/20261225/DS100_固件备份_20261225/05_设备树/` 的 `firmware.dtb/dts`、`live.dtb/dts`、`firmware-roundtrip.dtb`、`roundtrip.dtb/dts`。全部一致显示：

- `reset`：`linux,code=<0x198>`，`gpios=<0x0d 0x01 0x01>` → PIO1，`GPIO_ACTIVE_LOW`。
- `wps`：`linux,code=<0x211>`，`gpios=<0x0d 0x00 0x00>` → PIO0，**`GPIO_ACTIVE_HIGH`**。无独立 mesh 节点/GPIO。
- 原厂 pio phandle 为 `0x0d`；U-Boot gpio controller 子节点 phandle 为 `0x0b`，故 U-Boot 引用 reset `<0x0b 0x01 0x01>`，wps/mesh `<0x0b 0x00 0x00>`。
- **撤回 V2、V3、V4、V5**：V3–V5 错误地把所有键设为低有效，实机无法触发；V2 同样撤回。其 Release、tag、二进制均已删除，旧版本号不复用。
- U-Boot `ds100-fip` 新 commit `68fa351005349d4218e8b31a7177e57930dd458c`（父 `9584f573…`）：WPS 恢复原厂高有效，两份 DTS 的 `gpio-keys` 增加 `bootph-all`，确保节点保留在 U-Boot 控制 DTB。
- ImmortalWrt `ds100-firmware` 新 commit `685c1c807b089185b18979466c3b93303dad7fca`（父 `52978c90…`）：Linux DTS 的 WPS 恢复 `GPIO_ACTIVE_HIGH`，与原始 DTB 一致；`090a1f93…` 的 qfirehose 支持保留。workflow `OPENWRT_REF` 已更新。此为源码修正，**未重新编译或发布固件二进制**。
- **本批新版本为 V6 reset、V7 wps、V8 mesh**（下一批从 V9 开始；固件仍为当前 V2、下次重编 V3）。每版 FIP 只含对应一个 `gpio-keys` 子节点并含 `bootph-all`。

| 版本 | 触发键 | DTS 节点 / 键码 | GPIO / 极性 | FIP 大小 | FIP MD5 | FIP SHA-256 |
|---|---|---|---|---|---:|---|---|
| V6 | reset | `button-reset` / `0x198` | PIO1 低有效 `<0x0b 0x01 0x01>` | 985,872 | `f46dd07d4b55addc2bf292f65d877f9d` | `82334654ab4ed9b8e9f8fa68d087af5dfd9403c06c610445aacda85a8def3bdd` |
| V7 | wps | `button-wps` / `0x211` | PIO0 高有效 `<0x0b 0x00 0x00>` | 985,872 | `020d8cbb6203fb39c6c7ed04fd883b33` | `8536f418d38520f274cc97779698eaa83026efef7acdcc18d54ed2a2baa0e7d6` |
| V8 | mesh | `button-mesh` / `0x109` | PIO0 高有效 `<0x0b 0x00 0x00>` | 985,872 | `6963c8a79cd084dd8077717a84bc73af` | `34350becc33c9396ff72fecaa2b5f61a99adff774804f574931b8c9988356f88` |

- 配套 BL2 均 172,544 字节，每次编译哈希不同，按包配对：
  - V6 reset：MD5 `8aebd6cda189cb828f9afce18d36ecd4`，SHA-256 `3bc09bc2d91e7808361f2df92e91b46446f2c216440aa0d3b682630787ea6f21`
  - V7 wps：MD5 `ee7069319d1af1abdd9ea6df5e80fc1a`，SHA-256 `9d1bc6047877683a32c500d32ef7171e0351dea9a9181abeaa7d1b4e48856eb2`
  - V8 mesh：MD5 `9de01052e74e408080e57c82a0a3990b`，SHA-256 `278589159026b25b82f21b1fb74464ef3ce84d33ce2ad384c40b20bc2c2af6ee`
- 本地 Docker Linux 编译成功（未触发 Actions）。验证：解编译 DTB 单节点，reset flags1/低有效、wps&mesh flags0/高有效，与原厂一致；`bootph-all` 在位；DTB 字节在 `u-boot.bin` 和 FIP 中、`u-boot.bin` 在 FIP 中；MD5 与文件名一致。
- workflow `.github/workflows/build-fip.yml` 更新为 matrix V6 reset → V7 wps → V8 mesh，`max-parallel: 1`；`BL_REF=68fa351…`；断言对应 GPIO/极性/键码/单节点/`bootph-all`，并解编译复核。artifact：`ds100-V6-reset-fip`、`ds100-V7-wps-fip`、`ds100-V8-mesh-fip`。
- 新 Release：`ds100-fip-v6-v8-20261231`；使用说明强调按住直到串口计数完成并启动 httpd（建议上电后至少 10 秒）。尚未获得本批实机确认。

## 2026-12-31（已撤回）：错误全低有效的 V3–V5

- 曾把 reset、wps、mesh 全部设为 `GPIO_ACTIVE_LOW` 并发布 `ds100-fip-v3-v5-20261231`。根据原厂 DTB/DTS，WPS 应为高有效；实机无法进入 Web。整个批次已撤回，Release/tag/资产删除。相关文档仅保留为历史记录。

## 2026-12-31（早前）：仓库更名、删除 FanchmWrt/OpenWrt、qfirehose 支持

- GitHub 仓库由 `tuqipei/ds100-openwrt` 更名为 `tuqipei/ds100`。
- 删除 FanchmWrt/OpenWrt 支持：删除 `build-firmware-v1-fanchmwrt.yml`、`build-firmware-v1-openwrt.yml`、`build-firmware-v2-fanchmwrt.yml`、旧 `files/`、`files-v2/fanchmwrt-ds100/`、`docs/DS100_V1_RELEASE.md`；当前只保留 ImmortalWrt 与 FIP workflow。历史 Release 旧 FanchmWrt/OpenWrt 资产仅归档。
- ImmortalWrt 分支 `ds100-firmware` commit `090a1f930cbdcfd8774f9d891c97e26011cdd8b1`：新增 vendored `package/qfirehose/`（`1.4.17-r1`，源 `tuqipei/qfirehose@81b0964`，C 源对应 `nippynetworks/qfirehose@fbbb4fe`），`filogic.mk` 的 DS100 包列表加入 qfirehose；workflow 增加 `CONFIG_PACKAGE_qfirehose=y`、源码/manifest 断言并收集 qfirehose apk。2026-12-29 的 V2 release 不含 qfirehose，下一次固件重编应为 V3。
- 最早 WPS-only FIP V2：Release/tag/资产已撤回删除；旧 FIP V1（仅历史核对）为 `DS100_V1_fip-…md5-931f7642e952f2031d283c1a9fa6641f.bin`，988,968 字节，SHA-256 `d51ed6a5081c0c56ea7dde60eef68e7f1a8bbb2e5c9c8d03c3792c031919c3ed`；旧 BL2 SHA-256 `0ccccfa825c8a18b87b067f5c062708fa5b8e5aa05d2e2a7e3e446e689cb1d64`。已被取代。

## 历史摘要（旧目标已移除）

- **2026-12-29**：V2 曾提供 ImmortalWrt 与 FanchmWrt 两种固件。FanchmWrt 已删除，旧 V2 发布说明不再维护。
- **2026-12-28**：V1 曾提供 OpenWrt、FanchmWrt 固件和 V1 FIP。OpenWrt/FanchmWrt 已删除；旧 FIP V1 已由当前 V6–V8 取代。
- 旧 Release 中 FanchmWrt/OpenWrt 二进制仅作历史归档，与当前 workflow 无关。

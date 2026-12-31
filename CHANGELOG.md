# Dinstar DS100 更新记录

更新日期：2026-12-31（Asia/Shanghai）  
当前版本：**FIP V3 reset / V4 wps / V5 mesh（全部低电平有效、单键 Web failsafe）；ImmortalWrt 固件仍为已发布 V2，下一次重编按规则升 V3**

## 2026-12-31（后续）：reset / wps / mesh 三个单键 FIP V3–V5；修正全部按键为低有效

### 版本与更正

- **V2 撤回**：先前发布的 FIP V2 仅支持 WPS，且把 WPS 误配成 `GPIO_ACTIVE_HIGH`。按最新硬件确认，**DS100 全部按键均为低电平有效**。V2 Release、tag、二进制已删除，不再提供下载或使用；版本号不复用。
- **FIP 版本按顺序递增**：旧 V1 → V2（已撤回）→ 本次 **V3 reset**、**V4 wps**、**V5 mesh**。下一次重新编译 FIP 必须从 **V6** 开始。
- **固件独立编号**：当前已发布 V2 不变；下一次重编固件应升为 **V3**（不可再用 V2 发布新二进制）。
- 基础 U-Boot 源分支 `tuqipei/bl-mt798x-dhcpd:ds100-fip` 新 commit：`9584f573d0bc98e7fd72876f50f4194dd49fce9e`（父 `ce7abae9cd87d241da0fa81eaf45dda930dee234`），修正两份 `mt7981-ds100.dts` 的 WPS 键为 PIO0 `GPIO_ACTIVE_LOW`（`0x0b 0x00 0x01`）。
- 同步修正 Linux DTS：`tuqipei/immortalwrt:ds100-firmware` 新 commit `52978c90e6d0e4168a5730ff88362919181ef765`（父 `090a1f93…`）把 `mt7981b-dinstar-ds100-256m.dts` 的 `button-wps` 改为 `GPIO_ACTIVE_LOW`；workflow 的 `OPENWRT_REF` 已更新。本次只改源码/固定引用，**未重新编译或发布固件二进制**；下一次固件重编按规则为 V3。
- 原始固件/Linux DTS 只定义 reset（PIO1）与 wps（PIO0，原记录高有效）；无独立 mesh GPIO 资料。按最新确认全部低有效，故 `mesh` 变体将同一 WPS/MESH 物理键（PIO0，低有效）标为 `mesh`、键码 `BTN_9=0x109`；若存在独立 mesh GPIO 需另行提供引脚。

### 三个单键变体（每个 FIP 只含一个 `gpio-keys` 子节点）

| 版本 | 触发键 | 节点 / 键码 | GPIO | FIP 大小 | FIP MD5 | FIP SHA-256 |
|---|---|---|---|---:|---|---|
| V3 | reset | `button-reset` / `KEY_RESTART=0x198` | PIO1 低有效 `0x0b 0x01 0x01` | 985,872 | `e2e033412b6991c1cf41315fd1d3dfa9` | `9023be1f0bf3b103488d0c828ac24a03da9553dd2cb00590395e905be1033a99` |
| V4 | wps | `button-wps` / `KEY_WPS_BUTTON=0x211` | PIO0 低有效 `0x0b 0x00 0x01` | 985,856 | `02f0e46136a0317c5d6cf2c4a2069663` | `5fb75821bfb64d36b5b6aec2203b2587c7eb68932485028b8a4828da1c2b3432` |
| V5 | mesh | `button-mesh` / `BTN_9=0x109` | PIO0 低有效 `0x0b 0x00 0x01` | 985,856 | `e2478d02bc427ff6c0cbd627a9d73bbb` | `ab9bd61859712724641071e4db4a94c2a36f7cacb6298be514a621a175c5c1ea` |

- 配套 BL2 均为 172,544 字节，但各次构建哈希不同（必须用每包内配对）：
  - V3 reset：MD5 `5d92bad0545dfb62bf8ba53a62622cfe`，SHA-256 `f2096ed82ef343dce919af849f6911efc7bca5ea96524d009b266176baf7b572`
  - V4 wps：MD5 `2c514c931dffa01bbc38e182a4f21d1f`，SHA-256 `12a8e688772583435ebd67ac65e69152a8d1dd2f63b847001200d4a66184c24a`
  - V5 mesh：MD5 `8c8a0ca383bf9eb3e5188ab03fddd36e`，SHA-256 `086a36243a58256805bd8917d8f84e6374cafbeaa0bdc9ab680adad73dc73900`
- 本地 Docker Linux 编译成功（未触发 Actions）。自动验证：解编译 U-Boot DTB 仅含对应一个按键节点，`gpios` 第三项均为 `0x01`（低有效）；DTB 字节同时存在于 `u-boot.bin` 与该 FIP，`u-boot.bin` 也在 FIP 中；FIP 文件名 MD5 与哈希一致。尚未实机按键验证。
- workflow 文件改为 `.github/workflows/build-fip.yml`：matrix 按 `reset(V3) → wps(V4) → mesh(V5)` 顺序 `max-parallel: 1` 分别构建，覆盖两份 DTS 为 `files-v2/bl-mt798x-dhcpd/variants/mt7981-ds100-<key>.dts`；断言单节点、键码、低有效；artifact 名分别为 `ds100-V3-reset-fip`、`ds100-V4-wps-fip`、`ds100-V5-mesh-fip`，每个任务的产物/日志带 `DS100_V<ver>_<key>_` 前缀。
- 新 Release：`ds100-fip-v3-v5-20261231`（FIP V2 tag/release 已删除）。

## 2026-12-31（早前）：仓库更名、删除 FanchmWrt/OpenWrt、qfirehose 支持、首个 WPS FIP

- GitHub 仓库由 `tuqipei/ds100-openwrt` 更名为 `tuqipei/ds100`（旧 URL 重定向）。
- 删除 FanchmWrt/OpenWrt 支持：删除 `build-firmware-v1-fanchmwrt.yml`、`build-firmware-v1-openwrt.yml`、`build-firmware-v2-fanchmwrt.yml`、旧 `files/`、`files-v2/fanchmwrt-ds100/`、`docs/DS100_V1_RELEASE.md`；当前只保留 ImmortalWrt 固件与 FIP workflow。历史 Release 中旧 FanchmWrt/OpenWrt 二进制仅归档。
- ImmortalWrt 分支 `ds100-firmware` 新 commit `090a1f930cbdcfd8774f9d891c97e26011cdd8b1`：新增 vendored `package/qfirehose/`（`1.4.17-r1`，源 `tuqipei/qfirehose@81b0964`，C 源对应 `nippynetworks/qfirehose@fbbb4fe`），`filogic.mk` 的 DS100 包列表加入 qfirehose；workflow 增加 `CONFIG_PACKAGE_qfirehose=y`、源码/manifest 断言并收集 qfirehose apk。2026-12-29 的 V2 release 不含 qfirehose，下一次固件重编应为 V3。
- 早期 FIP 曾新增 WPS `gpio-keys` 节点并发布 V2；由于按键电平使用 `GPIO_ACTIVE_HIGH` 与硬件确认不符，已由上述 V3–V5 全部低有效构建取代并撤回 V2。
- 历史旧 FIP V1（仅历史核对）：`DS100_V1_fip-…md5-931f7642e952f2031d283c1a9fa6641f.bin`，988,968 字节，SHA-256 `d51ed6a5081c0c56ea7dde60eef68e7f1a8bbb2e5c9c8d03c3792c031919c3ed`；旧 BL2 SHA-256 `0ccccfa825c8a18b87b067f5c062708fa5b8e5aa05d2e2a7e3e446e689cb1d64`。已被取代。

## 历史摘要（旧目标已移除）

- **2026-12-29**：V2 曾提供 ImmortalWrt 与 FanchmWrt 两种固件（QModem、中文、USB 模式）。FanchmWrt 已删除，旧 V2 发布说明不再维护。
- **2026-12-28**：V1 曾提供 OpenWrt、FanchmWrt 固件和 V1 FIP。OpenWrt/FanchmWrt 已删除；旧 FIP V1 已由 2026-12-31 的 V3 reset / V4 wps / V5 mesh 取代。
- 旧 Release 中的二进制（含 FanchmWrt/OpenWrt 资产）仅作历史归档，与当前 workflow 无关。

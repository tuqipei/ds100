# Dinstar DS100 更新记录

更新日期：2026-12-31（Asia/Shanghai）
当前版本：**ImmortalWrt 固件 V2（qfirehose 已接入，下次重编升 V3）；FIP/BL2 V2 支持 WPS 键进入 Web failsafe**

历史记录中的 FanchmWrt/OpenWrt 支持已移除；当前仓库只维护 ImmortalWrt 固件和 FIP/BL2。

## 2026-12-31：仓库更名、删除 FanchmWrt/OpenWrt、qfirehose 支持、WPS FIP V2

### 仓库

- GitHub 仓库由 `tuqipei/ds100-openwrt` 更名为 `tuqipei/ds100`（旧 URL 由 GitHub 重定向）。README、文档、workflow、版本元数据统一使用新仓库地址。
- **删除 FanchmWrt 与 OpenWrt 支持**：
  - 删除 `build-firmware-v1-fanchmwrt.yml`、`build-firmware-v1-openwrt.yml`、`build-firmware-v2-fanchmwrt.yml`；
  - 删除旧 `files/`（V1 的 OpenWrt、FanchmWrt、LuCI、bl 快照）、`files-v2/fanchmwrt-ds100/`、`docs/DS100_V1_RELEASE.md`；
  - 当前仅保留 `build-fip-v2.yml` 和 `build-firmware-v2-immortalwrt.yml`。
- 历史 Release 中的旧 FanchmWrt/OpenWrt 二进制仅作归档，不再维护；不再发布或构建这两种固件。

### ImmortalWrt V2（qfirehose 支持）

- ImmortalWrt 分支 `ds100-firmware` 新 commit：`090a1f930cbdcfd8774f9d891c97e26011cdd8b1`（父提交 `62e85f661a37482d67ae06f1d8fee2621de6b669`）。
- 新增 `package/qfirehose/`：将 `tuqipei/qfirehose@81b09648e8a958416bc0244cf0bd2a7530b34ecb` 的源码 vendored 到 `package/qfirehose/src`，`1.4.17-r1`；C 源码对应安全版本 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`，构建时无需联网克隆。
- `target/linux/mediatek/image/filogic.mk` 的 DS100 256m `DEVICE_PACKAGES` 增加 `qfirehose`（安装在 `/usr/bin/qfirehose`）。
- `build-firmware-v2-immortalwrt.yml`：
  - `OPENWRT_REF` 更新为 `090a1f930cbdcfd8774f9d891c97e26011cdd8b1`；
  - 源码检查新增 `package/qfirehose/Makefile`、`package/qfirehose/src/qfirehose.c`、`filogic.mk` 包含 `qfirehose`；
  - `.config` 显式增加 `CONFIG_PACKAGE_qfirehose=y` 并在 defconfig 后断言；
  - Collect 断言 manifest 含 `qfirehose`，并将 qfirehose/qmodem `.apk` 收集到 `out/packages/`。
- qfirehose 是 Quectel 5G 模组 EDL 刷写工具，仅作者在 RM520N-GL 上验证；必须使用与模组型号/版本完全匹配的固件，刷错/断电可能变砖。它不是刷写 DS100 主固件的工具。
- 2026-12-29 的 V2 release 二进制早于 qfirehose 接入，不含 qfirehose；**下一次重编固件应按顺序升为 V3**，不能继续用 V2 发布新二进制。此前本地 qfirehose 验证构建结果不作为本次 Release 资产。
- 2026-12-30 的源码快照说明：`files-v2/immortalwrt/` 现包含 qfirehose 包及修改后的 `filogic.mk`。

### FIP / BL2 V2（WPS 键进入 U-Boot Web failsafe）

- `tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip` 新 commit：`ce7abae9cd87d241da0fa81eaf45dda930dee234`（父提交 `15099371764c6092c4439c0b527383aa89270afc`）。
- 在两份 `mt7981-ds100.dts`（`arch/arm/dts/` 与 `dts/upstream/src/arm/arm/`）新增 `gpio-keys/button-wps`：`label="wps"`、`linux,code=<0x211>`（`KEY_WPS_BUTTON`）、`gpios=<0x0b 0x00 0x00>`（`&pio 0 GPIO_ACTIVE_HIGH`）。依据为 DS100 Linux DTS 的 WPS GPIO 定义。
- U-Boot 原已启用 `CMD_GL_BTN`、`BUTTON_GPIO`、`MTK_WEB_FAILSAFE`，启动时自动执行 `glbtn`（默认 `glbtn_key=reset,wps,mesh`）。加入节点后，**断电按住 WPS 键上电约 4 秒**即进入 Web failsafe；Web 默认地址 `192.168.1.1`，DHCP 自 `192.168.1.100` 起。原有启动失败自动进入、菜单进入方式保留。
- **本次 FIP 版本从 V1 升为 V2**；workflow 更名为 `build-fip-v2.yml`，artifact 为 `ds100-V2-fip`。后续每次重编 FIP 必须按顺序升为 V3、V4……，每次重编固件同样独立顺序递增（当前固件 V2，下一次为 V3）。
- `build-fip-v2.yml`：`BL_REF` 更新为 `ce7a…`；下载后断言 DTS 的 WPS 节点内容；编译后用 `dtc` 解编译 `uboot-mtk-20250711/dts/dt.dtb` 并断言 WPS 节点仍存在。
- **2026-12-31 本地 Docker Linux 编译成功**（未触发 Actions）：
  - U-Boot `u-boot.bin` 944,016 字节；
  - FIP `DS100_V2_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-aaebfe94fff95485a2aae74d9fe11a5c.bin` 985,856 字节；MD5 `aaebfe94fff95485a2aae74d9fe11a5c`；SHA-256 `a11a8e441af49b96e795d3be008a81e21487153fc0b9c1f82a34093c399e2d7b`；
  - BL2 `DS100_V2_bl2-mt7981_ds100_SP2.bin` 172,544 字节；MD5 `98389dc89c0c848e64462ac35901a6b8`；SHA-256 `3e99dc77894a03d55d896ed35b6785f5028d722278232392000e3f307f9746a7`；
  - 校验：DTB 中 `linux,code = <0x211>`、`gpios = <0x0b 0x00 0x00>`；DTB、`u-boot.bin`、最终 FIP 均含 WPS 节点；`CONFIG_OF_EMBED=y`；FIP 含 BL31/BL33；ATF `_NAND_NMBM=y`、FIP base `0x3c0000`/size `0x200000`。
- 旧 FIP V1 哈希（仅历史）：`DS100_V1_fip-…md5-931f7642e952f2031d283c1a9fa6641f.bin` 988,968 字节，SHA-256 `d51ed6a5081c0c56ea7dde60eef68e7f1a8bbb2e5c9c8d03c3792c031919c3ed`；旧 BL2 SHA-256 `0ccccfa825c8a18b87b067f5c062708fa5b8e5aa05d2e2a7e3e446e689cb1d64`。已由新版 WPS FIP/BL2 取代。
- 分区与限制不变：FIP/BL2 使用 UART/bootROM 写 BL2 `0x0`、FIP `0x3c0000`；仅 256 MiB NAND；V2 固件只有 256m profile，必须配 FIP 的 `230m` 布局，`120m` 无匹配固件，128 MiB NAND 不支持；bdinfo 和 MAC 规则沿用。

### 源码快照

- `files-v2/immortalwrt/package/qfirehose/` 与 `files-v2/immortalwrt/target/linux/mediatek/image/filogic.mk` 已加入。
- `files-v2/bl-mt798x-dhcpd/.../mt7981-ds100.dts` 两份副本已更新为 WPS 版本。
- `files-v2/fanchmwrt-ds100/`、旧 `files/` 已删除；`files-v2/README.md` 已同步。

## 历史摘要（旧目标已移除）

- **2026-12-29**：V2 曾提供 ImmortalWrt 与 FanchmWrt 两种固件（QModem、中文、USB 模式）。FanchmWrt 已删除，旧 V2 发布说明不再维护。
- **2026-12-28**：V1 曾提供 OpenWrt、FanchmWrt 固件和 V1 FIP。OpenWrt/FanchmWrt 已删除；旧 FIP V1 已由 2026-12-31 的 WPS FIP V2 取代。
- 旧 Release 中的二进制（含 FanchmWrt/OpenWrt 资产）仅作历史归档，与当前 workflow 无关。

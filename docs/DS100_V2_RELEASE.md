# DS100 V2 ImmortalWrt 固件说明（含 qfirehose）

更新日期：2026-12-31

本仓库的 V2 固件只支持 **ImmortalWrt**。FanchmWrt 和 OpenWrt 支持已于 2026-12-31 移除，对应的 workflow、源码快照和旧 V1 发布说明不再保留。

## 当前构建输入

| 输入 | 固定位置 |
|---|---|
| ImmortalWrt | `tuqipei/immortalwrt` 分支 `ds100-firmware`，commit `52978c90e6d0e4168a5730ff88362919181ef765`（在 qfirehose commit 之后修正 WPS 为低有效） |
| LuCI feed | `immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9` |
| Packages feed | `immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd` |
| QModem | `tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`，`3.4.0_rc3`，`qmodem` + `luci-app-qmodem-next` |
| qfirehose | 固定在 ImmortalWrt 源码 `package/qfirehose/` 中，`1.4.17-r1` |

`090a1f93…` 相对上一版 `62e85f66…` 增加 qfirehose 支持：新增 `package/qfirehose/`（源码快照来自 `tuqipei/qfirehose@81b09648e8a9`，C 源码对应安全版本 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`），并在 `target/linux/mediatek/image/filogic.mk` 的 DS100 设备包列表加入 `qfirehose`。其余 DS100 支持、QModem、中文 UI、USB 3.0 ↔ 2.0 切换、MAC 规则和分区布局沿用上一版。之后 `52978c90…` 按硬件确认把所有按键改为低有效，把 Linux DTS 的 `button-wps` 修正为 `GPIO_ACTIVE_LOW`；当前 workflow 已 pin 到该提交。**本次只修正源码和固定引用，未重新编译固件。**

## workflow 与产物

`.github/workflows/build-firmware-v2-immortalwrt.yml`，手动 `workflow_dispatch`，runner `ubuntu-latest`，超时 350 分钟。

workflow 会断言：

- 源码树包含 `package/qfirehose/Makefile` 和 `package/qfirehose/src/qfirehose.c`，且 `filogic.mk` 包含 `qfirehose`；
- `.config` 为 `CONFIG_PACKAGE_qfirehose=y`、`CONFIG_PACKAGE_qmodem=y`、`CONFIG_PACKAGE_luci-app-qmodem-next=y`、`CONFIG_PACKAGE_luci-app-ds100=y`、`CONFIG_PACKAGE_ds100=y`、`CONFIG_LUCI_LANG_zh_Hans=y`，并选择 5 个中文包；
- 最终 manifest 包含 `qfirehose`、`qmodem`、`luci-app-qmodem-next`、`ds100`、`luci-app-ds100`、5 个中文包；
- artifact `ds100-V2-immortalwrt-firmware` 的 `out/` 中收集 qmodem / qfirehose 相关 `.apk` 到 `packages/`，并生成 `sha256sums`。

产物文件名：

- `DS100_V2_ImmortalWrt_256m_squashfs-sysupgrade.bin`
- `DS100_V2_ImmortalWrt_256m_initramfs-kernel.bin`
- `DS100_V2_ImmortalWrt_256m.manifest`
- `packages/`（qmodem、qfirehose 等 apk）
- `sha256sums`

日志另存为 `ds100-V2-immortalwrt-build-log-<run_number>`。

> 当前 GitHub Release `ds100-v2-20261229` 的 ImmortalWrt 二进制是接入 qfirehose 和按键极性修正之前构建的，不含 qfirehose，且旧 DTS 把 WPS 记为高有效；该 Release 还含有已移除的 FanchmWrt 旧资产。下一次用修正后源码重编的固件应按规则升为 **V3**，不能继续用 V2 发布新二进制。

## qfirehose 使用与风险

`qfirehose` 用于通过 EDL/Firehose 协议升级 Quectel 5G 模组固件；**不是刷写 DS100 主固件的工具**。

```sh
mkdir -p /tmp/qfirehose-fw
# 将与你模组型号完全匹配的 Quectel 固件包解压到该目录
qfirehose -f /tmp/qfirehose-fw/
```

- 固件内路径：`/usr/bin/qfirehose`。
- 作者只在 Quectel RM520N-GL 上测试过；其他 EM/RM/RG 模组可能可用但未验证。
- 必须使用与模组型号/版本精确匹配的固件；错误固件、刷写中断或断电可能导致模组变砖。
- 源码包对应的 `1.4.17` 是安全基线；上游早期 `1.4.11` 有变砖风险，不在此构建中。
- 该工具为第三方专有工具（`PKG_LICENSE:=Proprietary`），源码及 `NOTICE` 随 ImmortalWrt 源码 `package/qfirehose/` 固定；请自行确认使用权限与合规性。
- 相关包文件也会收集在 artifact 的 `packages/` 中（典型文件名 `qfirehose-1.4.17-r1.apk`）。

## 设备与刷写约束

- 仅适用于 **256 MiB NAND** 的 DS100；V2 只有 `256m` profile，配合当前 FIP V3 reset / V4 wps / V5 mesh（各自配套 BL2）的 **`230m` 布局**（布局定义沿用 FIP V1）。
- 不使用 `120m` 布局的固件（不存在匹配的 V2 固件），不在 128 MiB NAND 上使用 V2 固件。
- V2 固件不构建 FIP/BL2；按键 FIP/BL2 由 `build-fip.yml` 单独维护，本次为三个单键、全部低电平有效的 V3 reset、V4 wps、V5 mesh。
- 固件与 FIP 版本独立、逐次递增：已发布固件 V2，下一次重新编译发布新固件时应升为 **V3**；FIP 当前 V3–V5，下一次重编从 **V6** 开始（V2 已撤回，不复用）。
- 首次启动后默认 root 密码为 `root`，请立即修改。
- 当前仓库不发布或重新构建 FanchmWrt/OpenWrt；旧 Release 中的相应资产仅归档，不再支持。

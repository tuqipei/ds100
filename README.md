# Dinstar DS100 自动化编译仓库（ImmortalWrt + 原厂 reset/wps FIP）

仓库地址：<https://github.com/tuqipei/ds100>（由 `tuqipei/ds100-openwrt` 改名）
更新记录：[CHANGELOG.md](CHANGELOG.md) · 固件说明：[docs/DS100_V2_RELEASE.md](docs/DS100_V2_RELEASE.md) · FIP 说明：[docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)

当前 **FIP V12** 发布页：<https://github.com/tuqipei/ds100/releases/tag/ds100-fip-v12-20261231>

## 当前维护范围

| workflow | 文件 | 产物 | 说明 |
|---|---|---|---|
| **Build DS100 V2 ImmortalWrt Firmware** | `.github/workflows/build-firmware-v2-immortalwrt.yml` | `ds100-V2-immortalwrt-firmware` | ImmortalWrt V2，QModem、中文、**qfirehose** |
| **Build DS100 FIP (original reset/wps nodes + verified fallback logic)** | `.github/workflows/build-fip.yml` | **`ds100-V12-fip`（唯一 FIP）** | 单个 FIP 合入用户指定的原厂 `reset`（低有效）与 `wps`（高有效）节点；glbtn 无条件检查 reset+wps，旧 env 不能屏蔽 |

FanchmWrt/OpenWrt 支持已删除。两个 workflow 均为 `workflow_dispatch`，push 不自动构建。Actions：<https://github.com/tuqipei/ds100/actions>。

### 版本规则

- FIP 独立编号、每次新编译/发布顺序 +1、不复用：V1 旧版；V2、V3–V5、V9 已撤回；V6–V8、V10 未发布；V11 用参考版 reset/mesh 低有效+兜底仍被本次用户指定 DTS 取代，已撤回；**V12 当前**；下一次从 **V13** 开始。
- ImmortalWrt 当前已发布 V2，下一次重编按规则升 V3；`ds100-v2-20261229` 为历史归档。

## 1. DS100 V2 ImmortalWrt 固件（含 qfirehose）

- ImmortalWrt：`tuqipei/immortalwrt` 分支 `ds100-firmware` @ `685c1c807b089185b18979466c3b93303dad7fca`
- LuCI feed：`immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9`
- Packages feed：`immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd`
- QModem：`tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`（`3.4.0_rc3`，`qmodem` + `luci-app-qmodem-next`）
- qfirehose：vendored 在 `package/qfirehose/`，`1.4.17-r1`；C 源 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`，经 `tuqipei/qfirehose@81b0964` 固定。

workflow 固定这些源码/feeds，显式选 `CONFIG_PACKAGE_qfirehose=y`、qmodem、luci-app-qmodem-next、ds100、luci-app-ds100、`CONFIG_LUCI_LANG_zh_Hans=y` 和 5 个中文包；defconfig 后再次断言，编译后断言 manifest 含 qfirehose/qmodem 并收集 qmodem/qfirehose `.apk`。产物 `DS100_V2_ImmortalWrt_256m_squashfs-sysupgrade.bin`、`…initramfs-kernel.bin`、`….manifest`、`packages/`、`sha256sums`、日志。

**qfirehose 只用于刷写 Quectel 5G 模组固件，不是刷写 DS100 主固件的工具。** 固件内 `/usr/bin/qfirehose`：将匹配的模组固件解压到 `/tmp/qfirehose-fw/` 后执行 `qfirehose -f /tmp/qfirehose-fw/`。仅在 RM520N-GL 验证；错配/断电可能使模组变砖；qfirehose 为第三方专有工具，详见 `files-v2/immortalwrt/package/qfirehose/`。V2 release 早于 qfirehose，不含它；下一次重编为 V3。

## 2. FIP V12：用户指定原厂 reset/wps 节点 + 可用参考 FIP 的 glbtn 兜底

用户指定的原厂节点（现已合入两份 `mt7981-ds100.dts` 的同一个 `gpio-keys/bootph-all`，标签与极性完全照原样）：

```dts
reset {
    label = "reset";
    linux,code = <0x198>;
    gpios = <0x0d 0x01 0x01>;   /* Linux phandle 0x0d；U-Boot 写 0x0b：<0x0b 0x01 0x01> */
};

wps {
    label = "wps";
    linux,code = <0x211>;
    gpios = <0x0d 0x00 0x00>;   /* Linux phandle 0x0d；U-Boot 写 0x0b：<0x0b 0x00 0x00> */
};
```

- `reset`：PIO1，**低有效**，`KEY_RESTART=0x198`；`wps`：PIO0，**高有效**，`KEY_WPS_BUTTON=0x211`。原厂 `pio` phandle 是 `0x0d`，但 DS100 U-Boot 的 GPIO controller 子节点 phandle 是 `0x0b`；若直接写 `0x0d` 会引用错误节点，所以仅把 phandle 改成 U-Boot 的 `0x0b`，标签/键码/极性/引脚与原厂完全一致。
- 参考可用 360T7 FIP（`…qihoo_360t7…5b5aef09…bin`）的 `glbtn` 有“reset 始终作为兜底检查项”的增强、启动时设默认 `glbtn_key=reset,wps,mesh`。V12 保留这个兜底思路并适配原厂节点：`cmd/glbtn.c` 在读取 env 之前**无条件加入 reset 与 wps 两个硬件检查项**，再追加 env 中额外指定的键/GPIO。旧 u-boot-env 中任何 `glbtn_key`（含旧值或 none）都不能屏蔽这两个恢复键。glbtn help 更新为新标签。
- **单个 FIP、单个 DTB、一个 `gpio-keys`，两个子节点 `reset`、`wps`**。WPS 与 MESH 为同一物理 PIO0 键，按原厂节点以 `wps` 标签/高有效处理。V11 的参考版 `reset-button`+`mesh-button` 双低有效方案与用户指定原厂节点不一致，已撤回；V12 为最终当前版。
- 使用：断电 → 按住 **RESET 或 WPS/MESH** → 上电后持续按住，直到 U-Boot 串口完成 `is pressed for: 4 second(s)` 并启动 httpd；建议上电后至少保持 **10 秒**，不能满 4 秒就松开。网线接 LAN，访问 `http://192.168.1.1/`（DHCP 从 `192.168.1.100` 起）。正常启动不要按键；原有失败自动进入/菜单进入 Web 保留。若仍失败请保留完整串口日志（重点 `glbtn: checking …`、`is pressed for`）。
- 固定源码：`tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip` @ `a205ef630f1f6038e3b739a8fe847a6775e5d02f`（父 `37e810a0…`）。快照含两份合并 DTS 与 `uboot-mtk-20250711/cmd/glbtn.c`。
- `.github/workflows/build-fip.yml` 单 job、`DS100_VERSION=V12`、`BL_REF=a205ef63…`：断言 reset/wps 节点、键码、GPIO 0x0b 01 01 与 0x0b 00 00、对应低/高有效、`bootph-all`、无 mesh-button；断言 glbtn.c 的无条件 reset/wps 兜底与 help；构建后解编译 DTB 复核；收集唯一 FIP+BL2，artifact `ds100-V12-fip`。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`。ATF `_NAND_NMBM=y`、FIP base `0x3c0000`/2MiB。U-Boot 944,352 字节、DTB 11,920 字节；解编译只有 reset、wps 两节点，GPIO/极性/键码与用户节点一致（phandle 按 U-Boot 转换）；DTB→`u-boot.bin`→FIP 嵌入链成立；u-boot.bin 含新兜底字符串 `DS100 always checks the hardware reset and wps keys as a fallback.`。尚未实机确认。
- 完整 V12 FIP/BL2 哈希见 [docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)。

### 刷写约束

BL2→`0x0`（1MiB），u-boot-env `0x100000`，Factory `0x180000`，bdinfo `0x380000`，FIP→`0x3c0000`（2MiB），ubi `0x5c0000` 起。仅 **256 MiB NAND DS100**；当前 V2 ImmortalWrt 仅 `256m` profile，必须选 **`230m`** 布局；`120m` 无匹配固件，128MiB NAND 不支持。用同包 FIP+BL2；不要把 FIP 当普通固件写。

## 3. 固定源码总表

| 组件 | 仓库 | 分支 | commit |
|---|---|---|---|
| ImmortalWrt（下次重编） | `tuqipei/immortalwrt` | `ds100-firmware` | `685c1c807b089185b18979466c3b93303dad7fca` |
| QModem | `tuqipei/QModem` | `main` | `cf4185da37e4b4c55d91508b359baaccb0ed8a86` |
| LuCI feed | `immortalwrt/luci` | — | `d350e7c51abb1a82488bc9c90ba65e4c5604e8b9` |
| Packages feed | `immortalwrt/packages` | — | `2ae29a3b91592a597af54299b48e99dd47d888fd` |
| FIP / BL2（V12） | `tuqipei/bl-mt798x-dhcpd` | `ds100-fip` | `a205ef630f1f6038e3b739a8fe847a6775e5d02f` |

## 4. MAC 与 bdinfo

接口 MAC 由 bdinfo 偏移 `0xde00` 的 6 字节基址派生（GMAC0=base，GMAC1=+1，LAN=+2，WAN=+3，WiFi2.4G=+4，WiFi5G=+5）。`bdinfo/TR3000.mtd3.bdinfo.bin` 与 `bdinfo/DS100_bdinfo_256KiB.bin` 为 256 KiB 备份（SHA-256 `24424c1d92aa7f4ef9fa2d36063ecc13982060bdaa7c758ae82f2e1e67b1e690`），仅设备端参考，不编入固件。默认 root 密码 `root`，首次登录后立即修改。

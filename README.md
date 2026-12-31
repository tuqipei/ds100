# Dinstar DS100 自动化编译仓库（ImmortalWrt + 合并按键 FIP）

仓库地址：<https://github.com/tuqipei/ds100>（由 `tuqipei/ds100-openwrt` 改名）
更新记录：[CHANGELOG.md](CHANGELOG.md) · 固件说明：[docs/DS100_V2_RELEASE.md](docs/DS100_V2_RELEASE.md) · FIP 说明：[docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)

当前合并版 **FIP V9** 发布页：<https://github.com/tuqipei/ds100/releases/tag/ds100-fip-v9-20261231>

## 当前维护范围（2026-12-31）

| workflow | 文件 | 产物 | 说明 |
|---|---|---|---|
| **Build DS100 V2 ImmortalWrt Firmware** | `.github/workflows/build-firmware-v2-immortalwrt.yml` | `ds100-V2-immortalwrt-firmware` | ImmortalWrt V2，含 QModem、简体中文、USB 模式切换和 **qfirehose** |
| **Build DS100 FIP (reset + WPS/MESH combined)** | `.github/workflows/build-fip.yml` | **`ds100-V9-fip`（一个 FIP）** | 单个 FIP 同时包含 RESET 与 WPS/MESH 两个原厂物理键节点，任一键按住即可进入 U-Boot Web failsafe |

**FanchmWrt 与 OpenWrt 支持已删除**；对应 workflow、快照和旧 V1 发布说明已移除，历史 Release 旧固件仅归档。两个 workflow 均为 `workflow_dispatch`，**push 不会自动构建**。Actions：<https://github.com/tuqipei/ds100/actions>。

### 版本号递增规则

- FIP/BL2 与 ImmortalWrt 固件**独立编号**，每完成一次新编译/发布顺序 +1，不复用旧号。
- FIP：V1（旧版）→ V2（撤回）→ V3–V5（极性错误，实机无效，撤回）→ V6–V8（已编译但被合并版取代，未发布）→ **V9（当前：单个合并 FIP）** → 下一次从 **V10** 开始。
- 固件：V1 → **V2（当前已发布）** → **V3（下一次重编）** → V4 → …。`ds100-v2-20261229` 仍是历史归档。
- 每次递增同步 `DS100_VERSION`、文件名、artifact/Release、README/docs、`version.json`。

## 1. DS100 V2 ImmortalWrt 固件（含 qfirehose）

| 输入 | 固定位置 |
|---|---|
| ImmortalWrt 基础源码 | `tuqipei/immortalwrt` 分支 `ds100-firmware`，commit `685c1c807b089185b18979466c3b93303dad7fca` |
| LuCI feed | `immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9` |
| Packages feed | `immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd` |
| 5G/QModem | `tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`，`3.4.0_rc3`，`qmodem` + `luci-app-qmodem-next` |
| qfirehose | vendored 在 ImmortalWrt `package/qfirehose/`，`1.4.17-r1`；C 源对应 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`（经 `tuqipei/qfirehose@81b0964` 固定） |

- `files-v2/immortalwrt/`：DS100 的 ImmortalWrt 改动参考，含 `package/qfirehose/`、选择 qfirehose 的 `filogic.mk` 与 DS100 DTS。
- `files-v2/luci-app-ds100/`：DS100 信息页、USB 3.0 ↔ 2.0、中文翻译。
- `files-v2/bl-mt798x-dhcpd/`：U-Boot 快照，现只含一个合并的 `gpio-keys`（reset + wps）。
- `files-v2/README.md`：源码 pin 与极性更正记录。

workflow 固定上述源码/feeds，显式选择 `CONFIG_PACKAGE_qfirehose=y`、`CONFIG_PACKAGE_qmodem=y`、`CONFIG_PACKAGE_luci-app-qmodem-next=y`、`CONFIG_PACKAGE_luci-app-ds100=y`、`CONFIG_PACKAGE_ds100=y`、`CONFIG_LUCI_LANG_zh_Hans=y` 和 5 个中文包；defconfig 后再次断言，编译后检查 manifest 并把 qmodem/qfirehose `.apk` 收入 artifact 的 `out/packages/`。产物：`DS100_V2_ImmortalWrt_256m_squashfs-sysupgrade.bin`、`…initramfs-kernel.bin`、`….manifest`、`packages/`、`sha256sums`、日志。

**qfirehose 仅用于刷写 Quectel 5G 模组固件，不是刷写 DS100 主固件的工具。** 固件内路径 `/usr/bin/qfirehose`：

```sh
mkdir -p /tmp/qfirehose-fw
# 将与你模组型号/版本完全匹配的 Quectel 固件包解压到该目录
qfirehose -f /tmp/qfirehose-fw/
```

仅在 RM520N-GL 验证过；必须使用匹配的官方模组固件，刷错/断电可能使模组变砖。上游 v1.4.11 有变砖风险，本包固定 1.4.17 源码；它是第三方专有工具，详见 `files-v2/immortalwrt/package/qfirehose/`。

2026-12-29 的 V2 release 早于 qfirehose 接入，不含 qfirehose；下一次重编按规则应为 **V3**，不能继续用 V2 命名。

## 2. 合并版 FIP V9（一个文件支持 RESET 与 WPS/MESH）

### 原厂 DTB 证据与极性

用户指定的原始备份 `default-workspace/original-backups/20261225/DS100_固件备份_20261225/05_设备树/` 中 `firmware.dtb/dts`、`live.dtb/dts`、`firmware-roundtrip.dtb`、`roundtrip.dtb/dts` 全部一致显示：

| 物理键 | 原厂 Linux DTB 节点 | GPIO / 有效电平 | 键码 |
|---|---|---|---|
| RESET | `reset { label="reset"; linux,code=<0x198>; gpios=<0x0d 0x01 0x01>; }` | PIO1 / `GPIO_ACTIVE_LOW`（flag 1） | `KEY_RESTART=0x198` |
| WPS/MESH | `wps { label="wps"; linux,code=<0x211>; gpios=<0x0d 0x00 0x00>; }` | PIO0 / `GPIO_ACTIVE_HIGH`（flag 0） | `KEY_WPS_BUTTON=0x211` |

原厂没有独立 mesh 节点/GPIO。原厂 pio phandle `0x0d` 在 U-Boot 对应 GPIO controller 子节点 phandle `0x0b`，所以 U-Boot 节点引用为 reset `<0x0b 0x01 0x01>`、WPS/MESH `<0x0b 0x00 0x00>`。**此前把 WPS/mesh 改成低有效是错误的；V2、V3–V5 已全部撤回删除。V6–V8 是按原厂极性分别构建的三个单键版，用户要求合成一个文件，已改由本 V9 合并版取代且未发布。**

### V9 单个 FIP 内的节点

```dts
gpio-keys {
    compatible = "gpio-keys";
    bootph-all;

    button-reset {
        label = "reset";
        linux,code = <0x198>;      /* KEY_RESTART */
        gpios = <0x0b 0x01 0x01>;  /* PIO1, GPIO_ACTIVE_LOW */
    };

    button-wps {
        label = "wps";
        linux,code = <0x211>;      /* KEY_WPS_BUTTON */
        gpios = <0x0b 0x00 0x00>;  /* PIO0, GPIO_ACTIVE_HIGH */
    };
};
```

- 一个 DTB、一个 FIP 同时包含 RESET 与 WPS/MESH 两个物理键；`glbtn` 默认查找 `reset,wps,mesh`，找到对应节点即可触发，两个物理键任一按住都会进入 U-Boot Web。
- **mesh 与 wps 是同一个 PIO0 物理键**（原厂无独立 mesh GPIO），所以合并 DTB 只放一个共享的 `button-wps` 节点，不重复申请同一 GPIO。按机壳上的 WPS 或 MESH 键都是该键。若改版机有独立 mesh GPIO，需另行提供引脚。
- `bootph-all` 确保 `gpio-keys` 留在 U-Boot 控制 DTB 并尽早绑定。上一批低有效无法触发；本版恢复原厂极性，并延长按键保持时间指引。
- 使用：断电 → 按住 RESET **或** WPS/MESH 键 → 上电后**继续按住，直到 U-Boot 串口完成 `is pressed for: 4 second(s)` 计数并启动 httpd**（建议上电后至少保持 10 秒，不能上电满 4 秒就松手）。网线接 LAN，访问 `http://192.168.1.1/`（DHCP 从 `192.168.1.100` 起）。正常启动不要按键；原有升级失败/启动菜单进入 Web failsafe 保留。
- 本版已本地编译并静态验证：解编译 DTB 有且仅有 `button-reset`（低有效）与 `button-wps`（高有效）两个节点，`bootph-all` 在位；DTB→`u-boot.bin`→FIP 嵌入链通过。**尚未实机按键确认**；若仍失败请保留串口完整日志（重点 `glbtn: checking …`、`is pressed for`）。

### 固定源码与构建

- `tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip`，commit `02ac9ae1c640a1c76605135793186a1af897cdb6`（一个 DTS 同时定义 reset 与 WPS/MESH）。
- `files-v2/bl-mt798x-dhcpd/` 为同一合并 DTS 的两份快照；不再有分别构建的 `variants/`。
- `.github/workflows/build-fip.yml` 单 job：下载该 commit → 断言两个原厂节点/键码/极性/`bootph-all`/无独立 mesh 节点 → 构建 → 解编译 DTB 复核 → 收集唯一 FIP + BL2。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`
- ATF：`_NAND_NMBM=y`、`OVERRIDE_FIP_BASE=0x3c0000`、`OVERRIDE_FIP_SIZE=0x200000`；产物 `DS100_V9_fip-…bin`、`DS100_V9_bl2-mt7981_ds100_SP2.bin`，artifact `ds100-V9-fip`。
- 完整哈希、大小、校验见 [docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)。

### 分区与刷写

| 分区 | 偏移 | 大小 |
|---|---|---|
| BL2 | `0x0` | 1 MiB |
| u-boot-env | `0x100000` | 512 KiB |
| Factory | `0x180000` | 2 MiB |
| bdinfo | `0x380000` | 256 KiB |
| FIP | `0x3c0000` | 2 MiB |
| ubi | `0x5c0000` | 按布局 |

- UART/bootROM：**BL2 → `0x0`，FIP → `0x3c0000`**；不要把 FIP 当普通固件写。
- `/mtd-layout`：`120m`（0x7800000）与 `230m`（0xe600000）。当前 V2 ImmortalWrt 只有 `256m` profile，必须选 **`230m`**；`120m` 无匹配固件；128 MiB NAND 不支持。
- 使用本次 V9 同包 FIP + BL2；BL2 每次构建哈希可能不同，不要跨版本混用。

## 3. 固定源码总表

| 组件 | 仓库 | 分支 | commit |
|---|---|---|---|
| ImmortalWrt（下一次重编） | `tuqipei/immortalwrt` | `ds100-firmware` | `685c1c807b089185b18979466c3b93303dad7fca` |
| QModem | `tuqipei/QModem` | `main` | `cf4185da37e4b4c55d91508b359baaccb0ed8a86` |
| LuCI feed | `immortalwrt/luci` | — | `d350e7c51abb1a82488bc9c90ba65e4c5604e8b9` |
| Packages feed | `immortalwrt/packages` | — | `2ae29a3b91592a597af54299b48e99dd47d888fd` |
| FIP / BL2（V9） | `tuqipei/bl-mt798x-dhcpd` | `ds100-fip` | `02ac9ae1c640a1c76605135793186a1af897cdb6` |

不再包含 FanchmWrt 和 OpenWrt 源码、workflow 或构建说明。

## 4. MAC 与 bdinfo

- 接口 MAC 由 bdinfo 偏移 `0xde00` 的 6 字节基地址派生：GMAC0 = base，GMAC1 = base+1，LAN = base+2，WAN = base+3，WiFi 2.4G = base+4，WiFi 5G = base+5。
- `bdinfo/TR3000.mtd3.bdinfo.bin` 与同内容 `bdinfo/DS100_bdinfo_256KiB.bin` 是实际 TR3000 mtd3 bdinfo 备份（256 KiB，SHA-256 `24424c1d92aa7f4ef9fa2d36063ecc13982060bdaa7c758ae82f2e1e67b1e690`），仅作设备端写入参考，不编入固件。
- bdinfo 写入独立：NAND 偏移 `0x380000`，256 KiB；只用于兼容的 256 MiB DS100 / TR3000。默认 root 密码 `root`，首次登录立即修改。

# Dinstar DS100 自动化编译仓库（ImmortalWrt + 按键 FIP）

仓库地址：<https://github.com/tuqipei/ds100>（由 `tuqipei/ds100-openwrt` 改名）
更新记录：[CHANGELOG.md](CHANGELOG.md) · 固件说明：[docs/DS100_V2_RELEASE.md](docs/DS100_V2_RELEASE.md) · FIP 说明：[docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)

当前 **FIP V6 reset / V7 wps / V8 mesh** 发布页：<https://github.com/tuqipei/ds100/releases/tag/ds100-fip-v6-v8-20261231>

## 当前维护范围（2026-12-31）

本仓库只维护两个手动触发的 workflow：

| workflow | 文件 | 产物 | 说明 |
|---|---|---|---|
| **Build DS100 V2 ImmortalWrt Firmware** | `.github/workflows/build-firmware-v2-immortalwrt.yml` | `ds100-V2-immortalwrt-firmware` | ImmortalWrt V2，含 QModem、简体中文、USB 模式切换和 **qfirehose** |
| **Build DS100 FIP (reset / wps / mesh)** | `.github/workflows/build-fip.yml` | `ds100-V6-reset-fip`、`ds100-V7-wps-fip`、`ds100-V8-mesh-fip` | 三个单键 FIP + 配套 BL2，均支持开机按住对应键进入 U-Boot Web failsafe |

**FanchmWrt 与 OpenWrt 支持已删除**：对应 workflow、V1 源码快照、FanchmWrt V2 源码快照和旧 V1 发布说明均已移除。历史 Release 中旧固件仅归档。

两个 workflow 均为 `workflow_dispatch`，**push 不会自动构建**。GitHub Actions：<https://github.com/tuqipei/ds100/actions>。

### 版本号递增规则

- FIP/BL2 与 ImmortalWrt 固件**各自独立编号**；每重新编译/发布一次按顺序加 1，不复用旧版本号。
- FIP：V1（旧版）→ V2（撤回）→ V3/V4/V5（实机无效，撤回）→ **V6 reset / V7 wps / V8 mesh（当前）** → 下一次从 **V9** 开始。
- 固件：V1 → **V2（已发布，当前）** → **V3（下一次重编）** → V4 → …。`ds100-v2-20261229` 仍是 V2 历史归档。
- 每次递增时同步 `DS100_VERSION`、产物文件名、artifact/Release 名、README/docs、`version.json`。

## 1. DS100 V2 ImmortalWrt 固件（含 qfirehose）

| 输入 | 固定位置 |
|---|---|
| ImmortalWrt 基础源码 | `tuqipei/immortalwrt` 分支 `ds100-firmware`，commit `685c1c807b089185b18979466c3b93303dad7fca` |
| LuCI feed | `immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9` |
| Packages feed | `immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd` |
| 5G/QModem | `tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`，`3.4.0_rc3`，`qmodem` + `luci-app-qmodem-next` |
| qfirehose | 源码 vendored 在 ImmortalWrt `package/qfirehose/`，`1.4.17-r1`；C 源码对应 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`（经 `tuqipei/qfirehose@81b0964` 固定快照） |

- `files-v2/immortalwrt/`：ImmortalWrt 的 DS100 板级改动参考，含 `package/qfirehose/`、选择 qfirehose 的 `filogic.mk` 与 DS100 DTS。
- `files-v2/luci-app-ds100/`：DS100 信息页、USB 3.0 ↔ 2.0 切换、中文翻译等。
- `files-v2/bl-mt798x-dhcpd/`：FIP/U-Boot 改动快照，`variants/` 含三个单键 DTS 变体。
- 源码 pin、Linux DTS 极性更正记录见 `files-v2/README.md`。

workflow 会固定上述源码/feeds，显式设置 `CONFIG_PACKAGE_qfirehose=y`、`CONFIG_PACKAGE_qmodem=y`、`CONFIG_PACKAGE_luci-app-qmodem-next=y`、`CONFIG_PACKAGE_luci-app-ds100=y`、`CONFIG_PACKAGE_ds100=y`、`CONFIG_LUCI_LANG_zh_Hans=y` 及 5 个中文包；`make defconfig` 后再次断言，编译后在 manifest 中断言 qfirehose/qmodem 等，并把 qmodem/qfirehose `.apk` 收入 artifact 的 `out/packages/`。

产物名：`DS100_V2_ImmortalWrt_256m_squashfs-sysupgrade.bin`、`DS100_V2_ImmortalWrt_256m_initramfs-kernel.bin`、`DS100_V2_ImmortalWrt_256m.manifest`、`packages/`、`sha256sums`、日志 artifact。

**qfirehose 仅用于刷写 Quectel 5G 模组固件，不是刷写 DS100 主固件的工具。** 安装路径 `/usr/bin/qfirehose`：

```sh
mkdir -p /tmp/qfirehose-fw
# 把与模组型号/版本完全匹配的 Quectel 固件包解压到该目录
qfirehose -f /tmp/qfirehose-fw/
```

- 仅在 Quectel RM520N-GL 上验证过；必须使用与模组型号/当前版本匹配的官方固件，刷错/断电可能使模组变砖。
- 上游 v1.4.11 有变砖风险，本包固定 1.4.17 源码；qfirehose 是第三方专有工具，见 `files-v2/immortalwrt/package/qfirehose/`。
- 2026-12-29 的 V2 release 早于 qfirehose 接入，不含 qfirehose；当前源码含 qfirehose 且已恢复原厂 WPS 极性。下一次重编固件按规则应为 **V3**，不能继续用 V2 命名。

## 2. FIP V6 reset / V7 wps / V8 mesh（按键进入 U-Boot Web）

### 原厂 DTB 证据与极性更正

用户指定的原始备份 `firmware.dtb/dts`、运行时 `live.dtb/dts`、回编 `firmware-roundtrip.dtb` / `roundtrip.dtb/dts` 一致显示：

| 物理键 | 原厂 Linux DTB 节点 | GPIO / 有效电平 | 键码 |
|---|---|---|---|
| reset | `reset { label="reset"; linux,code=<0x198>; gpios=<0x0d 0x01 0x01>; }` | PIO1 / `GPIO_ACTIVE_LOW`（flag 1） | `KEY_RESTART=0x198` |
| wps（WPS/MESH 物理键） | `wps { label="wps"; linux,code=<0x211>; gpios=<0x0d 0x00 0x00>; }` | PIO0 / `GPIO_ACTIVE_HIGH`（flag 0） | `KEY_WPS_BUTTON=0x211` |

原厂没有独立的 mesh GPIO/节点。原 DTB 中 pio 的 phandle 是 `0x0d`；在 U-Boot 的 `mt7981-ds100.dts` 中 GPIO controller 的子节点 phandle 是 `0x0b`，因此对应 U-Boot 引用分别是 `0x0b 0x01 0x01`、`0x0b 0x00 0x00`。之前误把 WPS/mesh 改成低有效，WPS/mesh 版本无法检测按键；**以原厂 DTB 为准，WPS 恢复高有效，reset 保持低有效。**

### 三个单键变体

| 版本 | 触发键 | 唯一 `gpio-keys` 子节点 | U-Boot GPIO / 极性 | 键码 |
|---|---|---|---|---|
| **V6 reset** | reset | `button-reset`，`label="reset"` | PIO1 / `GPIO_ACTIVE_LOW`，`<0x0b 0x01 0x01>` | `0x198` |
| **V7 wps** | wps | `button-wps`，`label="wps"` | PIO0 / `GPIO_ACTIVE_HIGH`，`<0x0b 0x00 0x00>` | `0x211` |
| **V8 mesh** | mesh（同一 WPS/MESH 物理键） | `button-mesh`，`label="mesh"` | PIO0 / `GPIO_ACTIVE_HIGH`，`<0x0b 0x00 0x00>` | `BTN_9=0x109` |

- 每个 FIP 只含对应一个按键节点；`glbtn` 默认搜索 `reset,wps,mesh`，因此只监听该节点。三个变体均加 `bootph-all`，确保 `gpio-keys` 留在 U-Boot 控制 DTB 并可用于按键驱动。
- 使用：断电 → 按住该版本对应物理键 → 上电后**继续按住，直到 U-Boot 串口完成 `is pressed for: 4 second(s)` 计数并启动 httpd**（建议至少保持 10 秒，不要只看上电后 4 秒就松开）。网线接 LAN，访问 `http://192.168.1.1/`（DHCP 从 `192.168.1.100` 起）。正常启动时不要按键。
- 原厂无独立 mesh 引脚资料；V8 把 PIO0 的 WPS/MESH 物理键标成 `mesh`、键码 `BTN_9`。若改版机有独立 mesh GPIO 需另行提供引脚。
- 原有升级失败自动进入、启动菜单进入 Web failsafe 方式保留。
- **V3/V4/V5 已撤回**：那批错误地使用全低有效，实机无法按键进入 Web；Release/tag/二进制已删除。V2 亦撤回；所有旧版本号不复用。
- 三版经本地编译与静态验证：解编译每个 U-Boot DTB 只有一个期望节点，GPIO cell 与原厂 DTB 的极性一致；`bootph-all` 存在；DTB 字节同时存在于 `u-boot.bin` 和最终 FIP，`u-boot.bin` 亦存在于 FIP。尚未在本次拿到实机确认，首次刷入请保留串口日志。

### 固定源码与构建

- `tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip`，commit `68fa351005349d4218e8b31a7177e57930dd458c`（恢复原厂 WPS 高有效并给 `gpio-keys` 加 `bootph-all`）。
- `files-v2/bl-mt798x-dhcpd/variants/mt7981-ds100-{reset,wps,mesh}.dts`：三个单键变体；workflow 下载固定源码后覆盖两份 U-Boot DTS 再构建。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`
- ATF：`_NAND_NMBM=y`、`OVERRIDE_FIP_BASE=0x3c0000`、`OVERRIDE_FIP_SIZE=0x200000`；U-Boot 使用 `mt7981_ds100_multi_layout_defconfig`。
- `.github/workflows/build-fip.yml` 使用 matrix，`max-parallel: 1`，顺序 `reset(V6) → wps(V7) → mesh(V8)`；每项断言单节点、键码、对应 GPIO/极性、`bootph-all`，解码 DTB 后再次验证，并收集各自的 FIP、BL2、`sha256sums` 与日志。

### 分区与刷写

| 分区 | 偏移 | 大小 |
|---|---|---|
| BL2 | `0x0` | 1 MiB |
| u-boot-env | `0x100000` | 512 KiB |
| Factory | `0x180000` | 2 MiB |
| bdinfo | `0x380000` | 256 KiB |
| FIP | `0x3c0000` | 2 MiB |
| ubi | `0x5c0000` | 按布局 |

- UART/bootROM 写入：**BL2 → `0x0`，FIP → `0x3c0000`**。不要把 FIP 当普通固件写。
- `/mtd-layout`：`120m`（0x7800000）与 `230m`（0xe600000）。当前 V2 ImmortalWrt 只有 `256m` profile，必须选 **`230m`**；`120m` 无匹配固件；128 MiB NAND 不支持。
- 每个版本应使用同一编译包的 FIP + BL2；各次 BL2 哈希可见发布文档。

## 3. 固定源码总表

| 组件 | 仓库 | 分支 | commit |
|---|---|---|---|
| ImmortalWrt（下一次重编） | `tuqipei/immortalwrt` | `ds100-firmware` | `685c1c807b089185b18979466c3b93303dad7fca` |
| QModem | `tuqipei/QModem` | `main` | `cf4185da37e4b4c55d91508b359baaccb0ed8a86` |
| LuCI feed | `immortalwrt/luci` | — | `d350e7c51abb1a82488bc9c90ba65e4c5604e8b9` |
| Packages feed | `immortalwrt/packages` | — | `2ae29a3b91592a597af54299b48e99dd47d888fd` |
| FIP / BL2（V6–V8） | `tuqipei/bl-mt798x-dhcpd` | `ds100-fip` | `68fa351005349d4218e8b31a7177e57930dd458c` |

不再包含 FanchmWrt 和 OpenWrt 源码、workflow 或构建说明。

## 4. MAC 与 bdinfo

- 所有接口 MAC 由 bdinfo 分区偏移 `0xde00` 的 6 字节基地址派生：GMAC0 = base，GMAC1 = base+1，LAN = base+2，WAN = base+3，WiFi 2.4G（phy0）= base+4，WiFi 5G（phy1）= base+5。
- `bdinfo/TR3000.mtd3.bdinfo.bin` 与同内容 `bdinfo/DS100_bdinfo_256KiB.bin` 是实际 TR3000 mtd3 bdinfo 备份（256 KiB，SHA-256 `24424c1d92aa7f4ef9fa2d36063ecc13982060bdaa7c758ae82f2e1e67b1e690`），`0xde00` 基地址 `d4:0d:ab:2f:bc:08`。仅作设备端写入参考，不编入固件。
- bdinfo 写入是独立操作：NAND 偏移 `0x380000`，大小 256 KiB。只用于兼容的 256 MiB DS100 / TR3000。
- 固件默认 root 密码仍为 `root`，首次登录后立即修改。

## 5. 本地构建记录（2026-12-31）

- FIP V6/V7/V8 已在本机 Docker Linux 容器中顺序编译成功，未触发 GitHub Actions。逐版本哈希、DTB 校验见 `docs/DS100_FIP_RELEASE.md`。
- V6 reset：GPIO `<0x0b 0x01 0x01>`（低有效）；V7 wps、V8 mesh：`<0x0b 0x00 0x00>`（高有效，与原厂 firmware/live/roundtrip DTB 一致）。三版 `bootph-all` 在位，DTB→U-Boot→FIP 嵌入链验证通过。
- 此前 V3–V5 低有效批次实机无法触发，已撤回并删除发布；本次恢复原厂极性并加 `bootph-all`。

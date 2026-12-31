# Dinstar DS100 自动化编译仓库（ImmortalWrt + 按键 FIP）

仓库地址：<https://github.com/tuqipei/ds100>（由 `tuqipei/ds100-openwrt` 改名）
更新记录：[CHANGELOG.md](CHANGELOG.md) · 固件说明：[docs/DS100_V2_RELEASE.md](docs/DS100_V2_RELEASE.md) · FIP 说明：[docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)

本次 **FIP V3 reset / V4 wps / V5 mesh** 发布页：<https://github.com/tuqipei/ds100/releases/tag/ds100-fip-v3-v5-20261231>

## 当前维护范围（2026-12-31）

本仓库只维护两个手动触发的 workflow：

| workflow | 文件 | 产物 | 说明 |
|---|---|---|---|
| **Build DS100 V2 ImmortalWrt Firmware** | `.github/workflows/build-firmware-v2-immortalwrt.yml` | `ds100-V2-immortalwrt-firmware` | ImmortalWrt V2，含 QModem、简体中文、USB 模式切换和 **qfirehose** |
| **Build DS100 FIP (reset / wps / mesh)** | `.github/workflows/build-fip.yml` | 三个：`ds100-V3-reset-fip`、`ds100-V4-wps-fip`、`ds100-V5-mesh-fip` | 三个单键 FIP + 配套 BL2，均支持开机按住对应按键进入 U-Boot Web failsafe |

**FanchmWrt 与 OpenWrt 支持已删除**：对应 workflow、V1 源码快照、FanchmWrt V2 源码快照和旧 V1 发布说明均已从仓库移除。历史 Release 中旧固件仅作历史归档。

所有 workflow 均为 `workflow_dispatch`，**push 不会自动构建**。GitHub Actions：<https://github.com/tuqipei/ds100/actions>。

### 版本号递增规则

- FIP/BL2 与 ImmortalWrt 固件**各自独立编号**；每重新编译/发布一次，按顺序加 1，不复用旧版本号。
- FIP 版本序列：V1（旧 WPS-only）→ **V2（已撤回：错误使用高电平有效）** → **V3 reset → V4 wps → V5 mesh（本次三个构建）** → 下一次重编从 **V6** 开始。
- 固件版本序列：V1 → **V2（已发布，当前）** → **V3（下一次重编）** → V4 → …。
- 本次没有重新发布固件；`ds100-v2-20261229` 仍是 V2 历史归档。下一次带 qfirehose 的新固件应按 V3 发布。
- 每次递增时同步 `DS100_VERSION`、产物文件名、artifact/Release 名、README/docs、`version.json`。FIP V2 的错误构建已删除，不再提供下载。

## 1. DS100 V2 ImmortalWrt 固件（含 qfirehose）

### 固定源码与 feeds

| 输入 | 固定位置 |
|---|---|
| ImmortalWrt 基础源码 | `tuqipei/immortalwrt` 分支 `ds100-firmware`，commit `52978c90e6d0e4168a5730ff88362919181ef765`（已修正 WPS 为低有效） |
| LuCI feed | `immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9` |
| Packages feed | `immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd` |
| 5G/QModem | `tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`，`3.4.0_rc3`，选择 `qmodem` + `luci-app-qmodem-next` |
| qfirehose | 源码 vendored 在 ImmortalWrt 的 `package/qfirehose/`，版本 `1.4.17-r1`；C 源码对应 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`（经 `tuqipei/qfirehose@81b0964` 固定快照），构建不联网克隆源码 |

快照位置：

- `files-v2/immortalwrt/`：DS100 的 ImmortalWrt 板级改动参考，含新增 `package/qfirehose/` 与已选择 qfirehose 的 `target/linux/mediatek/image/filogic.mk`。
- `files-v2/luci-app-ds100/`：DS100 信息页、USB 3.0 ↔ 2.0 切换、中文翻译等新增/修改文件。
- `files-v2/bl-mt798x-dhcpd/`：FIP/U-Boot 改动快照，`variants/` 内含三个单键 DTS 变体。
- `files-v2/README.md`：对应固定源码提交与快照说明。

### 构建与产物

workflow 会：

1. 从 ImmortalWrt `090a1f93…` 下载源码，检查 `package/qfirehose/Makefile`、`package/qfirehose/src/qfirehose.c` 以及 `filogic.mk` 中的 qfirehose 选择；
2. 固定 LuCI、Packages、QModem feeds，安装并生成 `.config`；
3. 显式选择 `CONFIG_PACKAGE_qfirehose=y`、`CONFIG_PACKAGE_qmodem=y`、`CONFIG_PACKAGE_luci-app-qmodem-next=y`、`CONFIG_PACKAGE_luci-app-ds100=y`、`CONFIG_PACKAGE_ds100=y`、`CONFIG_LUCI_LANG_zh_Hans=y` 和 5 个中文包；
4. `make defconfig` 后断言 qfirehose 等选项仍为 `=y`；
5. 编译后在 manifest 中断言 `qfirehose`，把 qmodem/qfirehose 相关 `.apk` 收集到 artifact 的 `out/packages/`。

产物名仍为：

- `DS100_V2_ImmortalWrt_256m_squashfs-sysupgrade.bin`
- `DS100_V2_ImmortalWrt_256m_initramfs-kernel.bin`
- `DS100_V2_ImmortalWrt_256m.manifest`
- `packages/`（含 `qfirehose-1.4.17-r1.apk`、qmodem 包）
- `sha256sums`、构建日志 artifact

**qfirehose 仅用于刷写 Quectel 5G 模组的固件，不是刷写 DS100 主固件的工具。** 固件内路径 `/usr/bin/qfirehose`：

```sh
mkdir -p /tmp/qfirehose-fw
# 把与模组型号/版本完全匹配的 Quectel 固件包解压到该目录
qfirehose -f /tmp/qfirehose-fw/
```

- 仅在 Quectel RM520N-GL 上验证过；其他 EM/RM/RG 模组可能可用但未验证。
- **必须使用与模组型号和当前版本匹配的官方固件**；刷错固件或刷写中断/断电可能使模组变砖。
- 上游 v1.4.11 存在变砖风险，本包固定为 1.4.17 源码。
- qfirehose 是第三方专有工具；源码和注意事项见 `files-v2/immortalwrt/package/qfirehose/`。

2026-12-29 的 V2 release 早于 qfirehose 接入和本次按键极性修正，不含 qfirehose，旧 DTS 仍记录 WPS 高有效；下一次用当前固定源码重编固件按规则应升为 V3，不能再用 V2 命名。

## 2. FIP V3 reset / V4 wps / V5 mesh（按键进入 U-Boot Web）

### 三个单键 FIP

三个 FIP 都使用**低电平有效**（`GPIO_ACTIVE_LOW`，DTB flag = 1）。每个 FIP 的 `gpio-keys` 只包含一个按键节点，U-Boot 启动时 `glbtn` 只监听该键；其他键不会触发进入 Web。

| 版本 | 触发按键 | U-Boot DTS 节点 | GPIO | 键码 | 说明 |
|---|---|---|---|---|---|
| **V3 reset** | `reset` | `button-reset` / `label="reset"` | PIO 1，低有效 (`0x0b 0x01 0x01`) | `KEY_RESTART=0x198` | 按住 reset 上电约 4 秒 |
| **V4 wps** | `wps` | `button-wps` / `label="wps"` | PIO 0，低有效 (`0x0b 0x00 0x01`) | `KEY_WPS_BUTTON=0x211` | 按住 WPS/MESH 物理键上电约 4 秒 |
| **V5 mesh** | `mesh` | `button-mesh` / `label="mesh"` | PIO 0，低有效 (`0x0b 0x00 0x01`) | `BTN_9=0x109` | 同一 WPS/MESH 键，仅标签/键码为 mesh |

**硬件映射说明**：DS100 的原始固件、Linux DTS 只定义了两个物理键：reset=PIO1 低有效、WPS=PIO0 高有效。按最新硬件确认，**DS100 按键均为低电平有效**，因此本仓库把 WPS/MESH 键的 U-Boot 极性修正为 `GPIO_ACTIVE_LOW`。现有没有资料显示有第三个独立的 mesh GPIO；`mesh` 版本把同一 PIO0 的 WPS/MESH 物理键标为 `mesh`。若你的改版机有独立的 mesh 引脚，需要另行提供 GPIO 后再生成对应 DTS。

- U-Boot 已启用 `CMD_GL_BTN`、`BUTTON_GPIO`、`MTK_WEB_FAILSAFE`，启动时自动执行 `glbtn`（默认搜索标签 `reset,wps,mesh`）。每个变体只放一个节点，所以只会匹配该变体对应的键。
- 使用：断电 → 按住该版本对应的键 → 上电并持续按住约 4 秒 → U-Boot 打印 `<key> is pressed for: 4 second(s)` 并启动 `httpd`。网线接 LAN，访问 `http://192.168.1.1/`（DHCP 从 `192.168.1.100` 起）。正常启动时不要按住按键。
- 原有升级失败自动进入、启动菜单进入 Web failsafe 方式保留。
- 三个变体均经本地编译与静态验证：解编译 DTB 只有一个期望节点，`gpios` flag 为 1（低有效）；DTB 字节同时存在于 `u-boot.bin` 与最终 FIP。尚未在实机上按键验证。
- **V2 已撤回**：2026-12-31 早些时候发布的 V2 只有 WPS 且误用高电平有效，会导致按键检测反向，已删除，不再提供下载或使用。

### 固定源码与变体

- `tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip`，commit `9584f573d0bc98e7fd72876f50f4194dd49fce9e`（父 `ce7abae9…`，修正 WPS 为低有效）
- `files-v2/bl-mt798x-dhcpd/variants/mt7981-ds100-{reset,wps,mesh}.dts`：三个单键变体；workflow 在下载固定源码后用选中的 DTS 覆盖两份 U-Boot DTS 路径再构建。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`
- ATF 配置：`_NAND_NMBM=y`、`OVERRIDE_FIP_BASE=0x3c0000`、`OVERRIDE_FIP_SIZE=0x200000`（NMBM raw FIP）；U-Boot 使用 `mt7981_ds100_multi_layout_defconfig`，Web failsafe 主题 bootstrap。
- workflow 使用 `strategy.matrix`，`max-parallel: 1`，按 `reset(V3) → wps(V4) → mesh(V5)` 顺序分别编译；每个版本产出 `DS100_V<ver>_<key>_fip-...bin`、`DS100_V<ver>_<key>_bl2-...bin` 和各自的 `sha256sums`/日志。

### 分区与刷写

| 分区 | 偏移 | 大小 |
|---|---|---|
| BL2 | `0x0` | 1 MiB |
| u-boot-env | `0x100000` | 512 KiB |
| Factory | `0x180000` | 2 MiB |
| bdinfo | `0x380000` | 256 KiB |
| FIP | `0x3c0000` | 2 MiB |
| ubi | `0x5c0000` | 按布局 |

- `/mtd-layout`：`120m`（0x7800000）与 `230m`（0xe600000）。当前 V2 ImmortalWrt 只有 `256m` profile，必须选择 **`230m` 布局**；`120m` 无匹配固件；128 MiB NAND 不支持。
- 通过 UART/bootROM 写入：**BL2 → `0x0`，FIP → `0x3c0000`**。每个版本使用同一次编译产出的 FIP+BL2（各次 BL2 哈希可能不同，见发布文档），不要将 FIP 当普通固件刷写。
- 完整哈希、大小和验证记录见 [docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)。

## 3. 固定源码总表

| 组件 | 仓库 | 分支 | commit |
|---|---|---|---|
| ImmortalWrt（下一次重编用） | `tuqipei/immortalwrt` | `ds100-firmware` | `52978c90e6d0e4168a5730ff88362919181ef765` |
| QModem | `tuqipei/QModem` | `main` | `cf4185da37e4b4c55d91508b359baaccb0ed8a86` |
| LuCI feed | `immortalwrt/luci` | — | `d350e7c51abb1a82488bc9c90ba65e4c5604e8b9` |
| Packages feed | `immortalwrt/packages` | — | `2ae29a3b91592a597af54299b48e99dd47d888fd` |
| FIP / BL2（V3–V5） | `tuqipei/bl-mt798x-dhcpd` | `ds100-fip` | `9584f573d0bc98e7fd72876f50f4194dd49fce9e` |

不再包含 FanchmWrt 和 OpenWrt 源码、workflow 或构建说明。

## 4. MAC 与 bdinfo

- 所有接口 MAC 由 bdinfo 分区偏移 `0xde00` 的 6 字节基地址派生：GMAC0 = base，GMAC1 = base+1，LAN = base+2，WAN = base+3，WiFi 2.4G（phy0）= base+4，WiFi 5G（phy1）= base+5。
- `bdinfo/TR3000.mtd3.bdinfo.bin` 与同内容 `bdinfo/DS100_bdinfo_256KiB.bin` 是实际 TR3000 mtd3 bdinfo 备份（256 KiB，SHA-256 `24424c1d92aa7f4ef9fa2d36063ecc13982060bdaa7c758ae82f2e1e67b1e690`），`0xde00` 基地址为 `d4:0d:ab:2f:bc:08`。该文件仅作设备端 bdinfo 写入参考，不编入固件。
- 写入 bdinfo 是独立操作：NAND 偏移 `0x380000`，大小 256 KiB；不需要因此重刷 FIP。只用于兼容的 256 MiB DS100 / TR3000 设备。
- 固件出厂默认 root 密码仍为 `root`，首次登录后请立即修改。

## 5. 本地构建记录（2026-12-31）

- 本次 FIP V3/V4/V5 已在本机 Docker Linux 容器中顺序编译成功，未触发 GitHub Actions；逐版本哈希、DTB 解码结果和校验见 `docs/DS100_FIP_RELEASE.md`。
- 三个 FIP 均确认：解编译 DTB 中只存在对应单键节点、`gpios` 第三项为 `0x01`（active-low）、DTB 字节同时存在于 `u-boot.bin` 与最终 FIP，U-Boot 镜像与 FIP 的嵌入关系成立。
- 更正说明：先前 V2 使用的高有效 WPS 配置已废弃；U-Boot 源码分支已追加 `9584f57…` 修正为低有效，旧 V2 Release/tag 已撤回。

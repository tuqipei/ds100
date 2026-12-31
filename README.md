# Dinstar DS100 自动化编译仓库（ImmortalWrt + WPS FIP）

仓库地址：<https://github.com/tuqipei/ds100>（由 `tuqipei/ds100-openwrt` 改名）
更新记录：[CHANGELOG.md](CHANGELOG.md) · 固件说明：[docs/DS100_V2_RELEASE.md](docs/DS100_V2_RELEASE.md) · FIP 说明：[docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)
本次 **FIP V2** 发布页：<https://github.com/tuqipei/ds100/releases/tag/ds100-fip-v2-20261231>

## 当前维护范围（2026-12-31）

本仓库现在只维护两个手动触发的 workflow：

| workflow | 文件 | 产物 | 说明 |
|---|---|---|---|
| **Build DS100 V2 ImmortalWrt Firmware** | `.github/workflows/build-firmware-v2-immortalwrt.yml` | `ds100-V2-immortalwrt-firmware` | ImmortalWrt V2，含 QModem、简体中文、USB 模式切换和 **qfirehose** |
| **Build DS100 V2 FIP** | `.github/workflows/build-fip-v2.yml` | `ds100-V2-fip` | 多布局 FIP + BL2，**新增开机按住 WPS 键进入 U-Boot Web failsafe** |

**FanchmWrt 与 OpenWrt 支持已删除**：对应 workflow、V1 源码快照、FanchmWrt V2 源码快照和旧 V1 发布说明均已从仓库移除。历史 Release 中可能仍保留当时发布的旧固件，仅作历史归档，不再由当前 workflow 构建或维护。

所有 workflow 均为 `workflow_dispatch`，**push 不会自动构建**。GitHub Actions 页面：<https://github.com/tuqipei/ds100/actions>。

### 版本号递增规则

- FIP/BL2 与 ImmortalWrt 固件各自独立编号，**每重新编译/发布一次，按顺序加 1，不复用旧版本号**：FIP 依次为 V1 → **V2（本次）** → V3 → …；固件依次为 V1 → V2（已发布）→ **V3（下一次重编）** → V4 → …。
- 本次新 FIP 是继旧 FIP V1 之后的 **FIP V2**，workflow、artifact、产物文件名、Release 资产名和文档统一使用 `V2`。旧 FIP V1 仅作历史记录。
- 下一次重编固件时必须把版本标识、`DS100_FIRMWARE_VERSION`、DTS model 文案、workflow 的 `DS100_VERSION`/文件名前缀、artifact 与发布文档统一升到 V3；不能继续用 V2 发布新二进制。
- 本次没有重新发布固件；`ds100-v2-20261229` 仍是 V2 历史归档，下一次带 qfirehose 的新固件应按 V3 发布。

## 1. DS100 V2 ImmortalWrt 固件（含 qfirehose）

### 固定源码与 feeds

| 输入 | 固定位置 |
|---|---|
| ImmortalWrt 基础源码 | `tuqipei/immortalwrt` 分支 `ds100-firmware`，commit `090a1f930cbdcfd8774f9d891c97e26011cdd8b1` |
| LuCI feed | `immortalwrt/luci@d350e7c51abb1a82488bc9c90ba65e4c5604e8b9` |
| Packages feed | `immortalwrt/packages@2ae29a3b91592a597af54299b48e99dd47d888fd` |
| 5G/QModem | `tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`，`3.4.0_rc3`，选择 `qmodem` + `luci-app-qmodem-next` |
| qfirehose | 源码 vendored 在 ImmortalWrt 的 `package/qfirehose/`，版本 `1.4.17-r1`；C 源码对应 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`（经 `tuqipei/qfirehose@81b0964` 固定快照），构建过程不联网克隆源码 |

源码快照与差异位置：

- `files-v2/immortalwrt/`：DS100 对 ImmortalWrt 的板级改动参考，现包含新增的 `package/qfirehose/` 及已选择 qfirehose 的 `target/linux/mediatek/image/filogic.mk`。
- `files-v2/luci-app-ds100/`：DS100 信息页、USB 3.0 ↔ 2.0 切换、中文翻译等新增/修改文件。
- `files-v2/bl-mt798x-dhcpd/`：FIP/U-Boot 改动快照（含 WPS 按键节点）。
- `files-v2/README.md`：上述快照对应的固定源码提交。

### 构建与产物

workflow 会：

1. 从 ImmortalWrt `090a1f93…` 下载源码，确认 `package/qfirehose/Makefile`、`package/qfirehose/src/qfirehose.c` 以及 `filogic.mk` 中的 `qfirehose` 选择；
2. 固定 LuCI、Packages、QModem feeds，安装并生成 `.config`；
3. 显式选择 `CONFIG_PACKAGE_qfirehose=y`、`CONFIG_PACKAGE_qmodem=y`、`CONFIG_PACKAGE_luci-app-qmodem-next=y`、`CONFIG_PACKAGE_luci-app-ds100=y`、`CONFIG_PACKAGE_ds100=y`、`CONFIG_LUCI_LANG_zh_Hans=y` 和 5 个中文包；
4. `make defconfig` 后断言 qfirehose 等选项仍然为 `=y`；
5. 编译后在 manifest 中断言 `qfirehose`，并把 qmodem / qfirehose 相关 `.apk` 一并收集到 artifact 的 `out/packages/`。

主要产物名仍为：

- `DS100_V2_ImmortalWrt_256m_squashfs-sysupgrade.bin`
- `DS100_V2_ImmortalWrt_256m_initramfs-kernel.bin`
- `DS100_V2_ImmortalWrt_256m.manifest`
- `packages/`（含 `qfirehose-1.4.17-r1.apk`、qmodem 包）
- `sha256sums`、构建日志 artifact

**qfirehose 仅用于刷写 Quectel 5G 模组的固件，不是刷写 DS100 主固件的工具。** 它在固件内的安装路径是 `/usr/bin/qfirehose`，用法：

```sh
mkdir -p /tmp/qfirehose-fw
# 把与你的模组型号/版本完全匹配的 Quectel 固件包解压到该目录
qfirehose -f /tmp/qfirehose-fw/
```

注意：

- 该工具仅由作者在 Quectel RM520N-GL 上验证过；其他 EM/RM/RG 模组可能可用但未验证。
- **必须使用与模组型号和当前版本匹配的官方固件**；刷错固件或刷写中断/断电可能使模组变砖。
- 上游 v1.4.11 存在变砖风险，本包固定为安全的 1.4.17 源码。
- qfirehose 是第三方专有工具；源码和注意事项见 `files-v2/immortalwrt/package/qfirehose/`。

2026-12-29 发布的 V2 ImmortalWrt 固件早于 qfirehose 接入，不含 qfirehose；当前 workflow 下次运行才会生成带 qfirehose 的 V2 固件。

## 2. DS100 V2 FIP / BL2（WPS 键进入 U-Boot Web）

### WPS 按键进入 Web failsafe

- 硬件按键来自 DS100 的 Linux DTS：`button-wps` 使用 **GPIO/PIO 0，高电平有效**，键码 `KEY_WPS_BUTTON`（`0x211`）。
- U-Boot 已有 `CONFIG_CMD_GL_BTN=y`、`CONFIG_BUTTON=y`、`CONFIG_BUTTON_GPIO=y` 与 `MTK_WEB_FAILSAFE`。启动主循环在自动启动前运行 `glbtn`，默认按键标签为 `reset,wps,mesh`。
- 本次在 U-Boot 的 `mt7981-ds100.dts` 增加：

```dts
gpio-keys {
    compatible = "gpio-keys";

    button-wps {
        label = "wps";
        linux,code = <0x211>; /* KEY_WPS_BUTTON */
        gpios = <0x0b 0x00 0x00>; /* &pio 0 GPIO_ACTIVE_HIGH */
    };
};
```

- 使用方式：设备断电后**按住 WPS 键并上电，继续保持约 4 秒**。U-Boot 串口会显示 `wps is pressed for: 4 second(s)`，随后启动 `httpd` 和 DHCP；电脑通过网线接到 LAN 口，即可访问 U-Boot Web failsafe（设备地址 `192.168.1.1`，U-Boot DHCP 默认向 `192.168.1.100` 起分配）。
- Web failsafe 同时保留原有的升级失败自动进入、启动菜单进入方式；本次只新增物理 WPS 键入口。不要在正常启动时按住 WPS 键。
- 该功能经本地编译和 DTB/FIP 静态验证（见下），尚未在实机上按过 WPS 键；首次刷入后建议先确认能进入 Web 再刷其他内容。

### FIP 固定源码

- `tuqipei/bl-mt798x-dhcpd`，分支 `ds100-fip`，commit `ce7abae9cd87d241da0fa81eaf45dda930dee234`
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`
- ATF 配置：`_NAND_NMBM=y`（NMBM raw FIP），`OVERRIDE_FIP_BASE=0x3c0000`，`OVERRIDE_FIP_SIZE=0x200000`；U-Boot 使用 `mt7981_ds100_multi_layout_defconfig`，Failsafe Web UI 主题 bootstrap。
- 分区表（256 MiB NAND）：

| 分区 | 偏移 | 大小 |
|---|---|---|
| BL2 | `0x0` | 1 MiB |
| u-boot-env | `0x100000` | 512 KiB |
| Factory | `0x180000` | 2 MiB |
| bdinfo | `0x380000` | 256 KiB |
| FIP | `0x3c0000` | 2 MiB |
| ubi | `0x5c0000` | 按布局 |

- `/mtd-layout` 仍为 `120m`（0x7800000）和 `230m`（0xe600000）。**V2 ImmortalWrt 固件只有 `256m` profile，必须选择 `230m` 布局**；`120m` 没有匹配固件；128 MiB NAND 不支持。
- 升级底层必须成对使用本次的 **V2 FIP + V2 BL2**。通过 UART/bootROM 写入：BL2 → `0x0`，FIP → `0x3c0000`。不要将 FIP 写成普通固件，也不要混用旧布局下的 FIP/BL2。下一次重编 FIP 时应按顺序升为 V3。
- 完整哈希、大小和本地校验见 [docs/DS100_FIP_RELEASE.md](docs/DS100_FIP_RELEASE.md)。

## 3. 固定源码总表

| 组件 | 仓库 | 分支 | commit |
|---|---|---|---|
| V2 ImmortalWrt | `tuqipei/immortalwrt` | `ds100-firmware` | `090a1f930cbdcfd8774f9d891c97e26011cdd8b1` |
| QModem | `tuqipei/QModem` | `main` | `cf4185da37e4b4c55d91508b359baaccb0ed8a86` |
| LuCI feed | `immortalwrt/luci` | — | `d350e7c51abb1a82488bc9c90ba65e4c5604e8b9` |
| Packages feed | `immortalwrt/packages` | — | `2ae29a3b91592a597af54299b48e99dd47d888fd` |
| V2 FIP / BL2 | `tuqipei/bl-mt798x-dhcpd` | `ds100-fip` | `ce7abae9cd87d241da0fa81eaf45dda930dee234` |

不再包含 FanchmWrt 和 OpenWrt 源码、workflow 或构建说明。

## 4. MAC 与 bdinfo

- 所有接口 MAC 仍由 bdinfo 分区偏移 `0xde00` 的 6 字节基地址派生：GMAC0 = base，GMAC1 = base+1，LAN = base+2，WAN = base+3，WiFi 2.4G（phy0）= base+4，WiFi 5G（phy1）= base+5。
- 仓库 `bdinfo/TR3000.mtd3.bdinfo.bin` 和同内容 `bdinfo/DS100_bdinfo_256KiB.bin` 是实际 TR3000 mtd3 bdinfo 备份（256 KiB，SHA-256 `24424c1d92aa7f4ef9fa2d36063ecc13982060bdaa7c758ae82f2e1e67b1e690`），其 `0xde00` 基地址为 `d4:0d:ab:2f:bc:08`。该文件仅作设备端 bdinfo 写入参考，不会编入固件。
- 写入 bdinfo 是独立操作：NAND 绝对偏移 `0x380000`，大小 256 KiB；不需要因此重刷 FIP。它是实际设备备份，请只用于兼容的 256 MiB DS100 / TR3000 设备。
- 固件出厂默认 root 密码仍为 `root`，首次登录后请立即修改。

## 5. 本地构建记录（2026-12-31）

- FIP 已在本机 Docker Linux 容器中编译成功：U-Boot 944,016 字节；FIP 985,856 字节（MD5 `aaebfe94fff95485a2aae74d9fe11a5c`，SHA-256 `a11a8e441af49b96e795d3be008a81e21487153fc0b9c1f82a34093c399e2d7b`）；BL2 172,544 字节（MD5 `98389dc89c0c848e64462ac35901a6b8`，SHA-256 `3e99dc77894a03d55d896ed35b6785f5028d722278232392000e3f307f9746a7`）。
- 已解编译 U-Boot DTB 确认 `button-wps` 节点（`label="wps"`、`linux,code=<0x211>`、`gpios=<0x0b 0x00 0x00>`），并确认 DTB、`u-boot.bin`、最终 FIP 三处都含该节点字符串；`CONFIG_OF_EMBED=y` 表示 DTB 内嵌于 U-Boot。
- 没有触发 GitHub Actions。workflow 的 pin、输入检查和构建后 DTB 校验已同步为本地产物的源码版本。

# DS100 FIP V6 reset / V7 wps / V8 mesh 发布说明

日期：2026-12-31（Asia/Shanghai）  
状态：三个按键变体均在本机 Docker Linux 环境编译成功并通过二进制验证；未触发 GitHub Actions，尚未在本批获得实机按键确认。

## 一、根因与原厂 DTB 证据

用户提供的原厂备份 `default-workspace/original-backups/20261225/DS100_固件备份_20261225/05_设备树/` 中：

- `1_固件内置/firmware.dtb` + `firmware.dts`
- `2_运行时/live.dtb` + `live.dts`
- `3_回编验证/firmware-roundtrip.dtb`
- `3_回编验证/roundtrip.dtb` + `roundtrip.dts`

全部一致显示：

| 原始键 | 原厂 Linux DTS 节点 | GPIO / 有效电平 | 键码 |
|---|---|---|---|
| reset | `reset { label="reset"; linux,code=<0x198>; gpios=<0x0d 0x01 0x01>; }` | PIO1 / `GPIO_ACTIVE_LOW`（flag 1） | `KEY_RESTART=0x198` |
| wps | `wps { label="wps"; linux,code=<0x211>; gpios=<0x0d 0x00 0x00>; }` | PIO0 / `GPIO_ACTIVE_HIGH`（flag 0） | `KEY_WPS_BUTTON=0x211` |

原厂 DTB 的 pio phandle 为 `0x0d`；U-Boot `mt7981-ds100.dts` 中 GPIO controller 子节点 phandle 为 `0x0b`，因此 U-Boot 引用为 reset `<0x0b 0x01 0x01>`、WPS `<0x0b 0x00 0x00>`。原厂没有独立 mesh 节点/GPIO。

**此前 V3/V4/V5 把 WPS/mesh 误设为低有效，与原始固件相反，无法触发。** V2（WPS 高有效）和 V3–V5 批次已全部撤回，Release/tag/二进制删除，版本号不复用。本次以原厂 DTB 为准恢复 WPS/mesh 高有效，reset 保持低有效，并给 `gpio-keys` 增加 `bootph-all`，确保节点保留在 U-Boot 控制 DTB。

## 二、当前三个单键 FIP

| 版本 | 触发键 | DTS 子节点（每个 FIP 仅一个） | U-Boot GPIO / 极性 | 键码 |
|---|---|---|---|---|
| **V6** | reset | `button-reset`，`label="reset"` | PIO1 / `GPIO_ACTIVE_LOW`，`<0x0b 0x01 0x01>` | `KEY_RESTART=0x198` |
| **V7** | wps | `button-wps`，`label="wps"` | PIO0 / `GPIO_ACTIVE_HIGH`，`<0x0b 0x00 0x00>` | `KEY_WPS_BUTTON=0x211` |
| **V8** | mesh | `button-mesh`，`label="mesh"` | PIO0 / `GPIO_ACTIVE_HIGH`，`<0x0b 0x00 0x00>` | `BTN_9=0x109` |

- reset 与 wps 的节点、极性、键码与原厂 DTB 一一对应（仅把 phandle 从 Linux 的 `0x0d` 换成 U-Boot 的 `0x0b`）。
- mesh 无原厂独立 GPIO；V8 将同一个 WPS/MESH 物理键 PIO0（原厂高有效）标为 `mesh`/`BTN_9`。如果改版机有独立 mesh 引脚，需要另行提供 GPIO。
- 每个 FIP 的 U-Boot `gpio-keys` 只包含该版本一个子节点并含 `bootph-all`；启动时 `glbtn` 默认搜索 `reset,wps,mesh`，只监听本版本的节点。

### 使用方法

1. 选择版本对应的实体键：V6 用 RESET；V7 或 V8 用 WPS/MESH 物理键。
2. 断电，按住该键不放并上电；**继续按住直到 U-Boot 串口打印 `<key> is pressed for: 4 second(s)` 并完成计数、启动 httpd（建议上电后持续至少 10 秒，不能只看上电满 4 秒就松开）**。
3. 网线接 LAN，访问 `http://192.168.1.1/`；U-Boot DHCP 从 `192.168.1.100` 起。正常启动不按键。原有启动失败自动进入、启动菜单进入 Web failsafe 保留。
4. 若仍未进入，请保留串口完整启动日志（重点 `glbtn: checking …`、`is pressed for`、`No valid glbtn_key`）。上一批问题来自极性配置；本次加 `bootph-all` 和原厂极性仍需实机确认。

## 三、本地产物与校验（V6–V8）

| 版本 / 键 | FIP 文件（完整名见下一列） | FIP 大小 | FIP MD5 | FIP SHA-256 |
|---|---|---:|---|---|
| **V6 reset** | `DS100_V6_reset_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-f46dd07d4b55addc2bf292f65d877f9d.bin` | 985,872 | `f46dd07d4b55addc2bf292f65d877f9d` | `82334654ab4ed9b8e9f8fa68d087af5dfd9403c06c610445aacda85a8def3bdd` |
| **V7 wps** | `DS100_V7_wps_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-020d8cbb6203fb39c6c7ed04fd883b33.bin` | 985,872 | `020d8cbb6203fb39c6c7ed04fd883b33` | `8536f418d38520f274cc97779698eaa83026efef7acdcc18d54ed2a2baa0e7d6` |
| **V8 mesh** | `DS100_V8_mesh_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-6963c8a79cd084dd8077717a84bc73af.bin` | 985,872 | `6963c8a79cd084dd8077717a84bc73af` | `34350becc33c9396ff72fecaa2b5f61a99adff774804f574931b8c9988356f88` |

各版本配套 BL2 均为 172,544 字节，**每次编译哈希不同，请使用同包 FIP+BL2，不要跨包混用**：

| 版本 / 键 | BL2 文件 | BL2 MD5 | BL2 SHA-256 |
|---|---|---|---|
| V6 reset | `DS100_V6_reset_bl2-mt7981_ds100_SP2.bin` | `8aebd6cda189cb828f9afce18d36ecd4` | `3bc09bc2d91e7808361f2df92e91b46446f2c216440aa0d3b682630787ea6f21` |
| V7 wps | `DS100_V7_wps_bl2-mt7981_ds100_SP2.bin` | `ee7069319d1af1abdd9ea6df5e80fc1a` | `9d1bc6047877683a32c500d32ef7171e0351dea9a9181abeaa7d1b4e48856eb2` |
| V8 mesh | `DS100_V8_mesh_bl2-mt7981_ds100_SP2.bin` | `9de01052e74e408080e57c82a0a3990b` | `278589159026b25b82f21b1fb74464ef3ce84d33ce2ad384c40b20bc2c2af6ee` |

U-Boot 均 944,032 字节；U-Boot DTB：V6 11,856 字节，V7 11,848 字节，V8 11,856 字节。

### 自动验证结果（V6–V8）

- `dtc -I dtb -O dts` 解编译各自 `dts/dt.dtb`，`gpio-keys` 下只有一个期望节点：
  - V6：`button-reset { label="reset"; linux,code=<0x198>; gpios=<0x0b 0x01 0x01>; }`
  - V7：`button-wps { label="wps"; linux,code=<0x211>; gpios=<0x0b 0x00 0x00>; }`
  - V8：`button-mesh { label="mesh"; linux,code=<0x109>; gpios=<0x0b 0x00 0x00>; }`
- 三版解编译 DTB 的 `gpio-keys` 均含 `bootph-all;`；GPIO cell 与原厂 DTB 的极性一致（reset flag1，wps flag0；mesh 沿用 wps 的 PIO0/flag0）。
- DTB 字节完整存在于各自 `u-boot.bin`；`u-boot.bin` 与 DTB 均完整存在于各自 FIP（`CONFIG_OF_EMBED=y`）。
- 各 FIP MD5 与文件名中的 `md5-…` 一致；SHA-256 与发布校验清单一致。
- 这是编译/二进制级静态验证；上批实机反馈失败，本批极性已据原厂 DTB 修正并加 `bootph-all`，仍待实机验证。

## 四、固定源码与构建

- 基础仓库：`tuqipei/bl-mt798x-dhcpd`，分支 `ds100-fip`，commit `68fa351005349d4218e8b31a7177e57930dd458c`（父 `9584f573…`；恢复原厂 WPS 高有效并加 `bootph-all`）。
- 三个单键 DTS 变体：`files-v2/bl-mt798x-dhcpd/variants/mt7981-ds100-{reset,wps,mesh}.dts`。
- workflow：`.github/workflows/build-fip.yml`，`workflow_dispatch`，`ubuntu-22.04`，60 分钟，matrix `max-parallel: 1` 按顺序：
  - `reset → V6 → ds100-V6-reset-fip`
  - `wps → V7 → ds100-V7-wps-fip`
  - `mesh → V8 → ds100-V8-mesh-fip`
- 每个任务下载 `BL_REF`，覆盖所选 DTS；断言单节点、label、键码、对应 GPIO、对应极性和 `bootph-all`；编译后解编译 DTB 复核；收集带 `DS100_V<ver>_<key>_` 前缀的 FIP、BL2、`sha256sums`、日志。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`
- ATF `atf-20260123/configs/mt7981_ds100_defconfig`：`_NAND_NMBM=y`、`_BOOT_DEVICE_SPIM_NAND=y`、`_NAND_TYPE_2K_64=y`、`OVERRIDE_FIP_BASE=0x3c0000`、`OVERRIDE_FIP_SIZE=0x200000`。

### 版本规则

- FIP 独立编号，每完成一次新编译/发布顺序 +1，不复用：V1（旧版）→ V2（撤回）→ V3/V4/V5（实机无效，撤回）→ **V6 reset / V7 wps / V8 mesh** → **下一次从 V9 开始**。
- 固件独立编号：V1 → V2（当前已发布）→ **V3（下一次重编）** → V4 → …。
- 每次递增同步 `DS100_VERSION`、文件名前缀、artifact/Release、README/docs、`version.json`。

## 五、分区与刷写

| 分区 | 偏移 | 大小 |
|---|---|---|
| BL2 | `0x0` | 1 MiB |
| u-boot-env | `0x100000` | 512 KiB |
| Factory | `0x180000` | 2 MiB |
| bdinfo | `0x380000` | 256 KiB |
| FIP | `0x3c0000` | 2 MiB |
| ubi | `0x5c0000` | 按布局 |

- UART/bootROM：**BL2 → `0x0`，FIP → `0x3c0000`**。不要把 FIP 当普通固件写入。
- `/mtd-layout`：`120m`（0x7800000）/`230m`（0xe600000）；V2 ImmortalWrt 只有 `256m` profile，必须选 **`230m`**。`120m` 无匹配固件；128 MiB NAND 不支持。
- 仅适用于 256 MiB NAND DS100；bdinfo 不动；默认 root 密码 `root`，首次登录后立即修改。
- 每个版本使用同包 FIP+BL2。此次三版只改 U-Boot `gpio-keys` 单键节点并加 `bootph-all`，不改分区、启动流程或 Web failsafe 实现。

# DS100 FIP V3 reset / V4 wps / V5 mesh 发布说明

日期：2026-12-31（Asia/Shanghai）  
状态：三个按键变体均在本机 Docker Linux 环境编译成功并通过二进制验证；未触发 GitHub Actions，未实机按键。

## 一、三个单键 FIP（全部低电平有效）

| 版本 | 触发键 | DTS 节点 | GPIO / 有效电平 | 键码 |
|---|---|---|---|---|
| **V3** | reset | `button-reset`，`label="reset"` | PIO 1 / `GPIO_ACTIVE_LOW`（DTB flag `0x01`） | `KEY_RESTART=0x198` |
| **V4** | wps | `button-wps`，`label="wps"` | PIO 0 / `GPIO_ACTIVE_LOW`（DTB flag `0x01`） | `KEY_WPS_BUTTON=0x211` |
| **V5** | mesh | `button-mesh`，`label="mesh"` | PIO 0 / `GPIO_ACTIVE_LOW`（DTB flag `0x01`） | `BTN_9=0x109` |

每个 FIP 的 U-Boot `gpio-keys` **只包含该版本的一个按键节点**。U-Boot 启动时已自动运行 `glbtn`（默认搜索 `reset,wps,mesh`）；因此 `reset` 版本只接受 reset 键，`wps` 版本只接受 WPS 键，`mesh` 版本只接受 mesh 标签。

### 物理按键与极性更正

- DS100 原始固件/Linux DTS 只列出两个物理键：reset（PIO1，原记录低有效）与 wps（PIO0，原记录高有效），无独立 mesh GPIO 记录。
- 根据最新硬件确认，**DS100 按键全部为低电平有效**。因此 U-Boot 与三个变体中的 WPS/mesh 按键均改为 `GPIO_ACTIVE_LOW`（PIO0，GPIO flag 1），不再使用高有效。
- 没有发现独立的第三个 mesh GPIO；`mesh` 版本把 WPS/MESH 物理键（PIO0，低有效）的标签与键码设为 `mesh`/`BTN_9`。如果改版机有独立 mesh 引脚，需提供该引脚后再生成对应 DTS。
- **V2 已撤回**：先前 V2 仅支持 WPS 且错误使用 `GPIO_ACTIVE_HIGH`，会造成空闲时误判为按下。该 Release/tag/二进制已删除，不能使用。版本号不复用，因此本批单键构建为 V3/V4/V5。

### 进入 U-Boot Web failsafe

1. 确认设备具有对应的物理键：reset 版本用 RESET 键；wps 或 mesh 版本用 WPS/MESH 物理键。
2. 断电，按住该版本所选按键不放并上电，继续保持约 4 秒。
3. U-Boot `glbtn` 会打印 `<key> is pressed for: 4 second(s)`，随后启动 `httpd` 和 DHCP/DNS。
4. 电脑通过网线接 LAN；U-Boot 地址 `192.168.1.1/24`，DHCP 从 `192.168.1.100` 起。访问 `http://192.168.1.1/`。
5. 正常启动时不要按住该键。原有启动失败自动进入、启动菜单进入 Web failsafe 方式保留。

## 二、本地产物与校验（V3–V5）

| 版本 / 键 | FIP 文件（省略公共前缀 `DS100_Vn_key_`） | FIP 大小 | FIP MD5 | FIP SHA-256 |
|---|---|---:|---|---|
| **V3 reset** | `fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-e2e033412b6991c1cf41315fd1d3dfa9.bin` | 985,872 | `e2e033412b6991c1cf41315fd1d3dfa9` | `9023be1f0bf3b103488d0c828ac24a03da9553dd2cb00590395e905be1033a99` |
| **V4 wps** | `fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-02f0e46136a0317c5d6cf2c4a2069663.bin` | 985,856 | `02f0e46136a0317c5d6cf2c4a2069663` | `5fb75821bfb64d36b5b6aec2203b2587c7eb68932485028b8a4828da1c2b3432` |
| **V5 mesh** | `fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-e2478d02bc427ff6c0cbd627a9d73bbb.bin` | 985,856 | `e2478d02bc427ff6c0cbd627a9d73bbb` | `ab9bd61859712724641071e4db4a94c2a36f7cacb6298be514a621a175c5c1ea` |

每个版本交付的 FIP 文件全名分别为 `DS100_V3_reset_…`、`DS100_V4_wps_…`、`DS100_V5_mesh_…` 加以上文件名。

配套 BL2（每次编译生成，按包配对使用；大小均为 172,544 字节）：

| 版本 / 键 | BL2 文件（相对上述 FIP 去掉 `fip-…`） | BL2 MD5 | BL2 SHA-256 |
|---|---|---|---|
| **V3 reset** | `DS100_V3_reset_bl2-mt7981_ds100_SP2.bin` | `5d92bad0545dfb62bf8ba53a62622cfe` | `f2096ed82ef343dce919af849f6911efc7bca5ea96524d009b266176baf7b572` |
| **V4 wps** | `DS100_V4_wps_bl2-mt7981_ds100_SP2.bin` | `2c514c931dffa01bbc38e182a4f21d1f` | `12a8e688772583435ebd67ac65e69152a8d1dd2f63b847001200d4a66184c24a` |
| **V5 mesh** | `DS100_V5_mesh_bl2-mt7981_ds100_SP2.bin` | `8c8a0ca383bf9eb3e5188ab03fddd36e` | `086a36243a58256805bd8917d8f84e6374cafbeaa0bdc9ab680adad73dc73900` |

U-Boot 二进制：V3 reset 为 944,032 字节、U-Boot DTB 11,848 字节；V4 wps/V5 mesh 各为 944,016 字节、DTB 11,840 字节。**BL2 在不同构建之间哈希不同，属于正常构建差异；请使用每个版本同一包内的 FIP + BL2，不要跨版本混搭。**

### 自动验证结果

对每个变体分别完成：

- 用 `dtc -I dtb -O dts` 解编译 U-Boot `dts/dt.dtb`，确认 `gpio-keys` 下只有一个对应节点：
  - V3：`button-reset { label="reset"; linux,code=<0x198>; gpios=<0x0b 0x01 0x01>; }`
  - V4：`button-wps { label="wps"; linux,code=<0x211>; gpios=<0x0b 0x00 0x01>; }`
  - V5：`button-mesh { label="mesh"; linux,code=<0x109>; gpios=<0x0b 0x00 0x01>; }`
- `gpios` 第三项 = `0x01` 即 `GPIO_ACTIVE_LOW`，无高有效配置。
- DTB 字节完整存在于各自 `u-boot.bin`；`u-boot.bin` 与 DTB 均完整存在于该版本 FIP 中（`CONFIG_OF_EMBED=y`）。
- 每个 FIP 的 MD5 与文件名中的 `md5-…` 一致，`sha256sum` 与发布校验清单一致。
- 此次验证是编译/二进制级静态验证，尚未在实机上按三种键测试。

## 三、固定源码与构建方式

- 基础仓库：`tuqipei/bl-mt798x-dhcpd`，分支 `ds100-fip`，commit `9584f573d0bc98e7fd72876f50f4194dd49fce9e`（父 `ce7abae9cd87d241da0fa81eaf45dda930dee234`；本次新增修正 WPS 极性为低有效）。
- 基础 U-Boot DTS（commit 内）：WPS 键 PIO0 低有效；U-Boot 默认 `glbtn_key=reset,wps,mesh` 与 Web failsafe 不变。
- 三个单键 DTS 变体：`files-v2/bl-mt798x-dhcpd/variants/mt7981-ds100-{reset,wps,mesh}.dts`。
- workflow：`.github/workflows/build-fip.yml`，`workflow_dispatch`，`ubuntu-22.04`，`timeout-minutes: 60`，matrix 按顺序 `max-parallel: 1`：
  - `reset → V3 → ds100-V3-reset-fip`
  - `wps → V4 → ds100-V4-wps-fip`
  - `mesh → V5 → ds100-V5-mesh-fip`
- 每个矩阵任务：下载 `BL_REF` → 用所选 `variants/<key>.dts` 覆盖两份 U-Boot DTS → 断言节点/键码/低有效/只有一个按键节点 → 编译 → 解码 DTB 复核 → 收集带 `DS100_V<ver>_<key>_` 前缀的 FIP、BL2、`sha256sums` 与日志。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`
- ATF：`atf-20260123/configs/mt7981_ds100_defconfig`（源码内链接到 `atf-20240117-bacca82a8/configs/`）：`_NAND_NMBM=y`、`_BOOT_DEVICE_SPIM_NAND=y`、`_NAND_TYPE_2K_64=y`、`OVERRIDE_FIP_BASE=0x3c0000`、`OVERRIDE_FIP_SIZE=0x200000`。

### 版本规则

- FIP 编号独立于固件，每完成一次新编译/发布按顺序 +1，不复用：V1（旧 FIP）→ V2（已撤回）→ V3 reset → V4 wps → V5 mesh → **下一次从 V6 开始**。
- 固件独立编号：V1 → V2（当前已发布）→ **V3（下一次重编）** → V4 → …。
- 每次递增都要同步 `DS100_VERSION`、文件名前缀、artifact/Release、README/docs、`version.json`。

## 四、分区与刷写约束

| 分区 | 偏移 | 大小 |
|---|---|---|
| BL2 | `0x0` | 1 MiB |
| u-boot-env | `0x100000` | 512 KiB |
| Factory | `0x180000` | 2 MiB |
| bdinfo | `0x380000` | 256 KiB |
| FIP | `0x3c0000` | 2 MiB |
| ubi | `0x5c0000` | 按布局 |

- UART/bootROM 写入：**BL2 → `0x0`，FIP → `0x3c0000`**。不要把 FIP 当普通固件写入。
- `/mtd-layout` 为 `120m`（0x7800000）和 `230m`（0xe600000）；V2 ImmortalWrt 只有 `256m` profile，必须选择 `230m` 布局。`120m` 无匹配固件；128 MiB NAND 不支持本包。
- 仅适用于 256 MiB NAND 的 DS100。bdinfo 不动；默认 root 密码仍为 `root`，首次登录后立即修改。
- 本次三个 FIP 仅改变 U-Boot 的 `gpio-keys` 单键节点，不改分区、启动流程和 Web failsafe 实现。每个版本用对应 FIP+BL2 组合，不建议跨版本混用。

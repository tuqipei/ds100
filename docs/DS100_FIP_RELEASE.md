# DS100 合并版 FIP V9 发布说明（RESET + WPS/MESH）

日期：2026-12-31（Asia/Shanghai）  
状态：一个 FIP 同时支持 RESET 与 WPS/MESH 两个原厂物理键进入 U-Boot Web failsafe；本机 Docker Linux 编译，未触发 GitHub Actions。上一批实机失败；本版修正极性并调整保持时间指引，尚待本批实机确认。

## 一、原厂 DTB 证据与根因

用户提供的 `default-workspace/original-backups/20261225/DS100_固件备份_20261225/05_设备树/`：

- `1_固件内置/firmware.dtb` + `firmware.dts`
- `2_运行时/live.dtb` + `live.dts`
- `3_回编验证/firmware-roundtrip.dtb`
- `3_回编验证/roundtrip.dtb` + `roundtrip.dts`

全部一致显示：

| 物理键 | 原厂 Linux DTS 节点 | GPIO / 有效电平 | 键码 |
|---|---|---|---|
| RESET | `reset { label="reset"; linux,code=<0x198>; gpios=<0x0d 0x01 0x01>; }` | PIO1 / `GPIO_ACTIVE_LOW`（flag 1） | `KEY_RESTART=0x198` |
| WPS/MESH | `wps { label="wps"; linux,code=<0x211>; gpios=<0x0d 0x00 0x00>; }` | PIO0 / `GPIO_ACTIVE_HIGH`（flag 0） | `KEY_WPS_BUTTON=0x211` |

原厂没有独立 mesh 节点/GPIO。原厂 pio phandle 为 `0x0d`；U-Boot `mt7981-ds100.dts` 的 GPIO controller 子节点 phandle 为 `0x0b`，因此 U-Boot 引用为 reset `<0x0b 0x01 0x01>`、WPS/MESH `<0x0b 0x00 0x00>`。

**根因更正**：V3/V4/V5 把 WPS/mesh 误设低有效，与原厂相反，导致实机不能触发；V2 及 V3–V5 的 Release/tag/资产均已删除，版本号不复用。V6–V8 是按原厂极性分别编译的三个单键版本，未发布；用户要求合成一个文件，现由一个 **V9 合并 FIP** 取代，下一次新编译从 **V10** 开始。

## 二、一个 FIP 同时支持两个原厂物理键

V9 的 U-Boot DTB 只有一个 `gpio-keys` 节点，内含两个子节点：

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

- 一个 DTB、一个 FIP 同时支持 **RESET 键**和 **WPS/MESH 物理键**。U-Boot 的 `glbtn` 默认查找 `reset,wps,mesh`；找到 reset 与 wps 两个节点并检查，任一按住即计数启动 httpd。
- **mesh 与 wps 共用同一个 PIO0 物理键**（原厂只有 reset、wps 两个节点）。因此合并 DTB 只保留一个共享的 `button-wps` 节点，不重复申请同一 GPIO；按机壳 WPS 或 MESH 键都是同一键。若改版机有独立 mesh GPIO，需另提供引脚后再增加第三个节点。
- 三节点/全低有效等旧方案已废弃；不再有 `variants/` 分文件或 `button-mesh` 单独虚节点。`bootph-all` 确保 `gpio-keys` 保留在 U-Boot 控制 DTB 并参与驱动绑定。
- 之前失败还可能与按键保持时间有关：`glbtn` 在 U-Boot 初始化后才开始计时约 4 秒。请上电后一直按住，直到串口完成 `is pressed for: 4 second(s)` 并启动 httpd，建议至少保持 10 秒；不能上电满 4 秒就松开。

### 使用

1. 断电。按住 RESET 键，**或**按住 WPS/MESH 键（两者任选其一）。
2. 按住不放并上电，继续按住直到 U-Boot 串口计数完成并启动 httpd；建议上电后至少 10 秒。串口应出现 `glbtn: checking reset,wps` 与 `reset/wps is pressed for: … second(s)`。
3. 网线接 LAN，访问 `http://192.168.1.1/`；U-Boot DHCP 从 `192.168.1.100` 起。正常启动不按键。原有失败自动进入、启动菜单 Web failsafe 保留。
4. 若仍失败请保留完整串口日志，重点 `glbtn: checking …`、`is pressed for`、`No valid glbtn_key/glbtn_gpio found`。本次没有实机，只完成编译和二进制验证。

## 三、V9 本地产物与校验

| 项目 | 文件 / 数值 |
|---|---|
| FIP | `DS100_V9_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-6fbd67dfd6b03905d2ca9cbbb484bf73.bin` |
| FIP 大小 | 985,952 字节 |
| FIP MD5 | `6fbd67dfd6b03905d2ca9cbbb484bf73` |
| FIP SHA-256 | `8f9a54453642afbf2eec58e8a51de97f51a8cdf4c605bdd48e5993a384cdbd78` |
| BL2 | `DS100_V9_bl2-mt7981_ds100_SP2.bin`，172,544 字节 |
| BL2 MD5 | `71073acea1c80dc398fef73585ab1f58` |
| BL2 SHA-256 | `72104fc71d7a51eddba94ab33553ceeff1a051ba8a785579a7bb41f43397e67f` |
| U-Boot 大小 / DTB 大小 | 944,112 / 11,936 字节 |

### 自动验证（V9）

- `dtc -I dtb -O dts` 解编译 U-Boot `dts/dt.dtb`：`gpio-keys` 仅有两个子节点：
  - `button-reset { label="reset"; linux,code=<0x198>; gpios=<0x0b 0x01 0x01>; }` → PIO1、flag1 即 `GPIO_ACTIVE_LOW`，与原厂 reset 一致；
  - `button-wps { label="wps"; linux,code=<0x211>; gpios=<0x0b 0x00 0x00>; }` → PIO0、flag0 即 `GPIO_ACTIVE_HIGH`，与原厂 wps 一致。
- 两节点均与原厂 DTB 对应；无独立 `button-mesh`，因为原厂无该 GPIO。
- `gpio-keys` 含 `bootph-all;`；合并 DTB 字节完整存在于 `u-boot.bin`；DTB 与 `u-boot.bin` 均完整存在于 V9 FIP（`CONFIG_OF_EMBED=y`）。
- FIP MD5 与文件名 `md5-…` 一致；SHA-256 与发布清单一致。
- 仅二进制级静态验证；上一批实机无法触发。本版按原厂 DTB 修正恢复高有效并加 `bootph-all`，请按要求保持按键足够久。

## 四、固定源码与构建

- `tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip`，commit `02ac9ae1c640a1c76605135793186a1af897cdb6`（父 `68fa3510…`：一个 DTS 同时定义 reset + WPS/MESH）。
- U-Boot 源两份 `mt7981-ds100.dts` 内容相同，均含合并 `gpio-keys`；`files-v2/bl-mt798x-dhcpd/` 为对应快照。
- workflow `.github/workflows/build-fip.yml`（单 job，不再 matrix）：下载 `BL_REF=02ac9ae1…` → 断言物理节点/键码/极性/`bootph-all`/无 mesh 子节点 → 构建 → 解编译 DTB 再验证 → 产出唯一 `DS100_V9_fip-…bin` + `DS100_V9_bl2-…bin`、`sha256sums`、artifact `ds100-V9-fip`。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`
- ATF 配置 `atf-20260123/configs/mt7981_ds100_defconfig`：`_NAND_NMBM=y`、`_BOOT_DEVICE_SPIM_NAND=y`、`_NAND_TYPE_2K_64=y`、`OVERRIDE_FIP_BASE=0x3c0000`、`OVERRIDE_FIP_SIZE=0x200000`。

### 版本规则

- FIP 独立编号、每次新编译/发布顺序 +1，不复用：V1 → V2（撤回）→ V3–V5（低有效错误，撤回）→ V6–V8（分别编译未发布，合并版取代）→ **V9（当前唯一合并 FIP）** → 下一次 **V10**。
- 固件独立：V1 → V2（当前发布）→ **V3（下一次重编）** → V4 → …；下一次重编要按 V3 修改 version/model/workflow 文件前缀。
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

- **仅适用于 256 MiB NAND 的 DS100**；UART/bootROM 写入 **BL2 → `0x0`，FIP → `0x3c0000`**。不要把 FIP 当普通固件写入。
- `/mtd-layout`：`120m`（0x7800000）与 `230m`（0xe600000）；当前 V2 ImmortalWrt 只有 `256m` profile，必须选 **`230m`**。`120m` 无匹配固件；128 MiB NAND 不支持。
- 本次 V9 同包 FIP+BL2 配对使用。bdinfo 不动；默认 root 密码 `root`，首次登录立即修改。
- V9 只恢复原厂物理键节点并增加 `bootph-all`，不改分区、启动流程和 Web failsafe 实现。

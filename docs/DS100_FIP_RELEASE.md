# DS100 V2 FIP / BL2 发布说明（WPS 键进入 U-Boot Web failsafe）

日期：2026-12-31

## 版本与源码

- 目标：Dinstar DS100（MT7981，256 MiB NAND）
- FIP 版本标识：**V2**（旧版 FIP V1 之后的顺序递增版本；分区布局仍沿用 V1 的 A/B 兼容布局）
- 源码：`tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip`，commit `ce7abae9cd87d241da0fa81eaf45dda930dee234`
- 上一个 FIP 源码：`15099371764c6092c4439c0b527383aa89270afc`
- workflow：`.github/workflows/build-fip-v2.yml`（手动触发，`ubuntu-22.04`，60 分钟）
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`

## 本次新增：WPS 键进入 Web failsafe

变更位于 U-Boot 设备树（`arch/arm/dts/mt7981-ds100.dts` 以及同步的 `dts/upstream/src/arm/arm/mt7981-ds100.dts`）：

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

硬件定义依据：DS100 Linux DTS 中的 `button-wps` 为 PIO 0、`GPIO_ACTIVE_HIGH`、`KEY_WPS_BUTTON`。U-Boot 已启用：

- `CONFIG_CMD_GL_BTN=y`：启动主循环自动执行 `glbtn`；
- `CONFIG_BUTTON=y`、`CONFIG_BUTTON_GPIO=y`：GPIO 按键设备模型；
- 默认 `glbtn_key=reset,wps,mesh`：按标签寻找按键；
- `CONFIG_MTK_WEB_FAILSAFE=y`、`CONFIG_MTK_WEB_FAILSAFE_AFTER_BOOT_FAILURE=y`：Web failsafe 及启动失败自动进入。

### 按键操作

1. 给设备断电。
2. **按住 WPS 键不放，再上电**；持续按住约 4 秒。
3. U-Boot 检测到 `wps` 后输出 `wps is pressed for: 4 second(s)`，随后启动 `httpd`。
4. 电脑通过网线接 DS100 LAN 口。U-Boot 默认地址 `192.168.1.1/24`，DHCP 向 `192.168.1.100` 起分配地址；访问 `http://192.168.1.1/` 进入 Web failsafe。
5. 正常启动时不要按住 WPS 键。原有的启动失败自动进入、启动菜单进入 Web 的方式保持不变。

> 该功能已在本地构建产物中静态验证：解编译的 U-Boot DTB 存在 `button-wps` 节点，`label="wps"`、`linux,code=<0x211>`、`gpios=<0x0b 0x00 0x00>`；DTB、`u-boot.bin` 和最终 FIP 均能检索到该节点字符串。**尚未在真机上按键验证**，首次使用请先确认能进入 Web 再操作其他内容。

## 本地编译结果（2026-12-31，未触发 Actions）

| 文件 | 大小（字节） | MD5 | SHA-256 |
|---|---:|---|---|
| `DS100_V2_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-aaebfe94fff95485a2aae74d9fe11a5c.bin` | 985,856 | `aaebfe94fff95485a2aae74d9fe11a5c` | `a11a8e441af49b96e795d3be008a81e21487153fc0b9c1f82a34093c399e2d7b` |
| `DS100_V2_bl2-mt7981_ds100_SP2.bin` | 172,544 | `98389dc89c0c848e64462ac35901a6b8` | `3e99dc77894a03d55d896ed35b6785f5028d722278232392000e3f307f9746a7` |

配套 U-Boot 二进制 944,016 字节；U-Boot DTB 11,840 字节。ATF 实际使用 `atf-20260123/configs/mt7981_ds100_defconfig`（源码树内符号链接到 `atf-20240117-bacca82a8/configs/mt7981_ds100_defconfig`）：`_NAND_NMBM=y`、`_BOOT_DEVICE_SPIM_NAND=y`、`_NAND_TYPE_2K_64=y`、`OVERRIDE_FIP_BASE=0x3c0000`、`OVERRIDE_FIP_SIZE=0x200000`。`fiptool info` 显示 FIP 包含 BL31、BL33（U-Boot）及 FIP checksum 数据。

> 新 FIP 因 U-Boot DTB 新增按键节点，大小/哈希与上一版不同；新 BL2 为同一次 ATF 编译产物，请与本 FIP 配套使用。旧版哈希见 CHANGELOG 历史记录，仅作核对，不再作为当前产物。

## 刷写与分区约束

- 通过 UART/bootROM 工具写 FIP/BL2：**BL2 → `0x0`，FIP → `0x3c0000`**。不要用旧 U-Boot 网页升级的旧偏移迁移当前布局。
- 分区（256 MiB NAND）：BL2 `0x0`/1 MiB；u-boot-env `0x100000`/512 KiB；Factory `0x180000`/2 MiB；bdinfo `0x380000`/256 KiB；FIP `0x3c0000`/2 MiB；ubi `0x5c0000` 起。
- 两个 `/mtd-layout` 仍为 `120m`（UBI 0x7800000）与 `230m`（UBI 0xe600000）。**当前 V2 ImmortalWrt 固件只有 256m profile，必须选择 `230m` 布局**。
- `120m` 没有配对 V2 固件，128 MiB NAND 不支持，不要把本 FIP/BL2 用于 128 MiB 机型。
- bdinfo 不随 FIP 刷写；MAC 仍从 bdinfo `0xde00` 的 6 字节基址派生。
- 固件默认 root 密码仍为 `root`，首次登录后立即修改。

## workflow 校验

`.github/workflows/build-fip-v2.yml` 已同步：

- `BL_REF` 固定为 `ce7abae9cd87d241da0fa81eaf45dda930dee234`；
- 下载源码后检查 DTS 包含 `gpio-keys`、`button-wps`、`linux,code = <0x211>`、`gpios = <0x0b 0x00 0x00>`；
- 编译后用 `dtc` 解编译 U-Boot `dt.dtb` 并断言 WPS 节点；
- 收集 `DS100_V2_` 前缀的 FIP 与 BL2 及 `sha256sums`。

## 版本规则

- FIP 从旧版 V1 递增为本次 **V2**；之后每完成一次新的 FIP 编译、发布，版本号按 V3、V4……顺序递增，不复用旧版本号。
- ImmortalWrt 固件独立编号：当前已发布 V2，下一次重编并按规则发布时为 V3，以此类推。
- 每次递增都需要同步 workflow 的 `DS100_VERSION`、输出前缀、artifact 名、产物文件名、README/docs、`version.json` 和 Release 资产名。

本地构建日志、验证输出与源码固定信息见本次交付的 `fip-local-build` 目录。

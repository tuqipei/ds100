# DS100 FIP V13 发布说明 — 用户 reset/wps 片段原样编译，型号显示 FIP 版本

日期：2026-12-31（Asia/Shanghai）  
目标设备：**Dinstar DS100 V4 (128/256MiB SPI-NAND)，256 MiB 内存，MTD 布局 230m**。本机 Docker Linux 编译，未触发 Actions；未实机按键确认。

## 一、关键更正：不改用户提供的节点与 phandle

用户明确要求以下片段**不修改、直接编译**：

```dts
reset {
    label = "reset";
    linux,code = <0x198>;
    gpios = <0x0d 0x01 0x01>;
};

wps {
    label = "wps";
    linux,code = <0x211>;
    gpios = <0x0d 0x00 0x00>;
};
```

V12 曾把其中 phandle 改成 `0x0b`，不符合该要求。**V13 改为让片段原封不动可用**：

- 两份 `mt7981-ds100.dts` 的同一 `gpio-keys/bootph-all` 中，reset/wps 两节点的名称、label、键码与 `gpios=<0x0d ...>` 全部按用户片段，无改动。
- DS100 U-Boot 的 `pinctrl` 下 `gpio-controller` 子节点 phandle 从 `0x0b` 改为 `0x0d`，并把原有 `reset-gpios=<0x0b 0x27 0x00>` 同步改为 `<0x0d 0x27 0x00>`。`0x0d` 原先未被占用；DTC 编译成功、最终解编译确认它确实指向 gpio-controller。
- 因而 `reset`：PIO1，**低有效**（flag 1），`KEY_RESTART=0x198`；`wps`：PIO0，**高有效**（flag 0），`KEY_WPS_BUTTON=0x211`。WPS/MESH 为同一物理 PIO0 键，软件标签为 `wps`。

## 二、glbtn 兜底（保留已验证参考 FIP 的思路）

可用参考 FIP（360T7，MD5 `5b5aef09b64a15540374c4286c8ed61a`，SHA-256 `b7d31a8d9f7167b4cace6177131beaf5e955970ebe17d67ec5799665efffea09`）的 glbtn 增强为“reset 始终作为兜底”，且启动时设置默认 `glbtn_key=reset,wps,mesh`。V13 的 `cmd/glbtn.c` 在解析 env 前无条件预置原厂标签 **reset + wps** 两个硬件检查项，之后再追加 env 指定键/GPIO。即使 u-boot-env 残留旧 `glbtn_key` 或 none，RESET/WPS/MESH 两键仍始终被检查。help：`DS100 always checks the hardware reset and wps keys as a fallback.`。V11 的双低有效参考节点、V12 的 phandle 改写版均已撤回；V13 为当前。

## 三、型号/版本显示

两份 U-Boot DTS 和 U-Boot 实际 `model` 字符串现在是：

```
Dinstar DS100 V4 (128/256MiB SPI-NAND) FIP V13
```

硬件型号 V4 与内存保持实际；**以后每次 FIP 版本递增，都同步把这里显示的 `FIP Vxx` 更新**（下一版 V14）。同时保持内存 `reg=<0x40000000 0x10000000>`（256 MiB）及 `/mtd-layout` 的 `230m` 可用；当前 V2 固件必须选择 230m 布局。

## 四、V13 唯一本地产物

| 项目 | 文件 / 数值 |
|---|---|
| 唯一 FIP | `DS100_V13_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-5dd1846af2632a6a744662c28d56f9f5.bin` |
| FIP 大小 | 986,208 字节 |
| FIP MD5 | `5dd1846af2632a6a744662c28d56f9f5` |
| FIP SHA-256 | `6510591ef34ad8bce8efec56cc8bcb154b19b26e7803f8737472fc83e10813bb` |
| BL2 | `DS100_V13_bl2-mt7981_ds100_SP2.bin`，172,544 字节 |
| BL2 MD5 | `06b9a65d7c16a6076b591b1d51d443e8` |
| BL2 SHA-256 | `e43ac46ca05715b8d86fcb7c809f8f5804c66e32cd16082bde0d1d35b7912dc7` |
| U-Boot / DTB | 944,368 / 11,928 字节 |

### 自动验证（V13）

- `dtc -I dtb -O dts` 解编译：`gpio-keys` 有且仅有 `reset { label="reset"; linux,code=<0x198>; gpios=<0x0d 0x01 0x01>; }` 与 `wps { label="wps"; linux,code=<0x211>; gpios=<0x0d 0x00 0x00>; }`，与用户原片段一致；`bootph-all` 在位。
- 解编译 DTB 的 `gpio-controller` 节点 `phandle = <0x0d>`；原 `reset-gpios=<0x0d 0x27 0x00>` 已同步；源 DTC 编译无重复 phandle。
- 解编译 `model` 为 `Dinstar DS100 V4 (128/256MiB SPI-NAND) FIP V13`。
- DTB 字节完整存在于 `u-boot.bin` 和最终 FIP；`u-boot.bin` 也完整存在于 FIP（`CONFIG_OF_EMBED=y`）。`u-boot.bin` 含新 glbtn fallback help 字符串和 `FIP V13` 型号。
- FIP MD5 与文件名一致；SHA-256 与发布清单一致。尚未在 DS100 实机确认按键与显示。

## 五、固定源码与 workflow

- `tuqipei/bl-mt798x-dhcpd` 分支 `ds100-fip` @ `9454e01efbd22f3fbbbf64ed9d66776ee626ba2c`（父 `a205ef63…`）：两份 DTS 的 model 追加 `FIP V13`；reset/wps `gpios` 原样使用 phandle `0x0d`；gpio-controller phandle 和 reset-gpios 改 `0x0d`。`cmd/glbtn.c` 相对父版未改（仍无条件 reset/wps 兜底）。
- 快照：`files-v2/bl-mt798x-dhcpd/` 含相同两份 DTS 与 `cmd/glbtn.c`。
- workflow `.github/workflows/build-fip.yml`（单 job）`DS100_VERSION=V13`、`BL_REF=9454e01e…`：断言上述两节点与 gpios `<0x0d …>`、`phandle=<0x0d>`、`reset-gpios` 同步、`bootph-all`、model `… FIP V13`、glbtn 无条件 reset/wps；构建后解 DTB 再验证；产物带 `DS100_V13_` 前缀，artifact `ds100-V13-fip`。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`；ATF `_NAND_NMBM=y`、FIP `0x3c0000`/2MiB。
- 版本：V12（phandle 改成0x0b）撤回；V11（reset-button/mesh-button 双低）撤回；V2、V3–V5、V9 已撤回；V6–V8、V10 未发布。**V13 当前，下一次 V14**；ImmortalWrt 固件独立：当前发布 V2，下一次重编 V3。

## 六、使用与刷写

断电 → 按住 **RESET 或 WPS/MESH** → 上电后继续按住，直到 U-Boot 串口完成 `is pressed for: 4 second(s)` 并启动 httpd；建议上电后至少保持 10 秒，不能满 4 秒就松开。网线接 LAN，访问 `http://192.168.1.1/`（DHCP 从 `192.168.1.100` 起）。正常启动不按键；原有启动失败自动进入/菜单进入 Web 保留。若仍失败请保存完整串口日志（`glbtn: checking …`、`is pressed for …`）。

仅 256 MiB NAND DS100。UART/bootROM：**BL2→`0x0`，FIP→`0x3c0000`**。V2 固件只有 `256m` profile，必须选 `230m`；`120m` 无匹配固件，128MiB NAND 不支持。用同包 V13 FIP+BL2，勿将 FIP 当普通固件刷写。V13 只改按键引用/版本显示，不改分区、启动流程或 Web failsafe 实现；bdinfo 不动；默认 root 密码 `root`。

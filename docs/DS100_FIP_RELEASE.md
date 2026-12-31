# DS100 新序列 FIP V2 — pinctrl reg-names 修复版

日期：2026-12-31  
目标：DS100 V4，256 MiB 内存，230m MTD 布局；仅 256 MiB NAND。本机 Docker Linux 编译，未触发 Actions；尚待实机确认。

## 一、串口 -22 的真正根因

新 V1 串口：

```
glbtn: reset label unavailable, direct GPIO1 fallback ret=-22
glbtn: wps label unavailable, direct GPIO0 fallback ret=-22
No valid glbtn_key/glbtn_gpio found
```

`ret=-22` 为 `-EINVAL`。U-Boot `drivers/pinctrl/mediatek/pinctrl-mt7981.c`：

```
mt7981_pinctrl_register_base_names = {"gpio","iocfg_rt","iocfg_rm","iocfg_rb","iocfg_lb","iocfg_bl","iocfg_tm","iocfg_tl","eint"};
...
mtk_pinctrl_common_probe -> dev_read_addr_name(dev, soc->base_names[i])
if (addr == FDT_ADDR_T_NONE) return -EINVAL;
```

我们的 U-Boot DTS 解自 Linux，`reg-names` 写成 `"gpio_base","iocfg_rt_base",...`，名称与驱动不匹配，导致 pinctrl probe 返回 -EINVAL，GPIO controller 设备没有注册。于是：
- `gpio-keys` 的 button-gpio probe 无法取得 GPIO（by-label 加入失败，key_count=0）；
- `dm_gpio_lookup_name("mt7981_pinctrl1/0")` 也因 UCLASS_GPIO 没有设备返回 -EINVAL；
- 所以只改按键极性和 DTS 节点不起作用。根因是 pinctrl 未 probe。

**V2 修复**：两份 `mt7981-ds100.dts` 的 pinctrl `reg-names` 改为 U-Boot MT7981 驱动期望的名称：

```
reg-names = "gpio", "iocfg_rt", "iocfg_rm", "iocfg_rb", "iocfg_lb", "iocfg_bl", "iocfg_tm", "iocfg_tl", "eint";
```

这与用户提供的可进 Web 的 360T7 参考 FIP DTB 一致（其 pinctrl 的 reg-names 无 `_base`）。现在 pinctrl/GPIO 能正常 probe；`gpio-keys` 的 reset/wps 可按 label 绑定，button uclass 仍失败时 `mt7981_pinctrl1/0` 直接兜底也有真实 GPIO 设备可查。V1 的 `-22` 应消失；请用 V2 串口日志确认。

## 二、按键实现保持不变

- 用户给的片段仍原样在同一个 `gpio-keys/bootph-all`：
  - `reset { label="reset"; linux,code=<0x198>; gpios=<0x0d 0x01 0x01>; }` → PIO1 低有效。
  - `wps { label="wps"; linux,code=<0x211>; gpios=<0x0d 0x00 0x00>; }` → PIO0 高有效（WPS/MESH 同键 label wps）。
- U-Boot pinctrl 的 `gpio-controller` 子节点 phandle `0x0d`，既有 `reset-gpios=<0x0d 0x27 0x00>` 同步。仅改 reg-names，未改片段和 phandle。
- `cmd/glbtn.c`：无条件按 label 尝试 reset/wps 后，如果仍缺，使用 direct GPIO fallback：`glbtn_add_gpio_key(...,"mt7981_pinctrl1",true)`（reset 低有效）与 `"mt7981_pinctrl0",false`（wps 高有效）。保留串口诊断：`glbtn: diag env ... key_count=...`、每个 button/gpio 的 label/state、direct fallback ret；请把完整串口日志发来。

## 三、版本号从新 V1 递增；板卡显示只改 V 数字

- 新序列：新 V1（上版诊断）→ **V2 当前** → 下一次 **V3**。旧编号序列全部只作历史。
- U-Boot `model` 当前精确为 **`Dinstar DS100 V2 (128/256MiB SPI-NAND)`**，不附加 FIP 等文字。以后每次只把 `V2` 改成 `V3`…，与 FIP 版本同步。硬件实际型号 DS100 V4（按用户要求显示版本重新从 V1）。
- 目标：内存 256 MiB（memory reg `<0x40000000 0x10000000>`），MTD 布局 230m（`/mtd-layout` 保留120m/230m，当前V2固件只能用230m）。

## 四、V2 唯一本地产物

| 项目 | 文件 / 数值 |
|---|---|
| 唯一 FIP | `DS100_V2_fip-mt7981_ds100_SP2-Yuzhii-dhcpd-fixed-parts-multi-layout_md5-17dcc251ee635361c66c37069caea1ca.bin` |
| FIP 大小 | 986,880 字节 |
| FIP MD5 | `17dcc251ee635361c66c37069caea1ca` |
| FIP SHA-256 | `8fda4f35d192eea5a3ceb39cf21196aff6d2535e8beff09a9284677daf01cfd7` |
| BL2 | `DS100_V2_bl2-mt7981_ds100_SP2.bin`，172,544 字节 |
| BL2 MD5 | `4991cc4872a5431c8eec5c6377702c68` |
| BL2 SHA-256 | `a307a93d071c360bb4d86a1c95c2ddf3d90e49b694ab9d41d6a7c3a731ac411a` |
| U-Boot / DTB | 945,040 / 11,880 字节 |

### 自动验证（V2）

- 解编译 DTB 的 `pinctrl@11d00000/reg-names` 为 `"gpio\0iocfg_rt\0iocfg_rm\0iocfg_rb\0iocfg_lb\0iocfg_bl\0iocfg_tm\0iocfg_tl\0eint"`，与驱动 `base_names` 一致（无 `_base`）。
- `gpio-keys` 有且仅有 reset/wps；gpios `<0x0d 0x01 0x01>` / `<0x0d 0x00 0x00>`；gpio-controller phandle=0x0d；reset-gpios同步；bootph-all。
- model 精确 `Dinstar DS100 V2 (128/256MiB SPI-NAND)`，无 FIP 后缀。
- DTB 字节在 u-boot.bin 与 FIP，u-boot.bin 也在 FIP；u-boot.bin 含 direct GPIO fallback 与 diag 字符串；FIP MD5 与文件名一致。
- 以上为静态验证；pinctrl 修复是否使按键在实际板上触发，尚需 V2 实机串口日志。

## 五、固定源码、构建与刷写

- `tuqipei/bl-mt798x-dhcpd:ds100-fip` @ `fa28abe6494291c21603a9f308c0321d751aae25`（父 `2cc64e0a…`）：两份 DTS 的 pinctrl reg-names 改为驱动期望值、model `V2`；reset/wps片段/0x0d不变；glbtn.c 与父相同（保留 by-label + direct GPIO fallback + 诊断）。
- workflow `.github/workflows/build-fip.yml` 单 job、`DS100_VERSION=V2`、`BL_REF=fa28abe6…`：断言 reg-names 及无 `gpio_base`、reset/wps/0x0d/phandle0x0d/bootph-all、model仅V2、glbtn fallback+diag；构建后解 DTB 再验证；artifact `ds100-V2-fip`。
- 参数 `BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`；ATF `_NAND_NMBM=y`、base0x3c0000/size2MiB。
- 使用：断电→按住RESET或WPS/MESH→上电后持续按住，建议≥10秒，直到串口glbtn计数并启动httpd；LAN访问192.168.1.1（DHCP从.100起）。正常启动不按键。请把V2全部串口日志发来，重点 `glbtn: diag ...`、`direct GPIO...ret=...`、`is pressed for`。若仍有 `-22` 或 probe 错误，日志可继续定位。
- 仅256MiB NAND DS100；UART/bootROM：**BL2→`0x0`，FIP→`0x3c0000`**；必须230m布局；120m无匹配固件，128MiB NAND不支持。同包FIP+BL2；勿把FIP当普通固件写。bdinfo不动；默认root密码root。

# DS100 源码改动快照（ImmortalWrt + 新序列 FIP V2）

当前只维护 ImmortalWrt 固件与新版 **FIP V2**（pinctrl reg-names 修复；用户 reset/wps 片段原样 + by-label 与 direct GPIO fallback + 串口诊断）。FanchmWrt/OpenWrt 已删除。

| 目录 | 源码 |
|---|---|
| `immortalwrt/` | `tuqipei/immortalwrt:ds100-firmware` @ `685c1c807b089185b18979466c3b93303dad7fca` |
| `luci-app-ds100/` | DS100 信息页、USB 模式、中文词条 |
| `bl-mt798x-dhcpd/` | `tuqipei/bl-mt798x-dhcpd:ds100-fip` @ `fa28abe6494291c21603a9f308c0321d751aae25`；含两份相同 DTS 与 `cmd/glbtn.c` |

## ImmortalWrt

- qfirehose vendored `1.4.17-r1`（C源 nippynetworks@fbbb4fee…，经tuqipei@81b0964）、`filogic.mk`选择、workflow config/manifest/apk 断言；QModem cf4185da…、LuCI feed d350e7c5…、Packages feed 2ae29a3b…、5中文包；`package/ds100`、`luci-app-ds100`、DTS、网络/LED/MAC/升级脚本。
- ImmortalWrt pin `685c1c80…`（qfirehose支持 `090a1f93…` 后；`52978c90…`误改WPS低有效，`685c1c80…`恢复原厂高有效）。只源码修正，未重编固件。已发布 V2 早于 qfirehose，下次重编 V3。

## FIP 新 V2（U-Boot）

- 用户 reset/wps 片段原样在唯一 `gpio-keys/bootph-all`：
  - `reset { label="reset"; linux,code=<0x198>; gpios=<0x0d 0x01 0x01>; }` → PIO1 低有效。
  - `wps { label="wps"; linux,code=<0x211>; gpios=<0x0d 0x00 0x00>; }` → PIO0 高有效（WPS/MESH 同键 label wps）。
  - gpio-controller phandle0x0d、原 reset-gpios `<0x0d 0x27 0x00>`同步、bootph-all在位。片段未改。
- **V2 关键修复**：V1 串口 `direct GPIO…ret=-22` (`-EINVAL`)；根因是 U-Boot pinctrl DTS 解自 Linux，`reg-names` 用 `gpio_base,iocfg_rt_base,...`，但 U-Boot MT7981 驱动 `base_names` 是 `gpio,iocfg_rt,iocfg_rm,iocfg_rb,iocfg_lb,iocfg_bl,iocfg_tm,iocfg_tl,eint`。`mtk_pinctrl_common_probe` 找不到寄存器名返回 -EINVAL，GPIO device 没注册，button-gpio 与 direct lookup 都失败。V2 将两份 DTS 的 `reg-names` 改为驱动期望名（与可用360T7参考FIP DTB相同），pinctrl/GPIO 可 probe。
- `cmd/glbtn.c`：env前无条件 by-label reset/wps；仍缺 label则 direct `glbtn_add_gpio_key` 取 `mt7981_pinctrl1`（reset，低有效）/`mt7981_pinctrl0`（wps，高有效）；串口 diag 打印 env、key_count、每个 button/gpio 状态、fallback ret。修复后应有真实 GPIO 设备可查；待实机确认。
- 型号只改 V 数字，不加别的：`model = "Dinstar DS100 V2 (128/256MiB SPI-NAND)";`。新序列当前V2，下次V3；硬件实际DS100 V4、内存256MiB、230m布局；memory reg0x40000000 0x10000000，/mtd-layout 230m可用。
- 构建参数 `BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`。
- V2 FIP：986,880字节，MD5 `17dcc251ee635361c66c37069caea1ca`，SHA-256 `8fda4f35d192eea5a3ceb39cf21196aff6d2535e8beff09a9284677daf01cfd7`。
- V2 BL2：172,544字节，MD5 `4991cc4872a5431c8eec5c6377702c68`，SHA-256 `a307a93d071c360bb4d86a1c95c2ddf3d90e49b694ab9d41d6a7c3a731ac411a`。U-Boot945,040字节、DTB11,880字节。
- 验证：解 DTB的pinctrl reg-names为gpio/iocfg_rt/.../eint（无_base）；仅reset/wps两节点、gpios0x0d、phandle0x0d、reset-gpios同步、bootph-all；model仅V2；DTB在u-boot.bin与FIP，u-boot.bin也在FIP；u-boot.bin含diag与direct fallback字符串。MD5一致。**待实机确认**。
- 版本：新V1（诊断，已撤回/替代）→新V2当前→下次V3。旧编号序列仅历史。仅256MiB NAND与230m；120m无配对，128MiB不支持。

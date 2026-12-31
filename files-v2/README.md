# DS100 源码改动快照（ImmortalWrt + 新序列 FIP V1）

当前只维护 ImmortalWrt 固件与新版 **FIP V1**（版本号由用户要求重新从 V1 开始；一个文件。用户 reset/wps 片段原样 + 无条件 by-label fallback + 直接 GPIO fallback + 串口诊断）。FanchmWrt/OpenWrt 已删除。

| 目录 | 源码 |
|---|---|
| `immortalwrt/` | `tuqipei/immortalwrt:ds100-firmware` @ `685c1c807b089185b18979466c3b93303dad7fca` |
| `luci-app-ds100/` | DS100 信息页、USB 模式、中文词条 |
| `bl-mt798x-dhcpd/` | `tuqipei/bl-mt798x-dhcpd:ds100-fip` @ `2cc64e0a2f2db7a4317544614dcf6bb68f22c37e`；含两份相同 DTS 与 `cmd/glbtn.c` |

这些是构建输入快照；workflow 按固定 commit 下载完整源码。只有一个 FIP。

## ImmortalWrt

- `package/qfirehose/` vendored `1.4.17-r1`（C 源 `nippynetworks/qfirehose@fbbb4fee…`，经 `tuqipei/qfirehose@81b0964`）；`filogic.mk` 选 qfirehose；`package/ds100`、`luci-app-ds100`、DTS、网络/LED/MAC/升级等板级支持。QModem `cf4185da…`、LuCI feed `d350e7c5…`、Packages feed `2ae29a3b…`、5 中文包。当前 workflow pin `685c1c80…`；已发布 V2 早于 qfirehose，下次重编 V3。

## FIP 新 V1（U-Boot）

- 用户 reset/wps 片段原样在唯一 `gpio-keys/bootph-all`：`reset { label="reset"; linux,code=<0x198>; gpios=<0x0d 0x01 0x01>; }`（PIO1 低有效）；`wps { label="wps"; linux,code=<0x211>; gpios=<0x0d 0x00 0x00>; }`（PIO0 高有效，WPS/MESH 同键 label wps）。U-Boot gpio-controller phandle 为0x0d，原 reset-gpios 同步0x0d；片段未改。
- 串口日志 `No valid glbtn_key/glbtn_gpio found` 证明 by-label button 路径未成功绑定任何键（key_count=0）。新版保留无条件 by-label reset/wps 预置；若仍缺 label，直接 `glbtn_add_gpio_key` 取 `mt7981_pinctrl1`（reset，低有效）或 `mt7981_pinctrl0`（wps，高有效），绕过 button uclass。新增诊断打印 env、key_count、每个 button/gpio 状态、direct fallback 返回码。待实机确认。
- 型号只改版本数字、不追加文字：`model = "Dinstar DS100 V1 (128/256MiB SPI-NAND)";`。以后仅递增这里的 `V1`→`V2`…；当前新序列 V1，下一次 V2。硬件型号按用户说明为 V4、内存256MiB、MTD布局230m；memory reg 0x40000000 0x10000000，`/mtd-layout` 230m保留。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`。
- 新 V1 FIP：986,912 字节，MD5 `1b88eb08b4dff273ccd9e01afc2f8a8d`，SHA-256 `6b5bfbfdb7a14aeb654d006000433b72482952a3c5b54b5c91ad0892459c0446`。
- 配套 BL2：172,544 字节，MD5 `dfbe120667d75887d93583994c52c9b7`，SHA-256 `f73b49eecf6f41781a346f9ee91db0a765779e637eccbd593e55d2aaf2fa87b6`。U-Boot 945,072 字节，DTB 11,920 字节。
- 本地 Docker 编译静态验证：解 DTB 仅 reset/wps 且与用户片段一致（0x0d）、gpio-controller0x0d、reset-gpios同步、bootph-all、model V1无后缀；DTB在u-boot.bin和FIP，u-boot.bin也在FIP；u-boot.bin含 diag 与 direct GPIO fallback 字符串。尚无实机成功确认；请将新 V1 的串口 `glbtn: diag ...` 日志发来。
- 旧编号（旧 V1–V13/此前批次）全部作历史；用户要求重新从 V1 起。仅256MiB NAND 与230m布局；120m无配对，128MiB不支持。

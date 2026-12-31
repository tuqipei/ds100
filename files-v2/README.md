# DS100 源码改动快照（ImmortalWrt + FIP V13）

当前只维护 ImmortalWrt 固件与 **FIP V13**（一个文件；用户 reset/wps 片段原样，glbtn reset/wps 兜底）；FanchmWrt/OpenWrt 已删除。

| 目录 | 源码 |
|---|---|
| `immortalwrt/` | `tuqipei/immortalwrt:ds100-firmware` @ `685c1c807b089185b18979466c3b93303dad7fca` |
| `luci-app-ds100/` | DS100 信息页、USB 模式、中文词条 |
| `bl-mt798x-dhcpd/` | `tuqipei/bl-mt798x-dhcpd:ds100-fip` @ `9454e01efbd22f3fbbbf64ed9d66776ee626ba2c`；含两份相同 DTS 与 `cmd/glbtn.c` |

这些是构建输入快照；workflow 按固定 commit 下载完整源码。只有一个 FIP，不再有 variants。

## ImmortalWrt

- `package/qfirehose/` vendored `1.4.17-r1`，C 源 `nippynetworks/qfirehose@fbbb4feeea19c265a1ed01d5eedf72e33974bac5`（经 `tuqipei/qfirehose@81b0964`）；`filogic.mk` 选择 qfirehose；`package/ds100`、`luci-app-ds100`、DTS、网络/LED/MAC/升级脚本等板级支持。
- QModem `tuqipei/QModem@cf4185da37e4b4c55d91508b359baaccb0ed8a86`、LuCI feed `d350e7c5…`、Packages feed `2ae29a3b…`、中文包 5 个。Linux DTS 保持原厂 reset 低有效、wps 高有效；当前 workflow pin `685c1c80…`。当前已发布 V2 早于 qfirehose，下次重编应为 V3。

## FIP V13（U-Boot）

- 用户指定原厂片段原样编入两份 DTS 的唯一 `gpio-keys`（含 `bootph-all`）：
  - `reset { label="reset"; linux,code=<0x198>; gpios=<0x0d 0x01 0x01>; }` → PIO1 低有效。
  - `wps { label="wps"; linux,code=<0x211>; gpios=<0x0d 0x00 0x00>; }` → PIO0 高有效（WPS/MESH 同一物理键，label wps）。
- 不改用户片段：U-Boot pinctrl 的 `gpio-controller` 子节点 phandle 由 0x0b 改为 **0x0d**，原有 `reset-gpios` 同步 `<0x0d 0x27 0x00>`；最终解编译确认 0x0d 指向 GPIO controller。V12 把片段改成0x0b，已撤回。
- `cmd/glbtn.c` 保留参考 FIP 的兜底思路并匹配原厂标签：在解析 env 前无条件加入 reset、wps 两个 by-label 硬件检查项，再追加 env 的键/GPIO；旧 env（包括 none）不能屏蔽恢复键。help：`DS100 always checks the hardware reset and wps keys as a fallback.`。
- `model = "Dinstar DS100 V4 (128/256MiB SPI-NAND) FIP V13";`：以后每次 FIP 递增同步更新这里的 `FIP Vxx`。目标硬件 V4、256MiB 内存（memory reg `0x40000000 0x10000000`）、230m MTD 布局；下一版 V14。
- 构建参数：`BOARD=ds100 VERSION=SP2 VARIANT=default MULTI_LAYOUT=1 FIXED_MTDPARTS=1 COPY_BL2=0 SILENT=Y TELNETD=1`。
- V13 FIP：986,208 字节，MD5 `5dd1846af2632a6a744662c28d56f9f5`，SHA-256 `6510591ef34ad8bce8efec56cc8bcb154b19b26e7803f8737472fc83e10813bb`。
- V13 BL2：172,544 字节，MD5 `06b9a65d7c16a6076b591b1d51d443e8`，SHA-256 `e43ac46ca05715b8d86fcb7c809f8f5804c66e32cd16082bde0d1d35b7912dc7`。U-Boot 944,368 字节，DTB 11,928 字节。
- 本地 Docker Linux 编译验证：解编译 DTB 仅 reset/wps 两节点且与用户原片段一致，gpio-controller phandle0x0d、reset-gpios同步、bootph-all、model含 `FIP V13`；DTB 在 u-boot.bin 及 FIP，u-boot.bin 也在 FIP；u-boot.bin 含 glbtn 新兜底 help 与 FIP V13 model。尚未实机确认。
- 版本：V12、V11、V9、V3–V5、V2 已撤回；V6–V8、V10 未发布；**V13 当前**，下次 V14；固件当前 V2、下次 V3。仅 256MiB NAND 与 230m 布局；120m 无配对固件，128MiB NAND 不支持。
